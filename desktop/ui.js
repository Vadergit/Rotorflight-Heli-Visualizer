'use strict';
(() => {
 const native=window.rotorflightDesktop;if(!native)return;
 const mac=native.platform==='darwin';
 let installation=null;
 const panel=id=>$(id).closest('.panel');
 const actionPanel=panel('apply'),installPanel=panel('chooseFolder'), advanced=[panel('resetTransform'),panel('copyLog'),$('exportPatch'),$('exportGltf'),$('reloadFolder'),$('librarySave').closest('.library-divider')];
 const button=(id,label,classes='')=>{const b=document.createElement('button');b.id=id;b.type='button';b.textContent=label;b.className=classes;return b};
 const launch=button('desktopLaunch','Rotorflight starten','full'), options=button('desktopOptions','Erweiterte Optionen anzeigen','quiet full');
 actionPanel.querySelector('.panel-body').insertBefore(launch,$('exportPatch'));
 actionPanel.querySelector('.panel-body').append(options);
 installPanel.after(actionPanel);
 $('chooseFolder').textContent='Andere Installation auswählen';
 $('apply').textContent='Ausgewähltes Modell installieren';
 $('restore').textContent='Original wiederherstellen';
 $('protectedHint').classList.add('hidden');
 installPanel.querySelector('p.hint').textContent=mac?'Die offizielle Rotorflight-App bleibt unverändert.':'Die offizielle Rotorflight-Installation wird direkt angepasst.';
 $('installHint').textContent=mac?'Eine separate Rotorflight-App mit deinem Modell wird automatisch erstellt.':'Nur das 3D-Modell wird ersetzt. Alle Einstellungen bleiben unverändert.';
 const statusBox=document.createElement('div');statusBox.className='note';statusBox.hidden=true;statusBox.setAttribute('role','status');actionPanel.querySelector('.panel-body').insertBefore(statusBox,$('apply'));
 const style=document.createElement('style');style.textContent='[hidden]{display:none!important}.desktop-busy #desktopLaunch{opacity:.5}#desktopOptions{font-size:12px}#desktopLaunch{border-color:#778d79}#desktopLaunch:not(:disabled){color:#a6e1b9}#desktopLaunch:disabled{opacity:.35}';document.head.append(style);
 for(const el of advanced)el.hidden=true;
 options.onclick=()=>{const show=advanced[0].hidden;for(const el of advanced)el.hidden=!show;options.textContent=show?'Erweiterte Optionen ausblenden':'Erweiterte Optionen anzeigen'};
 function message(msg,bad=false){statusBox.hidden=false;statusBox.textContent=msg;statusBox.style.color=bad?'var(--danger)':'var(--fg)';}
 const oldError=error;
 error=e=>{oldError(e);$('protectedHint').classList.add('hidden');message(String(e?.message||e).replace(/^Error invoking remote method .*?: Error: /,''),true)};
 const oldButtons=updateButtons;
 updateButtons=()=>{oldButtons();$('chooseFolder').disabled=state.busy;$('apply').disabled=state.busy||!installation||!state.custom;$('reloadFolder').disabled=state.busy||!installation;$('restore').disabled=state.busy||!installation?.canRestore;launch.disabled=state.busy||!installation?.canLaunch;options.disabled=state.busy;document.body.classList.toggle('desktop-busy',state.busy)};
 function setInstall(result){
  if(mac){
   installPanel.querySelector('p.hint').textContent=result?.direct?'Das Modell wird direkt in Rotorflight installiert.':'Die offizielle Rotorflight-App bleibt unverändert.';
   $('installHint').textContent=result?.direct?'Die Originalmodelle werden gesichert. Starte Rotorflight danach wie gewohnt.':'Eine separate Rotorflight-App mit deinem Modell wird automatisch erstellt.';
  }
  installation=result;state.reference=null;
  if(!result){$('installStatus').textContent='Nicht gefunden';$('installStatus').className='warn';$('folderPath').textContent='Bitte Rotorflight-Installation auswählen.';if(state.view==='original')state.view='custom';refresh();return}
  if(result.reference){try{state.reference=preview(result.reference)}catch(e){log('Referenzvorschau: '+e.message)}}
  if(result.referenceError)log('Referenzvorschau: '+result.referenceError);
  $('folderPath').textContent=result.customPath||result.path;
  $('installStatus').className=result.changed?'warn':'good';
  $('installStatus').textContent=result.changed?'Extern geändert':result.customPath||result.patched?'Modell installiert':'Bereit';
  if(result.changed)message('Rotorflight wurde seit dem letzten Patch geändert. Eine Wiederherstellung ist erst nach Prüfung möglich.',true);
  refresh();
 }
 $('chooseFolder').onclick=run(async()=>{setInstall(await native.choose());if(installation)message('Rotorflight erkannt. Modell auswählen und installieren.')});
 $('reloadFolder').onclick=run(async()=>{setInstall(await native.inspect());message('Installation geprüft.')});
 $('apply').onclick=run(async()=>{message('Modell wird vorbereitet …');const bytes=newGLTF();const result=await native.apply({schema:SCHEMA,targets:targets(),gltf:base64(bytes),sha256:await hash(bytes),name:state.custom.name});if(result.cancelled){message('Installation abgebrochen.');return}setInstall(result.installation);message(result.message);log(result.message)});
 $('restore').onclick=run(async()=>{const result=await native.restore();if(result.cancelled){message('Wiederherstellung abgebrochen.');return}setInstall(result.installation);message(result.message);log(result.message)});
 launch.onclick=run(async()=>{await native.launch();message('Rotorflight wurde zum Öffnen an das Betriebssystem übergeben.')});
 // Visible, even if advanced controls are collapsed.
 run(async()=>{
  const tron=libraryState.catalog.find(x=>x.id==='tron-7-0-elite');if(tron)await loadLibraryModel(tron);
  $('installStatus').textContent='Suche …';message('Rotorflight wird automatisch gesucht …');
  const result=await native.discover();setInstall(result);
  message(result?'Rotorflight erkannt. Der TRON 7.0 ELITE ist bereits ausgewählt.':'Rotorflight nicht eindeutig gefunden. Bitte Installation auswählen.');
 })();
})();
