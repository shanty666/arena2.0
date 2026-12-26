const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const items=vm.runInNewContext(fs.readFileSync(__dirname+'/data/items.js','utf8')+'\nSHOP_TABLE');
const bonusKeys=[...new Set(items.flatMap(t=>Object.keys(t.bonus||{})))].sort();
const zones=['head','chest','belly','belt','legs'];
const family=t=>[t.slot,t.type,!!t.twoHand,t.slot==='shield'?t.armorClass:t.line||t.group,t.slot==='shield'?'':t.armorClass||''].join('|');
const vector=t=>JSON.stringify([...bonusKeys.map(k=>t.bonus?.[k]||0),...zones.flatMap(z=>t.ranges?.[z]||[0,0]),t.dmgMin||0,t.dmgMax||0]);
assert.equal(new Set(items.map(t=>t.id)).size,items.length);
let comparisons=0;
for(const t of items){
  if(t.slot==='shield')assert.ok(['Лёгкий','Средний','Тяжёлый'].includes(t.armorClass),t.id+' shield class');
  const earlier=items.filter(o=>o.minLvl<t.minLvl&&family(t)===family(o));
  const nearest=earlier.reduce((n,o)=>Math.max(n,o.minLvl),0);
  for(const o of earlier.filter(o=>o.minLvl===nearest)){
    assert.notEqual(vector(t),vector(o),t.id+' repeats '+o.id);
    if(t.slot==='weapon')assert.ok(t.dmgMin+t.dmgMax>o.dmgMin+o.dmgMax,t.id+' damage does not grow from '+o.id);
    comparisons++;
  }
}
console.log('PASS: '+items.length+' items, '+comparisons+' neighboring tier comparisons, shield classes.');
