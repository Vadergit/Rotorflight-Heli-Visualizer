const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'), version=require('../package.json').version;
const html=fs.readFileSync(path.join(root,'Rotorflight-Heli-Visualizer.html'),'utf8');
if(!html.includes('</body>')||!html.includes('EMBEDDED') && !html.includes('builtinCatalog')) throw Error('Standalone HTML missing');
const csp='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\' \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; connect-src \'none\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'">';
fs.writeFileSync(path.join(__dirname,'index.html'),html.replace('<head>','<head>'+csp).replace(/Lokal · v[\d.]+/,'Desktop · v'+version).replace('</body>','<script src="ui.js"></script>\n</body>'));
