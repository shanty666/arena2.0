// node power.test.cjs [duels per side]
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
Object.assign(game,{addLog:noop,wearSlot:noop,recalcMaxHp:noop,fighterName:()=>'',getFatigueLevel:()=>({dmgMult:1,dodgeMult:1})});
let seed=81725;
// Fixed equipment and stats during each duel. Cache only immutable lookups.
const catalog=new Map(game.SHOP_TABLE.map(t=>[t.id,t]));
game.getTemplate=id=>catalog.get(id)||null;
const available=game.availableMoves;
game.availableMoves=f=>f.unlocked||available(f);
game.getEquipBonus=()=>game.player.cached||game.calcEquipBonusFromMap(game.player.equipment);
game.Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
// Контрольная сумма с исходными весами 25/20/15/15/15/10.
function baseline(f){
  const {stats,weapon,protection,hp,mods,moves,agi,intu}=game.powerComponents(f);
  return Math.round(1000*(.25*(stats+.25*(agi+intu))/20+.20*weapon/32+
    .15*protection+.15*mods/50+.15*hp/280+.10*moves/3));
}
function build(path,kind){
  const {level,stats,auto,gear}=path;
  const p=game.player={level,...stats,autoEnd:auto,equipment:{},dailyProgress:{blocks:0,dodges:0}};
  for(const [slot,id] of Object.entries(gear)){
    if(kind==='bare'||kind==='partial'&&!['weapon','shield','chest'].includes(slot))continue;
    p.equipment[slot]={id,dur:5,upg:kind==='up'&&slot==='weapon'?3:0};
  }
  if(kind==='late'){
    const n=game.XP_TABLE[level].length-1;
    p.end+=n;p.autoEnd+=n;p.ap=n;
    p.str+=game.AP_REWARDS[level].slice(1).reduce((a,v)=>a+v,0);
  }
  const b=game.getEquipBonus(),wr=game.getWeaponRange(p);
  p.hp=p.maxHp=50+6*(p.end+b.end)+b.hpFlat;
  const bot={level,baseStats:p,equipMap:p.equipment,equipBonus:b,dmgMin:wr.min,dmgMax:wr.max,hp:p.hp,maxHp:p.hp};
  for(const key of ['str','agi','intu','end'])bot[key]=p[key]+b[key];
  p.cached=b;p.unlocked=available(p);bot.unlocked=available(bot);assert.deepEqual([...p.unlocked],[...bot.unlocked]);
  const power=game.battlePower(p);
  assert.equal(power,game.battlePower(bot));
  assert.ok(power>0);
  return {p,bot,power,kind,initial:baseline(p)};
}
const sets=paths.map(path=>{
  const variants=['bare','partial','full','up','late'].map(k=>build(path,k));
  const [bare,part,full,up,late]=variants.map(v=>v.power);
  assert.ok(bare<part&&part<=full&&full<up&&full<late,JSON.stringify([bare,part,full,up,late]));
  return variants;
});
console.log(sets.map(v=>v[2].power).join(' '));
assert.equal(sets.length,30);
for(const [bare,,full] of sets){
  const p=full.p;
  assert.equal(game.battlePower({...p,hp:1,moves:[]}),full.power);
  const broken=Object.fromEntries(Object.entries(p.equipment).map(([s,item])=>[s,{...item,dur:0}]));
  assert.equal(game.battlePower({...p,equipment:broken}),bare.power);
}
function duel(a,b){
  const p=game.player={...a.p},e=game.enemy={...b.bot};
  game.combatState={dodgeBoost:0};
  game.initSkillState();
  const deck=game.moveDeck(p);
  let cursor=0;
  for(game.battleRounds=1;game.battleRounds<=200;game.battleRounds++){
    let skill;
    for(let i=0;i<deck.length;i++){
      const id=deck[cursor++%deck.length];
      if(!game.waitForMove(p,id,game.battleRounds)){skill=id;break}
    }
    const hits=f=>game.weaponHands(f).length===2?game.randomTwoZones():[game.randomZone()];
    game.resolveMoves({hits:hits(p),blocks:game.randomTwoZones().slice(0,game.maxBlockZones()),skill},
      {hits:hits(e),blocks:game.enemyBlocks(e)});
    assert.ok(Number.isFinite(p.hp+e.hp));
    if(p.hp<=0||e.hp<=0)return p.hp>0?1:0;
  }
  throw Error('Round limit');
}
// node power.test.cjs --bots [pairs per level]
function generatedDuels(count) {
  function fighter(level,ap){
    const bot=game.generateBot({level,ap},{ap});
    const p=game.player={...bot.baseStats,level,ap,equipment:bot.equipMap,
      hp:bot.hp,maxHp:bot.hp,moves:bot.moves,cached:bot.equipBonus,dailyProgress:{blocks:0,dodges:0}};
    bot.unlocked=available(bot);
    p.unlocked=available(p);
    return {p,bot,power:game.battlePower(bot)};
  }
  const groups=[1.05,1.10,1.20,Infinity].map(limit=>({limit,pairs:0,wins:0}));
  for(let level=1;level<=5;level++){
    const last=game.XP_TABLE[level].length-1;
    for(let i=0;i<count;i++){
      const ap=i%(last+1);
      const a=fighter(level,ap),b=fighter(level,Math.min(last,Math.max(0,ap+Math.floor(game.Math.random()*3)-1)));
      const [high,low]=a.power>=b.power?[a,b]:[b,a];
      const group=groups.find(g=>high.power/low.power<=g.limit);
      const wins=duel(high,low)+1-duel(low,high);
      group.pairs++;
      group.wins+=high.power===low.power?1:wins;
    }
  }
  for(const g of groups)console.log(g.limit,g.pairs,g.wins,(50*g.wins/g.pairs).toFixed(1)+'%');
}
if(process.argv[2]==='--bots'){
  const count=Number(process.argv[3]||200);
  assert.ok(Number.isSafeInteger(count)&&count>0);
  generatedDuels(count);
} else {
const samples=Number(process.argv[2]||4);
assert.ok(Number.isSafeInteger(samples)&&samples>0);
const rows=[];
for(let i=0;i<30;i++){
 const a=sets[i][2];
 for(let j=i+1;j<6*(1+Math.floor(i/6));j++)rows.push([a,sets[j][2],'styles']);
 for(const v of sets[i])if(v!==a)rows.push([a,v,v.kind]);
}
for(let i=0;i<30;i++){
 const other=sets[i%6===5?i-5:i+1];
 for(const j of [1,3,4])rows.push([sets[i][2],other[j],"mixed"]);
}
const data=rows.map(([a,b,label])=>{
 let wins=0;
 for(let k=0;k<samples;k++)wins+=duel(a,b)+1-duel(b,a);
 return [label,a.power,b.power,wins/(samples*2),a.initial,b.initial];
});
console.log(data.length*2*samples,'duels');
for(const label of new Set(data.map(r=>r[0]))){
 const group=data.filter(r=>r[0]===label);
 console.log(label,...[1,2,3].map(i=>Math.round(group.reduce((sum,r)=>sum+r[i],0)/group.length*(i===3?100:1))));
}
if(process.env.RESULTS)require('fs').writeFileSync(process.env.RESULTS,JSON.stringify(data));
for(const label of ['styles','mixed']){
  const group=data.filter(r=>r[0]===label);
  for(const [lo,hi] of [[1,1.1],[1.1,1.2],[1.2,Infinity]]){
    const rates=[];
    for(const [,a,b,w] of group){
      const ratio=Math.max(a,b)/Math.min(a,b);
      if(ratio>=lo&&ratio<hi)rates.push(a===b?.5:a>b?w:1-w);
    }
    if(rates.length)console.log(label,lo,hi,rates.length,(100*rates.reduce((a,b)=>a+b)/rates.length).toFixed(1)+'%');
  }
}
for(const label of ['styles','mixed']){
  const group=data.filter(r=>r[0]===label);
  for(const column of [4,1]){
    const ratios=group.map(r=>Math.max(r[column],r[column+1])/Math.min(r[column],r[column+1]));
    console.log(label,column===4?'initial':'calibrated','max ratio',Math.max(...ratios).toFixed(3));
  }
}
}
