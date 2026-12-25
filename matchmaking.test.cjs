// node matchmaking.test.cjs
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
let seed=4801;
game.Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(const [score,band] of [[899,null],[900,'weak'],[949,'weak'],[950,'equal'],[1050,'equal'],[1051,'strong'],[1100,'strong'],[1101,null]]){
  assert.equal(game.duelBand(1000,score),band);
}
const rolls={weak:0,equal:0,strong:0};
for(let i=0;i<10000;i++)rolls[game.rollDuelBand(i/10000)]++;
assert.deepEqual(rolls,{weak:2000,equal:6500,strong:1500});
const arena=vm.runInContext('arena13',game);
const pick=game.rollDuelBand;
let count=0,miss=0,changed=0;
const actual={weak:0,equal:0,strong:0};
function check(p,band){
  game.player=p;
  const before=JSON.stringify(p);
  const bot=game.matchOpponent(p,band);
  assert.equal(JSON.stringify(p),before);
  count++;
  if(!bot){console.log("miss",p.level,p.ap,arena.mode,game.battlePower(p));miss++;return;}
  assert.equal(bot.level,p.level);
  assert.ok(Math.abs(bot.ap-p.ap)<=1);
  const result=game.duelBand(game.battlePower(p),game.battlePower(bot));
  assert.ok(result);
  actual[result]++;
  if(result!==band)changed++;
}
for(const path of require('./balance-paths.json')){
  const {level,stats,auto,gear}=path;
  const equipment=Object.fromEntries(Object.entries(gear).map(([slot,id])=>[slot,game.makeItemInstance(id)]));
  const hero={...stats,level,ap:0,autoEnd:auto,equipment};
  for(let i=0;i<20;i++)check(hero,pick(i/20));
}
console.log('reference',count,actual,miss,changed);
for(let level=0;level<=game.MAX_LEVEL;level++){
 for(const ap of [0,game.XP_TABLE[level].length-1]){
  for(const outfit of ['bare','partial','full']){
    const b=game.generateBot({level,ap},{ap,outfit});
    const p={...b.baseStats,level,ap,equipment:b.equipMap};
    for(const mode of ['duel','practice','fists']){
      arena.mode=mode;
      check(p,mode==='duel'?pick():'equal');
    }
  }
 }
}
console.log('all',count,actual,miss,changed);
assert.equal(miss,0);
assert.ok(changed<30);
arena.mode='';
for(const loc of game.LOCATIONS.slice(1)){
  game.currentLocation=loc.id;
  for(const roll of [0,.99]){
    game.Math.random=()=>roll;
    game.player={level:1,ap:0,str:3,equipment:{}};
    const first=game.makeEnemy();
    game.player={level:5,ap:7,str:40,equipment:{weapon:game.makeItemInstance('w_bulava_zlodeya')}};
    const scaled=game.makeEnemy();
    if(loc.isBoss) assert.deepEqual(scaled,first);
    else {
      assert.equal(first.level,Math.max(1,loc.minLevel));
      assert.equal(scaled.level,Math.max(5,loc.minLevel));
      game.player={level:5,ap:0,str:3,equipment:{}};
      assert.deepEqual(game.makeEnemy(),scaled);
    }
    assert.equal(first.location,loc.id);
    assert.equal(first.isBoss,!!loc.isBoss);
    assert.equal(first.isElite,!loc.isBoss&&roll<game.ELITE_CHANCE);
    assert.ok(first.hp>0&&first.dmgMin>0);
  }
}
game.currentLocation='arena';
game.Math.random=()=>.44;
game.player={level:5,ap:0,str:1e6,end:1e6,intu:1,agi:1,equipment:{}};
assert.equal(game.makePvPEnemy(),null);
console.log('Scaled locations, fixed bosses, elite and no match OK');

seed=5241;
game.Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
arena.mode='group';
assert.throws(()=>game.balancedGroup(game.player,4),/Формат/);
assert.equal(game.balancedGroup(game.player,2),null);
for(const size of [2,3]){
  const gaps=[];
  let failed=0;
  for(let level=0;level<=game.MAX_LEVEL;level++){
    const last=game.XP_TABLE[level].length-1;
    const steps=level>=1&&level<=5?Array.from({length:last+1},(_,i)=>i):[0,last];
    for(const ap of steps)for(const style of vm.runInContext('Object.keys(BOT_PATHS)',game)){
      for(const outfit of ['bare','partial','full']){
        const b=game.generateBot({level,ap},{style,ap,outfit});
        const hero=game.player={level,ap,...b.baseStats,equipment:b.equipMap};
        const before=JSON.stringify(hero);
        const teams=game.balancedGroup(hero,size);
        assert.equal(JSON.stringify(hero),before);
        if(!teams){failed++;continue;}
        const {ours,theirs}=teams;
        assert.equal(ours.length,size-1);
        assert.equal(theirs.length,size);
        const bots=[...ours,...theirs];
        assert.equal(new Set(bots).size,2*size-1);
        for(const bot of bots){
          assert.equal(bot.level,level);
          assert.ok(Math.abs(bot.ap-ap)<=1);
        }
        const total=list=>list.reduce((sum,f)=>sum+game.battlePower(f),0);
        const a=total([hero,...ours]),c=total(theirs);
        assert.ok(Math.max(a,c)*100<=Math.min(a,c)*105);
        gaps.push(100*Math.abs(a-c)/Math.min(a,c));
      }
    }
  }
  assert.equal(failed,0);
  assert.ok(gaps.filter(x=>x<=1).length>=.95*gaps.length);
  console.log(size,gaps.length,'failed',failed,'mean',gaps.reduce((a,b)=>a+b)/gaps.length,'max',Math.max(...gaps),'within 1%',gaps.filter(x=>x<=1).length);
}

// Кулачные группы: реальные вещи не учитываются, все боты без экипировки.
arena.unarmed=true;
let fistGroups=0;
for(let level=0;level<=5;level++)for(const style of vm.runInContext('Object.keys(BOT_PATHS)',game)){
  const b=game.generateBot({level,ap:0},{style,ap:0,outfit:"full"});
  const hero=game.player={...b.baseStats,level,ap:0,equipment:b.equipMap};
  const before=JSON.stringify(hero),power=game.battlePower(hero);
  assert.equal(power,game.battlePower({...hero,equipment:{}}));
  assert.equal(game.weaponAt(hero),null);
  for(const size of [2,3]){
    const teams=game.balancedGroup(hero,size);
    assert.ok(teams);
    assert.equal(JSON.stringify(hero),before);
    for(const bot of [...teams.ours,...teams.theirs]){
      assert.equal(Object.keys(bot.equipMap).length,0);
      assert.equal(bot.maxHp,50+6*bot.baseStats.end);
      assert.deepEqual([bot.dmgMin,bot.dmgMax],[3,5]);
    }
    const total=list=>list.reduce((sum,f)=>sum+game.battlePower(f),0);
    const a=total([hero,...teams.ours]),c=total(teams.theirs);
    assert.ok(Math.max(a,c)<=1.05*Math.min(a,c));
    fistGroups++;
  }
}
arena.unarmed=false;
console.log('Кулачные группы:',fistGroups,'подборов, без экипировки, баланс команд ≤5%');
