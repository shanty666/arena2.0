const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const code=html.match(/<script>\s*\/\* Telegram is optional:[\s\S]*?<\/script>/)[0].replace(/^<script>|<\/script>$/g,'');
function fixture(app){
 const events={},docEvents={},nodes={},warnings=[],timers=[],status={hidden:true};
 const element=tag=>({tagName:tag?.toUpperCase(),setAttribute(){},appendChild(n){this.child=n}});
 const document={
  readyState:'loading',
  createElement:element,
  getElementById:id=>id==="telegramStatus"?status:nodes[id],
  body:{appendChild(n){nodes[n.id]=n}},
  addEventListener:(k,fn)=>docEvents[k]=fn
 };
 const window={Telegram:app?{WebApp:app}:undefined,addEventListener:(k,fn)=>events[k]=fn};
 vm.runInNewContext(code,{document,window,setTimeout:fn=>timers.push(fn),console:{warn:(...args)=>warnings.push(args)}});
 return {window,document,events,nodes,warnings,timers,status,loaded(){document.readyState='interactive';docEvents.DOMContentLoaded()}};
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
function failedSdk(f){
 let retry;
 const script={id:'telegramSdk',tagName:'SCRIPT',src:'https://telegram.org/js/telegram-web-app.js?65',replaceWith(next){retry=next;}};
 f.events.error({target:script});f.window.arenaTelegramRetry(script);
 assert.equal(f.nodes.startupNotice,undefined);assert.equal(f.status.hidden,true);
 assert.equal(f.timers.length,1);f.timers.shift()();assert.equal(retry.src,script.src+'&retry=1');
 return retry;
}
const restored=fixture();restored.loaded();const retry=failedSdk(restored);
let recovered=0;restored.window.Telegram={WebApp:{ready(){recovered++},expand(){recovered++}}};
retry.onload();retry.onload();assert.equal(recovered,2);assert.equal(restored.status.hidden,true);
assert.equal(restored.nodes.startupNotice,undefined);
const unavailable=fixture();unavailable.loaded();const final=failedSdk(unavailable);
unavailable.events.error({target:final});final.onerror();assert.equal(unavailable.status.hidden,false);
assert.equal(unavailable.nodes.startupNotice,undefined);assert.equal(unavailable.timers.length,0);
unavailable.events.error({target:{tagName:'SCRIPT',src:'https://example.test/arena.js'}});
assert.match(unavailable.nodes.startupNotice.textContent,/arena.js/);
assert.equal(unavailable.warnings.length,3);
assert.match(html,/<script id="telegramSdk" async src="https:\/\/telegram\.org\/js\/telegram-web-app\.js\?65"/);
console.log('PASS: early/late SDK, single recovery attempt, permanent failure in settings only, local errors preserved, initialization order.');
