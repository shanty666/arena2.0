const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const noop=()=>{},game=vm.createContext({save:noop,renderShop:noop,renderHome:noop,alert:noop});
for(const f of ['data/items.js','data/balance.js','modules/progress.js'])
 vm.runInContext(fs.readFileSync(__dirname+'/'+f,'utf8'),game);
const prices=[200,300,400,500,1000];
for(const [i,price] of prices.entries()){
 const id='scroll_'+(i+1);
 assert.equal(game.UPGRADE_DATA[i].cost,price);
 assert.equal(game.SCROLLS.find(s=>s.id===id).price,price);
 for(const [balance,confirm,success] of [[price-1,true,false],[price,false,false],[price,true,true]]){
  game.player={money:balance,scrolls:{[id]:2},dailyProgress:{purchases:0}};
  game.confirm=message=>{assert.ok(message.includes('за '+price+' монет'));return confirm};
  game.buyScroll(id);
  assert.equal(game.player.money,balance-(success?price:0));
  assert.equal(game.player.scrolls[id],2+Number(success));
  assert.equal(game.player.dailyProgress.purchases,Number(success));
 }
}
assert.equal(game.SCROLLS.find(s=>s.id==='scroll_protect').price,500);
assert.deepEqual(Array.from(game.UPGRADE_DATA,s=>s.chance),[100,100,100,30,10]);
assert.deepEqual(Array.from(game.UPGRADE_DATA,s=>s.mult),[.1,.25,.5,.8,1.2]);
console.log('5 scroll prices, 15 purchase cases, unchanged protection/chances/multipliers OK');
