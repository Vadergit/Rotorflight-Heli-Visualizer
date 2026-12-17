const path=require('node:path'),{execFileSync}=require('node:child_process');
exports.default=async function afterPack(context){
 if(context.electronPlatformName!=='darwin')return;
 const bundle=path.join(context.appOutDir,context.packager.appInfo.productFilename+'.app');
 // No developer identity is available. Sign the actual bundled executable and
 // nested frameworks after packaging; this does not notarize the app.
 execFileSync('/usr/bin/codesign',['--force','--deep','--sign','-','--timestamp=none',bundle],{stdio:'inherit'});
 execFileSync('/usr/bin/codesign',['--verify','--deep','--strict',bundle],{stdio:'inherit'});
};
