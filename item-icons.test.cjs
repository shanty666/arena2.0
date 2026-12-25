const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8');
const sandbox={};
vm.createContext(sandbox);
vm.runInContext(read('data/items.js')+'\n'+read('data/item-icons.js')+'\n'+read('modules/combat/opponents.js')+'\n globalThis.catalog=SHOP_TABLE;globalThis.iconIndex=ITEM_ICON_INDEX;',sandbox);
const scope=sandbox.catalog.filter(item=>item.minLvl>=1&&item.minLvl<=5);
assert.equal(sandbox.iconIndex.size,scope.length);
const seen=new Set();
for(const item of scope){
  assert.ok(item.minLvl>=1&&item.minLvl<=5,item.id);
  const a=sandbox.iconIndex.get(item.id);
  assert.ok(a && a.i>=0 && a.i<a.cols*a.rows,item.id);
  assert.equal(a.sheet,item.slot==='weapon'?item.type:item.slot,item.id);
  assert.ok(fs.existsSync('assets/items/'+a.sheet+'.webp'),item.id);
  const html=sandbox.gearImage(item);
  assert.match(html,/background-image:url\(assets\/items\//,item.id);
  assert.ok(!seen.has(html),'duplicate icon '+item.id);
  seen.add(html);
}
assert.ok(!sandbox.gearImage({slot:'head'}).includes('assets/items/'),'empty slot uses original atlas');
assert.ok(!sandbox.gearImage({slot:'potion'}).includes('assets/items/'),'potion uses original atlas');
assert.ok(!sandbox.gearImage({id:'future',slot:'weapon',type:'swords'}).includes('assets/items/'),'future items retain fallback');
console.log('PASS: '+scope.length+' catalog items, '+seen.size+' unique icon positions, all atlas files, empty-slot and consumable fallbacks.');
