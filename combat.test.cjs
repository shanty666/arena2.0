// node combat.test.cjs
const assert = require('node:assert/strict');
const vm = require('node:vm');
const read = file => require('node:fs').readFileSync(__dirname + '/' + file, 'utf8');
const nodes = {};
const noop = () => {};
const element = id => nodes[id] ??= {style:{}, classList:{add:noop, remove:noop}, addEventListener:noop};
const game = vm.createContext({
  document:{querySelectorAll:()=>[],getElementById:element, querySelector:element, addEventListener:noop},
  window:{}, setInterval:noop, setTimeout:noop, Math:Object.create(Math)
});
for (const path of ['data/items.js','data/balance.js']) vm.runInContext(read(path), game);
const script = [...read('index.html').matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .find(m => m[1].includes('function strike('))[1];
new vm.Script(script);
vm.runInContext(script.split('(function init()')[0], game);
Object.assign(game, {addLog:noop, renderBattleScreen:noop, wearSlot:noop, recalcMaxHp:noop,
  getFatigueLevel:()=>({dmgMult:1,dodgeMult:1}), combatState:{}, skillState:null});
const ids = game.SHOP_TABLE.map(x=>x.id);
assert.equal(new Set(ids).size, ids.length);
assert.equal(game.getTemplate('p_ri_strannogo_voitelya').price,35);
const pairs = new Set();
for(let i=0;i<5;i++) for(let j=0;j<4;j++){
  const rolls = [(i+.5)/5,(j+.5)/4];
  game.Math.random = ()=>rolls.shift();
  const zones = game.randomTwoZones();
  assert.notEqual(...zones);
  pairs.add(zones.join('/'));
}
assert.equal(pairs.size,20);
function fighter(equipment={}) {
  return {str:0,agi:0,intu:0,end:0,hp:100,equipment,dailyProgress:{},
    equipBonus:game.calcEquipBonusFromMap(equipment)};
}
game.Math.random = ()=>.99;
for (const playerAttacks of [true,false]) {
  for(const [i,zone] of game.ZONES.entries()){
    const attacker = fighter(), defender = fighter({chest:{id:'p_ch_bezumca',dur:1}});
    game.player = playerAttacks ? attacker : defender;
    game.enemy = playerAttacks ? defender : attacker;
    game.strike(attacker,defender,zone,[],20);
    assert.equal(100-defender.hp,[18,17,17,18,18][i],zone);
  }
}
assert.equal(fighter({chest:{id:'p_ch_bezumca',dur:0}}).equipBonus.dmgReduction,0);
for (const item of game.SHOP_TABLE) {
  const b = game.calcEquipBonusFromMap({[item.slot]:{id:item.id,dur:1}});
  for(const [key,value] of Object.entries(item.bonus||{}))
    assert.equal(b[key],value,item.id+' '+key);
  for(const [key,value] of Object.entries(item.zoneArmor||{})){
    assert.ok(Object.values(game.ARMOR_KEY).includes(key));
    assert.equal(b.zoneArmor[key],value,item.id);
  }
}
let result = '';
game.victory = ()=>{result+='W';game.enemy=null};
game.defeat = ()=>{result+='L';game.enemy=null};
game.Math.random = ()=>0;
for(const mode of ['attack','reply','timeout']){
  game.player=fighter(); game.enemy=fighter();
  const defender=mode==='attack'?game.enemy:game.player;
  defender.agi=100;
  game.player.hp=game.enemy.hp=1;
  game.attackZones=mode==='attack'?['грудь']:[];
  game.blockZones=[];
  if(mode==='timeout') game.timeoutSkip();
  else element('fightBtn').onclick();
}
assert.equal(result,'LWW');
console.log('OK', ids.length, 'items, 20 block pairs, armor both ways, counter kills');
for(const reverse of [false,true]) {
  const a=fighter(), d=fighter();
  game.player=reverse?d:a;
  game.enemy=reverse?a:d;
  game.Math.random=()=>.99;
  game.strike(a,d,'голова',['голова'],20);
  assert.equal(d.hp,100);
  a.intu=25;
  game.Math.random=()=>.05;
  game.strike(a,d,'голова',['голова'],20);
  assert.equal(d.hp,88);
}
game.Math.random=()=>.5;
for(const t of game.SHOP_TABLE.filter(t=>t.slot==='weapon')){
  const equipment={weapon:{id:t.id,dur:1}};
  if(!t.twoHand) equipment.shield={id:'p_s_legkiy_krugly',dur:1};
  game.player=fighter(equipment);
  game.enemy={equipMap:equipment};
  assert.equal(new Set(game.enemyBlocks()).size,game.maxBlockZones());
}
