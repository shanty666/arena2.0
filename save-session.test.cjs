const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const dialog={open:false,showModal(){this.open=true},close(){this.open=false}},nodes={saveAccess:dialog,saveAccessText:{},saveAccessAction:{}};
let raw='{"name":"Hero","money":10,"activeMs":0,"_arenaBattle":{"version":1}}',writes=0,fail=false;
const g=vm.createContext({document:{getElementById:id=>nodes[id]},localStorage:{getItem:()=>raw,setItem(k,v){if(fail)throw Error('quota');raw=v;writes++}},player:{name:'Hero'},location:{reload(){}},console:{warn(){}}});
vm.runInContext(fs.readFileSync(__dirname+'/modules/save-session.js','utf8'),g);
vm.runInContext('saveExpected=localStorage.getItem(HERO_SAVE_KEY)',g);
assert.equal(g.writeHeroSave(raw),true);assert.equal(writes,0);
g.checkpointHeroTime(900);assert.equal(JSON.parse(raw).activeMs,900);assert.equal(JSON.parse(raw)._arenaBattle.version,1);assert.equal(writes,1);
fail=true;const original=raw;assert.equal(g.writeHeroSave('{"name":"Hero","money":11}'),false);assert.equal(raw,original);assert.equal(dialog.open,true);
fail=false;vm.runInContext('saveBlocked=false',g);assert.equal(g.writeHeroSave('{"name":"Hero","money":11}'),true);
raw='{"name":"Hero","money":99}';assert.equal(g.writeHeroSave('{"name":"Hero","money":12}'),false);assert.equal(JSON.parse(raw).money,99);assert.match(nodes.saveAccessText.textContent,/другой вкладке/);
// Ни запись героя, ни запись времени не имеют права менять данные при загрузке.
vm.runInContext('saveBlocked=false;saveLoading=true;saveExpected=localStorage.getItem(HERO_SAVE_KEY)',g);
const beforeLoad=raw;assert.equal(g.writeHeroSave('{"name":"Hero","money":0}'),false);
g.checkpointHeroTime(999999);assert.equal(raw,beforeLoad);
raw=JSON.stringify({id:'token',until:Date.now()+5000});assert.equal(g.liveTakeover(raw),true);
assert.equal(g.liveTakeover(JSON.stringify({id:'old',until:Date.now()-1})),false);
const cancelled=raw;raw=null;assert.equal(g.liveTakeover(cancelled),false);
console.log('PASS save writer: stale overwrite blocked, quota failure preserves old save, clock checkpoint preserves unfinished fight.');
