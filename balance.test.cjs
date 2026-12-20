// node combat.test.cjs
const assert = require('node:assert/strict');
const vm = require('node:vm');
const read = file => require('node:fs').readFileSync(__dirname + '/' + file, 'utf8');
const nodes = {};
const noop = () => {};
const element = id => nodes[id] ??= {style:{}, classList:{add:noop, remove:noop}, addEventListener:noop};
const game = vm.createContext({
  document:{querySelectorAll:()=>[],getElementById:element, querySelector:element, addEventListener:noop},
  matchMedia:()=>({matches:false,addEventListener:noop}), window:{}, setInterval:noop, setTimeout:noop, Math:Object.create(Math)
});
for (const path of ['data/items.js','data/balance.js']) vm.runInContext(read(path), game);
const script = require('./load-game.cjs');
new vm.Script(script);
vm.runInContext(script.split('(function init()')[0], game);
const paths=require('./balance-paths.json');
assert.equal(paths.length,30);
Object.assign(game,{addLog:noop,fighterName:()=>""});
const used=new Set();
for(const {level,stats,auto,hp,deck,gear} of paths){
  const p=game.player={level,...stats,autoEnd:auto,ap:0,equipment:{},inventory:[],moves:deck};
  for(const [slot,id] of Object.entries(gear))p.equipment[slot]=game.makeItemInstance(id);
  game.syncEndurance();
  assert.equal(p.autoEnd,auto);
  game.validateLoadout();
  assert.deepEqual(p.inventory,[]);
  game.recalcMaxHp();
  assert.equal(p.maxHp,hp);
  assert.deepEqual([...game.moveDeck(p)],deck);
  for(const skill of deck){
    game.initSkillState();
    game.battleRounds=3;
    game.prepareMove(p,{skill,blocks:[]});
    assert.equal(game.skillState.p.fx,skill);
    assert.equal(game.skillState.p.next,6);
    assert.equal(game.skillState.p.ready[skill],skill===17?Infinity:level===2&&game.availableMoves(p).length===1?6:9);
    used.add(skill);
  }
}
console.log('30 builds OK');
assert.equal(used.size,18);
const hero=game.player={level:0,ap:0,end:1,equipment:{},exp:game.XP_TABLE[5][0],freePoints:0,totalEarned:0};
game.checkProgress();
game.syncEndurance();
assert.equal(hero.level,5);
assert.equal(hero.autoEnd,37);
assert.equal(hero.end,38);
assert.equal(hero.maxHp,278);
assert.equal(game.getResetCost(5),30);
console.log('18 techniques and progression OK');
