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

// Резервный поиск: все четыре направления очков и дорогие реальные комплекты.
// Проверяем бюджет по существующим порогам XP (старые лишние AP_REWARDS не начисляются).
let reserves=0;
function checkLegal(bot,hero){
  assert.ok(bot,JSON.stringify([hero.level,hero.ap,hero.str,hero.agi,hero.intu,hero.end,game.battlePower(hero)]));
  const {level,ap,baseStats:s}=bot;
  const budget=16+game.AP_REWARDS.slice(0,level+1).reduce((sum,r,l)=>sum+
    r.slice(0,l===level?ap+1:game.XP_TABLE[l].length).reduce((a,b)=>a+b,0),0);
  assert.equal(level,hero.level);
  assert.ok(Math.abs(ap-hero.ap)<=1);
  assert.equal(s.autoEnd,game.automaticEnd({level,ap}));
  assert.equal(s.str+s.agi+s.intu+s.end-s.autoEnd,budget);
  assert.ok(s.str>=1&&s.agi>=1&&s.intu>=1&&s.end>s.autoEnd);
  for(const [slot,inst] of Object.entries(bot.equipMap)){
    const item=game.getTemplate(inst.id);
    assert.ok(game.checkRequirements(item,s).ok&&game.checkMinLevel(item,level));
    assert.ok(item.slot===slot||slot==='ring2'&&item.slot==='ring1'||slot==='shield'&&game.isWeapon(item)&&!item.twoHand);
    assert.equal(inst.dur,game.getMaxDurability(item));
    assert.ok(inst.upg>=0&&inst.upg<=5&&inst.craft>=0&&inst.craft<=3);
  }
  assert.ok(!bot.equipMap.shield||!game.weaponAt(bot)?.twoHand);
  assert.equal(bot.hp,50+6*bot.end+bot.equipBonus.hpFlat);
  assert.ok(game.duelBand(game.battlePower(hero),game.battlePower(bot)));
  reserves++;
}
seed=9381;
for(let level=0;level<=game.MAX_LEVEL;level++){
  const steps=[...new Set([0,game.XP_TABLE[level].length-1])];
  for(const ap of steps){
    for(const key of game.STAT_KEYS){
      // Проверка всех направлений без оружия.
      const autoEnd=game.automaticEnd({level,ap}),hero=game.player={level,ap,str:1,agi:1,intu:1,end:1+autoEnd,autoEnd,equipment:{}};
      hero[key]+=game.botPointBudget(level,ap);
      const old=JSON.stringify(hero);
      for(const mode of ['duel','fists']){
        arena.mode=mode;const bot=game.matchOpponent(hero,'equal');
        checkLegal(bot,hero);
        if(mode==='fists')assert.equal(Object.keys(bot.equipMap).length,0);
      }
      assert.equal(JSON.stringify(hero),old);
    }
    if(level>0)for(const style of vm.runInContext('Object.keys(BOT_PATHS)',game)){
      arena.mode='duel';
      const source=game.generateBot({level,ap},{style,ap,outfit:'full',upg:5,craft:3});
      const hero=game.player={...source.baseStats,level,ap,equipment:source.equipMap};
      checkLegal(game.matchOpponent(hero,'equal'),hero);
    }
  }
}
// Редкий законный критовик ур. 9: тяжёлый щит и полный +5/+3.
arena.mode='duel';
const criticalGear={weapon:'pilot_swords_2',shield:'bb_5_5_d',head:'p_h_kaska_duha',earring:'p_er_puteshestvennika',amulet:'p_am_predatelya',ring1:'p_ri_puteshestvennika',ring2:'p_ri_puteshestvennika',chest:'p_ch_duha3',belt:'p_bl_zlodeya2',legs:'p_lg_predatelya',wrists:'p_gl_snaypera',bracers:'p_br_bezumca',greaves:'p_gr_razboynika'};
const critical=game.player={level:9,ap:0,str:22,agi:21,intu:44,end:89,autoEnd:81,
  equipment:Object.fromEntries(Object.entries(criticalGear).map(([slot,id])=>[slot,{...game.makeItemInstance(id),upg:slot==='weapon'?5:0,craft:slot==='weapon'?0:3}]))};
for(let i=0;i<8;i++){
  seed=341139+20415*10007+i*821;
  checkLegal(game.matchOpponent(critical,['weak','equal','strong'][i%3]),critical);
}
// Независимый аудит: герой с законными, но нераспределёнными очками.
// До исправления высокие уровни без экипировки могли не находить противника.
let partialSearches=0;
for(const level of [8,9,10,13])for(const stat of ['agi','intu','end']){
  const autoEnd=game.automaticEnd({level,ap:0});
  const hero=game.player={level,ap:0,str:1,agi:1,intu:1,end:1+autoEnd,autoEnd,equipment:{},freePoints:game.botPointBudget(level,0)-12};hero[stat]+=12;
  for(const mode of ['duel','fists'])for(let i=1;i<=8;i++){
    seed=i;arena.mode=mode;const bot=game.matchOpponent(hero,'equal');
    assert.ok(bot,`Нераспределённые очки: ${mode} ${level}/${stat}`);
    const s=bot.baseStats;
    assert.ok(s.str+s.agi+s.intu+s.end-s.autoEnd<=4+game.botPointBudget(bot.level,bot.ap));
    assert.ok(s.str+s.agi+s.intu+s.end-s.autoEnd>=16);
    assert.ok(game.duelBand(game.battlePower(hero),game.battlePower(bot)));
    if(mode==='fists')assert.equal(Object.keys(bot.equipMap).length,0);
    partialSearches++;
  }
}
console.log('Нераспределённые очки:',partialSearches,'поисков, предел БС и бюджет сохранены');
arena.mode='';
assert.throws(()=>game.generateBot({level:5,ap:0},{upg:6}),/Недопустимые параметры/);
assert.throws(()=>game.generateBot({level:5,ap:0},{craft:4}),/Недопустимые параметры/);
console.log('Резерв: '+reserves+' поисков, реальный бюджет 0–13, законная заточка/укрепление, кулаки без экипировки.');
