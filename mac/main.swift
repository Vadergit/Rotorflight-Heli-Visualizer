import UniformTypeIdentifiers
import Cocoa
import WebKit
import CryptoKit
import MachO

typealias JSON = [String:Any]
let fm = FileManager.default
let names = ["bell_cw.gltf","bell_ccw.gltf"]
let manifest = "rfmm-backup.json"
func failure(_ msg:String)->NSError { NSError(domain:"Visualizer",code:1,userInfo:[NSLocalizedDescriptionKey:msg]) }
func digest(_ data:Data)->String { SHA256.hash(data:data).map{String(format:"%02x",$0)}.joined() }
func json(_ data:Data)throws->JSON {
 guard let obj = try JSONSerialization.jsonObject(with:data) as? JSON else {throw failure("Ungültiges JSON")}
 return obj
}
struct Models {
 let app:URL
 let dir:URL
 init(_ url:URL)throws {
  app=url.resolvingSymlinksInPath()
  guard Bundle(url:app)?.bundleIdentifier == "rotorflight-configurator" else {throw failure("Bitte den Rotorflight Configurator auswählen.")}
  dir=app.appendingPathComponent("Contents/Resources/app.nw/resources/models",isDirectory:true)
  guard dir.resolvingSymlinksInPath().path == dir.path else {throw failure("Modellordner ist verlinkt.")}
 }
 func read(_ name:String)throws->Data {
  let url=dir.appendingPathComponent(name)
  guard !name.contains("/"),try url.resourceValues(forKeys:[.isRegularFileKey]).isRegularFile == true,url.resolvingSymlinksInPath().path == url.path else {throw failure("Ungültige Datei: "+name)}
  return try Data(contentsOf:url)
 }
 func records()throws->[String:JSON] {
  if !fm.fileExists(atPath:dir.appendingPathComponent(manifest).path){return [:]}
  let m=try json(read(manifest))
  guard m["schema"] as? Int == 1,let files=m["files"] as? [String:JSON] else {throw failure("Ungültige Sicherung")}
  for (n,r) in files {
   guard names.contains(n),let bytes=Data(base64Encoded:r["original"] as? String ?? ""),digest(bytes)==r["originalHash"] as? String,r["patchedHash"] is String else {throw failure("Sicherung beschädigt")}
  }
  return files
 }
 func status()throws->JSON {
  let files=try records()
  var patched=0,changed=0,ref=JSON()
  for n in names {
   var data=try read(n)
   if let r=files[n] {
    let h=digest(data)
    if h != r["originalHash"] as? String {
     if h == r["patchedHash"] as? String {patched+=1;data=Data(base64Encoded:r["original"] as! String)!}
     else {changed+=1}
    }
   }
   if n == names[0] {
    ref=try json(data)
    for key in ["buffers","images"] {
     guard var items=ref[key] as? [JSON] else {continue}
     for i in items.indices {
      if let uri=items[i]["uri"] as? String,!uri.hasPrefix("data:"){
       let mime=key=="buffers" ? "application/octet-stream":"image/png"
       items[i]["uri"]="data:"+mime+";base64,"+(try read(uri)).base64EncodedString()
      }
     }
     ref[key]=items
    }
   }
  }
  return ["path":app.path,"patched":patched,"changed":changed,"reference":ref,"direct":true,"canRestore":patched>0 && changed==0,"canLaunch":true]
 }
 func update(_ patch:JSON?)throws {
  let task=Process(), pipe=Pipe()
  task.executableURL=URL(fileURLWithPath:"/usr/bin/codesign")
  task.arguments=["-dv",app.path];task.standardError=pipe;task.environment=["LC_ALL":"C"]
  try task.run();task.waitUntilExit()
  let info=String(decoding:pipe.fileHandleForReading.readDataToEndOfFile(),as:UTF8.self)
  guard task.terminationStatus==0,info.contains("linker-signed"),info.contains("Sealed Resources=none") else {throw failure("Geschützte App. Direkte Installation nicht möglich.")}
  guard try status()["changed"] as? Int == 0 else {throw failure("Modelle wurden extern geändert. Abbruch.")}
  var files=try records(),before=[String:Data](),after=[String:Data]()
  let old=files.isEmpty ? nil : try read(manifest)
  if let p=patch {
   guard let targets=p["targets"] as? [String],!targets.isEmpty,Set(targets).isSubset(of:names),
    let b64=p["gltf"] as? String,let data=Data(base64Encoded:b64),digest(data)==p["sha256"] as? String else {throw failure("Ungültige Modelldaten")}
   let doc=try json(data)
   guard (doc["asset"] as? JSON)?["version"] as? String == "2.0",let meshes=doc["meshes"] as? [JSON],!meshes.isEmpty else {throw failure("Ungültiges glTF")}
   for key in ["buffers","images"] {
    for item in doc[key] as? [JSON] ?? [] {
     if let uri=item["uri"] as? String,!uri.hasPrefix("data:"){throw failure("Externe Ressourcen sind nicht erlaubt.")}
    }
   }
   for n in targets {
    let original=try read(n)
    var r=files[n] ?? ["original":original.base64EncodedString(),"originalHash":digest(original)]
    r["patchedHash"]=digest(data);files[n]=r;after[n]=data
   }
  } else {
   for (n,r) in files {after[n]=Data(base64Encoded:r["original"] as! String)}
  }
  for n in after.keys {before[n]=try read(n)}
  let backup=dir.appendingPathComponent(manifest)
  if patch != nil {try JSONSerialization.data(withJSONObject:["schema":1,"files":files]).write(to:backup,options:.atomic)}
  var written=[String]()
  do {
   for (n,data) in after {
    guard try read(n)==before[n] else {throw failure("Datei wurde geändert.")}
    try data.write(to:dir.appendingPathComponent(n),options:.atomic);written.append(n)
    guard try read(n)==data else {throw failure("Schreibprüfung fehlgeschlagen.")}
   }
   if patch == nil && old != nil {try fm.removeItem(at:backup)}
  } catch {
   for n in written {try before[n]!.write(to:dir.appendingPathComponent(n),options:.atomic)}
   if let old {try old.write(to:backup,options:.atomic)} else if patch != nil {try fm.removeItem(at:backup)}
   throw error
  }
 }
}
final class Desktop:NSObject,NSApplicationDelegate,WKScriptMessageHandlerWithReply,WKUIDelegate,WKNavigationDelegate {
 var window:NSWindow!
 var web:WKWebView!
 var selected:Models?
 func applicationDidFinishLaunching(_ notification:Notification){
  let menu=NSMenu()
  for (label,commands) in [("Visualizer",[("Beenden","terminate:","q"),("Ausblenden","hide:","h")]),("Bearbeiten",[("Rückgängig","undo:","z"),("Ausschneiden","cut:","x"),("Kopieren","copy:","c"),("Einfügen","paste:","v"),("Alles auswählen","selectAll:","a")]),("Fenster",[("Minimieren","performMiniaturize:","m"),("Schliessen","performClose:","w")])] {
   let sub=NSMenu(title:label);menu.addItem(withTitle:label,action:nil,keyEquivalent:"").submenu=sub
   for (title,action,key) in commands {sub.addItem(withTitle:title,action:Selector(action),keyEquivalent:key)}
  }
  NSApp.mainMenu=menu
  let config=WKWebViewConfiguration()
  config.userContentController.addScriptMessageHandler(self,contentWorld:.page,name:"rf")
  web=WKWebView(frame:.zero,configuration:config);web.uiDelegate=self;web.navigationDelegate=self
  let size=NSScreen.main?.visibleFrame.size ?? NSSize(width:1280,height:850)
  window=NSWindow(contentRect:NSRect(x:0,y:0,width:min(1180,size.width-32),height:min(800,size.height-60)),styleMask:[.titled,.closable,.resizable,.miniaturizable],backing:.buffered,defer:false)
  window.title="Rotorflight Heli Visualizer";window.contentMinSize=NSSize(width:720,height:480)
  window.contentView=web;window.center();window.makeKeyAndOrderFront(nil)
  NSApp.activate(ignoringOtherApps:true)
  var length:UInt=0
  let header=UnsafeRawPointer(_dyld_get_image_header(0)!).assumingMemoryBound(to:mach_header_64.self)
  let ptr=getsectiondata(header,"__TEXT","__rfhtml",&length)!
  web.loadHTMLString(String(decoding:UnsafeBufferPointer(start:ptr,count:Int(length)),as:UTF8.self),baseURL:Bundle.main.bundleURL)
 }
 func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool {true}
 func webView(_ view:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping(WKNavigationActionPolicy)->Void){
  decisionHandler(action.navigationType == .other && action.targetFrame?.isMainFrame == true && (action.request.url?.isFileURL == true || action.request.url?.absoluteString=="about:blank") ? .allow:.cancel)
 }
 func webView(_ view:WKWebView,runOpenPanelWith parameters:WKOpenPanelParameters,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping([URL]?)->Void){
  let panel=NSOpenPanel();panel.allowsMultipleSelection=parameters.allowsMultipleSelection
  panel.canChooseDirectories=parameters.allowsDirectories;panel.canChooseFiles = !parameters.allowsDirectories
  completionHandler(panel.runModal() == .OK ? panel.urls:nil)
 }
 func confirm(_ text:String)->Bool{
  let a=NSAlert();a.messageText=text;a.addButton(withTitle:"Fortfahren");a.addButton(withTitle:"Abbrechen")
  return a.runModal() == .alertFirstButtonReturn
 }
 func webView(_ view:WKWebView,runJavaScriptConfirmPanelWithMessage message:String,initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping(Bool)->Void){completionHandler(confirm(message))}
 func userContentController(_ controller:WKUserContentController,didReceive message:WKScriptMessage,replyHandler:@escaping(Any?,String?)->Void){
  do{
   guard message.frameInfo.isMainFrame,let body=message.body as? JSON,let cmd=body["cmd"] as? String else {throw failure("Ungültige Anfrage")}
   if cmd=="export" {
    let panel=NSSavePanel();panel.nameFieldStringValue=body["name"] as? String ?? "Modell.gltf"
    if panel.runModal() == .OK,let url=panel.url,let data=Data(base64Encoded:body["bytes"] as? String ?? "") {try data.write(to:url,options:.atomic)}
    replyHandler(true,nil);return
   }
   if cmd=="discover" {
    let path=UserDefaults.standard.string(forKey:"rotorflightPath") ?? "/Applications/Rotorflight Configurator.app"
    selected=try? Models(URL(fileURLWithPath:path))
   }
   if cmd=="choose" {
    let panel=NSOpenPanel();panel.allowedContentTypes=[.applicationBundle]
    if panel.runModal() == .OK,let url=panel.url {
     let candidate=try Models(url);_=try candidate.status();selected=candidate
     UserDefaults.standard.set(url.path,forKey:"rotorflightPath")
    }
   }
   guard let models=selected else {replyHandler(NSNull(),nil);return}
   switch cmd {
   case "discover","choose","inspect":replyHandler(try models.status(),nil)
   case "launch":
    NSWorkspace.shared.openApplication(at:models.app,configuration:.init()){_,error in replyHandler(error == nil ? true:nil,error?.localizedDescription)}
   case "apply","restore":
    guard NSRunningApplication.runningApplications(withBundleIdentifier:"rotorflight-configurator").isEmpty else {throw failure("Bitte Rotorflight zuerst vollständig beenden (⌘Q).")}
    let patch=body["patch"] as? JSON
    guard cmd=="restore" || patch != nil else {throw failure("Modell fehlt.")}
    guard confirm((cmd=="apply" ? "Modell direkt installieren und Original sichern?":"Originalmodelle wiederherstellen?")+"\n"+models.app.path) else {replyHandler(["cancelled":true],nil);return}
    try models.update(cmd=="apply" ? patch:nil)
    replyHandler(["installation":try models.status(),"message":cmd=="apply" ? "Modell direkt installiert.":"Originalmodelle wiederhergestellt."] as JSON,nil)
   default:throw failure("Unbekannter Befehl")
   }
  }catch{replyHandler(nil,error.localizedDescription)}
 }
}
let app=NSApplication.shared
let desktop=Desktop()
app.delegate=desktop
app.setActivationPolicy(.regular)
app.run()
