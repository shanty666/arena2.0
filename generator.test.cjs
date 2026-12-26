// node generator.test.cjs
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
const {BOT_PATHS,TECHNIQUES}=vm.runInContext("({BOT_PATHS,TECHNIQUES})",game);
let seed=451;
game.Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
let count=0;
for(let level=1;level<=5;level++){
 const last=game.XP_TABLE[level].length-1;
 const scores={bare:[],partial:[],full:[]};
 for(let ap=0;ap<=last;ap++)for(const style of Object.keys(BOT_PATHS)){
  for(let i=0;i<30;i++){
   const outfit=Object.keys(scores)[i%3];
   const bot=game.generateBot({level,ap},{style,outfit,ap:i<3?ap:undefined});
   const {baseStats:s,equipMap:eq}=bot;
   assert.equal(bot.level,level);
   assert.ok(bot.ap>=0&&bot.ap<=last&&Math.abs(ap-bot.ap)<=1);
   const p=game.player={...s,level,ap:bot.ap,equipment:eq};
   const earned=game.AP_REWARDS.slice(0,level).flat().concat(game.AP_REWARDS[level].slice(0,bot.ap+1));
   assert.equal(s.autoEnd,game.automaticEnd(p));
   assert.equal(s.str+s.agi+s.intu+s.end-s.autoEnd,16+earned.reduce((a,b)=>a+b,0));
   for(const [slot,inst] of Object.entries(eq)){
    const t=game.getTemplate(inst.id);
    assert.ok(game.checkRequirements(t).ok&&game.checkMinLevel(t));
    assert.ok(t.slot===slot||slot==='ring2'&&t.slot==='ring1'||slot==='shield'&&game.isWeapon(t)&&!t.twoHand);
    assert.equal(inst.dur,game.getMaxDurability(t));
   }
   assert.ok(!eq.shield||!game.weaponAt(p)?.twoHand);
   assert.equal(bot.dmgMin,game.getWeaponRange(p).min);
   assert.equal(bot.dmgMax,game.getWeaponRange(p).max);
   game.recalcMaxHp();
   assert.equal(bot.hp,p.maxHp);
   const rating=game.battlePower(bot);
   assert.equal(rating,game.battlePower(p));
   assert.ok(rating>0);
   scores[outfit].push(rating);
   assert.deepEqual([...game.moveDeck(bot)],[...bot.moves]);
   if(outfit==='bare')assert.equal(Object.keys(eq).length,0);
   else {
    assert.ok(eq.weapon);
    if(style==='Танк')assert.equal(game.handItem(eq,'shield')?.slot,'shield');
    if(style==='Ловкач')assert.equal(game.weaponHands(bot).length,2);
    for(const move of TECHNIQUES){
      if(move.style===style&&level>=move.level)assert.ok(bot.moves.includes(move.id),[level,bot.ap,style,move.id].join(' '));
    }
   }
   count++;
  }
 }
 console.log(level,...Object.values(scores).map(arr=>Math.round(arr.reduce((a,b)=>a+b)/arr.length)));
}
console.log(count,'bots OK');

// Location monsters share hero level, never the hero's gear/AP. Bosses stay fixed.
for(const loc of game.LOCATIONS.filter(x=>['forest','caves','graveyard'].includes(x.id))){
 game.currentLocation=loc.id;
 for(let level=loc.minLevel;level<=13;level++){
  game.Math.random=()=>.9;
  game.player={level,ap:0,str:1,agi:1,intu:1,end:1,equipment:{}};
  const normal=game.makeEnemy();
  assert.equal(normal.level,level);
  assert.equal(normal.ap,0);
  assert.equal(normal.isElite,false);
  game.player={...game.player,ap:game.XP_TABLE[level].length-1,str:100,agi:100,intu:100,end:100};
  const other=game.makeEnemy();
  assert.deepEqual(normal.baseStats,other.baseStats);
  assert.deepEqual(normal.equipMap,other.equipMap);
  game.Math.random=()=>0;
  const elite=game.makeEnemy();
  assert.equal(elite.level,level);assert.equal(elite.isElite,true);
  assert.ok(elite.maxHp>=Math.floor(normal.maxHp*game.ELITE_HP_MULT));
 }
}
for(const loc of game.LOCATIONS.filter(x=>x.isBoss)){
 game.currentLocation=loc.id;game.player={level:5};game.Math.random=()=>0;
 const boss=game.makeBossEnemy();
 assert.equal(boss.level,loc.minLevel);assert.equal(boss.isBoss,true);assert.equal(boss.isElite,false);
}
console.log('Location levels 0–13, elite scaling, gear independence and fixed bosses OK');

// A story encounter is the same ordinary monster, not a boosted or discounted bot.
let targeted=0;
for(const loc of game.LOCATIONS.filter(x=>['forest','caves'].includes(x.id))){
 game.currentLocation=loc.id;
 for(let level=loc.minLevel;level<=13;level++)for(const [i,name] of loc.enemies.entries()){
  game.player={level,ap:0,str:1,agi:1,intu:1,end:1,equipment:{}};
  let rolls=[.99,(i+.1)/loc.enemies.length];game.Math.random=()=>rolls.shift()??0;
  const ordinary=game.makeEnemy();assert.equal(ordinary.name,name);
  game.Math.random=()=>0;const story=game.makeEnemy(name);
  assert.deepEqual(story,ordinary);assert.equal(story.isElite,false);targeted++;
 }
}
console.log('Story targets:',targeted,'ordinary comparisons, identical stats, gear and difficulty');
