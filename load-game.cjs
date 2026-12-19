// Load the game in script order. Replace only browser-side integrations for headless combat.
const fs=require('node:fs');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const parts=[...read('index.html').matchAll(/<script src="(modules\/[^"?]+\.js)(?:\?[^"]*)?"/g)]
 .map(m=>m[1]).filter(f=>!f.includes('/ui/')&&!f.endsWith('/exchanges.js'));
module.exports='const exchanges={defer:()=>false,active:false},arena13={mode:"",advance:()=>false};\n'+parts.map(read).join('\n').split('(function init()')[0];
