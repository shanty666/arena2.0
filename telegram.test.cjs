const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const code=html.match(/<script>\s*\/\* Telegram is optional:[\s\S]*?<\/script>/)[0].replace(/^<script>|<\/script>$/g,'');
function fixture(app){
 const events={},docEvents={},nodes={},warnings=[];
 const element=()=>({setAttribute(){},appendChild(n){this.child=n}});
 const document={
  readyState:'loading',
  createElement:element,
  getElementById:id=>nodes[id],
  body:{appendChild(n){nodes[n.id]=n}},
  addEventListener:(k,fn)=>docEvents[k]=fn
 };
 const window={Telegram:app?{WebApp:app}:undefined,addEventListener:(k,fn)=>events[k]=fn};
 vm.runInNewContext(code,{document,window,console:{warn:(...args)=>warnings.push(args)}});
 return {window,document,events,nodes,warnings,loaded(){document.readyState='interactive';docEvents.DOMContentLoaded()}};
}
let ready=0,expanded=0;
const normal=fixture({ready(){ready++},expand(){expanded++}});
normal.window.arenaTelegramReady();assert.equal(ready,0);
normal.loaded();normal.window.arenaTelegramReady();assert.equal(ready,1);assert.equal(expanded,1);
const delayed=fixture();delayed.loaded();delayed.window.Telegram={WebApp:{ready(){ready++},expand(){expanded++}}};
delayed.window.arenaTelegramReady();delayed.window.arenaTelegramReady();assert.equal(ready,2);assert.equal(expanded,2);
const failure=fixture({ready(){throw new Error('bridge unavailable')},expand(){expanded++}});
failure.loaded();assert.equal(expanded,3);
for(let i=0;i<5;i++)failure.events.error({message:'Script error.',lineno:0});
assert.equal(failure.warnings.length,6);
assert.equal(Object.keys(failure.nodes).length,1);
failure.nodes.startupNotice.child.onclick();assert.equal(failure.nodes.startupNotice.hidden,true);
failure.events.error({message:'Script error.',lineno:0});assert.equal(failure.nodes.startupNotice.hidden,true);
assert.equal((html.match(/telegram\.org\/js\/telegram-web-app\.js/g)||[]).length,1);
assert.ok(!fs.readFileSync('modules/core.js','utf8').includes('window.onerror ='));
const opaque=fixture();opaque.loaded();
opaque.events.error({message:'Script error.',lineno:0});
assert.equal(opaque.warnings.length,1);
assert.equal(Object.keys(opaque.nodes).length,0);
opaque.events.error({message:'ReferenceError: game state',filename:'https://example.test/arena.js',lineno:147,error:new Error('game state')});
assert.match(opaque.nodes.startupNotice.textContent,/arena.js:147/);
const missing=fixture();missing.loaded();
missing.events.error({target:{tagName:'SCRIPT',src:'https://example.test/missing.js'}});
assert.match(missing.nodes.startupNotice.textContent,/missing.js/);
assert.ok(html.indexOf('src="modules/core.js?') < html.indexOf('src="arena.js?'));
console.log('PASS: early/late SDK, initialization order, bridge, opaque vs actionable diagnostics.');
