// node ai.test.cjs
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
Object.assign(game, {addLog:noop, renderBattleScreen:noop, wearSlot:noop, recalcMaxHp:noop,
  getFatigueLevel:()=>({dmgMult:1,dodgeMult:1}), combatState:{}, skillState:null});
const {BOT_LEVELS,BOT_TRAITS,arena13,exchanges}=vm.runInContext('({BOT_LEVELS,BOT_TRAITS,arena13,exchanges})',game);
const make=style=>game.generateBot({level:5,ap:0},{style,ap:0,outfit:'full',upg:0});
game.Math.random=()=>.75;
const hero=game.player={...make('Танк').baseStats,level:5,hp:350,maxHp:350,equipment:{},dailyProgress:{}};
const bot=game.enemy=make('Универсал');
game.initSkillState();
const mind=game.botMind(bot);
mind.trait='Тактик';
const action={hits:['ноги'],blocks:['голова','грудь']};
for(const level of BOT_LEVELS){
  const rival={};
  mind.level=level;
  for(let i=0;i<10;i++)game.rememberOpponent(bot,rival,action,5);
  assert.equal(mind.history.get(rival)?.length||0,level.depth);
}
for(let i=0;i<5;i++)game.rememberOpponent(bot,hero,action,0);
action.hits[0]='грудь';
const move=game.botAction(bot,hero);
assert.equal(move.blocks[0],'ноги');
assert.ok(!['голова','грудь'].includes(move.hits[0]));
game.attackZones=['пояс'];game.blockZones=['ноги'];game.skillState.selectedSkill=2;
assert.deepEqual(game.botAction(bot,hero),move);
assert.equal(mind.history.get(hero).length,5);
assert.equal(move.skill,null);
mind.state.round=2;
assert.notEqual(game.botAction(bot,hero).skill,17);
bot.hp=Math.floor(bot.maxHp*.25);
assert.equal(game.botAction(bot,hero).skill,17);
const next=make('Берсерк');
game.prepareMove(bot,game.botAction(bot,hero));
assert.equal(mind.state.ready[17],Infinity);
assert.equal(mind.state.next,6);
assert.equal(game.botAction(bot,next).skill,null);
game.prepareMove(bot,null);game.prepareMove(bot,null);
assert.ok([15,16].includes(game.botAction(bot,next).skill));
assert.ok(!mind.history.has(next));
arena13.mode='fists';
assert.equal(game.botAction(bot,hero).skill,null);
arena13.mode='group';
const other=make('Танк'),friend=make('Уворотчик');
other.hp=1;
assert.equal(game.botTarget(bot,[next,other],[]),other);
other.hp=other.maxHp;friend.hp=1;
mind.trait='Осторожный';
assert.equal(game.botTarget(bot,[next,other],[{from:other,a:friend,b:other}]),other);
mind.trait='Мстительный';
game.rememberOpponent(bot,other,action,8);
assert.equal(game.botTarget(bot,[next,other],[]),other);
const before=JSON.stringify([hero,game.skillState,game.combatState]);
exchanges.background=true;
game.wearSlot=()=>assert.fail('background equipment wear');
game.window.pulse=()=>assert.fail('background animation');
game.battleRounds=28;
for(const trait of BOT_TRAITS){
  for(const level of BOT_LEVELS){
    const a=make('Ловкач'),b=make('Танк');
    Object.assign(game.botMind(a),{trait,level});
    for(let n=0;n<8&&a.hp>0&&b.hp>0;n++){
      const choice=game.botAction(a,b);
      assert.equal(new Set(choice.hits).size,choice.hits.length);
      assert.equal(choice.blocks.length,1);
      game.resolveMoves(choice,game.botAction(b,a),a,b);
      assert.equal(game.moveState(a).round,n+1);
      assert.ok(Number.isFinite(a.hp+b.hp));
    }
  }
}
assert.equal(JSON.stringify([hero,game.skillState,game.combatState]),before);
console.log('OK memory, hidden inputs, healing, cooldowns, targeting, 24 profiles, background isolation');

// With the same RNG stream, repeated attacks should change experienced bots' choices.
let seed=149;
const rates=BOT_LEVELS.map(level=>{
  seed=149;
  game.Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tank=make('Танк');
  Object.assign(game.botMind(tank),{level,trait:'Уравновешенный'});
  for(let n=0;n<8;n++)game.rememberOpponent(tank,hero,{hits:['голова'],blocks:['ноги']},1);
  let guard=0,attack=0;
  for(let n=0;n<1000;n++){
    const choice=game.botAction(tank,hero);
    if(choice.blocks.includes('голова'))guard++;
    if(choice.hits.includes('ноги'))attack++;
  }
  return [guard,attack];
});
for(let i=1;i<rates.length;i++){
  assert.ok(rates[i][0]>rates[i-1][0]);
  assert.ok(rates[i][1]<rates[i-1][1]);
}
// Контроль той же последовательности решений новичка и мастера при фиксированном seed.
assert.deepEqual(rates[0],[390,220]);
assert.deepEqual(rates[3],[967,14]);
assert.ok(rates[1][0]<700 && rates[1][1]>62);
assert.ok(rates[2][0]<850 && rates[2][1]>33);
console.log('1000 choices per level (guard head, hit legs)',rates);

const adaptive=make('Танк');
Object.assign(game.botMind(adaptive),{level:BOT_LEVELS[3],trait:'Тактик'});
game.Math.random=()=>.75;
for(const zone of ['голова','ноги']){
  for(let i=0;i<8;i++)game.rememberOpponent(adaptive,hero,{hits:[zone],blocks:[]},1);
  assert.ok(game.botAction(adaptive,hero).blocks.includes(zone));
}
