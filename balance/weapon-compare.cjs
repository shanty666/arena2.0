// node balance/weapon-compare.cjs [project-directory] [repetitions] [--profile-skills] > results.json
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const root=path.resolve(process.argv[2]||'.'),N=+(process.argv[3]||120),profileSkills=process.argv.includes('--profile-skills');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');const noop=()=>{},n={style:{},classList:{add:noop,remove:noop},addEventListener:noop},document={getElementById:()=>n,querySelector:()=>n,querySelectorAll:()=>[],addEventListener:noop};const g=vm.createContext({document,window:{},setInterval:noop,setTimeout:noop,matchMedia:()=>({matches:false,addEventListener:noop}),Math:Object.create(Math)});
for(const f of ['data/items.js','data/balance.js'])vm.runInContext(read(f),g);
vm.runInContext(require(path.join(root,'load-game.cjs')),g);
const techs=vm.runInContext('TECHNIQUES',g);
const styles=['Танк','Берсерк','Уворотчик','Критовик','Ловкач','Универсал'],paths=JSON.parse(read('balance-paths.json'));
const lookup=new Map(g.SHOP_TABLE.map(t=>[t.id,t]));g.getTemplate=id=>lookup.get(id)||null;
Object.assign(g,{addLog:noop,wearSlot:noop,recalcMaxHp:noop,fighterName:()=>'',getFatigueLevel:()=>({dmgMult:1,dodgeMult:1})});
let seed=1;g.Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function build(level,style,variant='std',upgrade=0){
 const src=paths[(level-1)*6+styles.indexOf(style)];
 const gear={...src.gear}, original=lookup.get(gear.weapon);
 if(variant==='2h'){
  const type=style==='Танк'?'clubs':style==='Берсерк'?'axes':'swords';
  const w=g.SHOP_TABLE.find(t=>t.minLvl===level&&t.type===type&&t.twoHand&&t.line===style);
  assert(w,level+style);gear.weapon=w.id;delete gear.shield;
 }else if(variant==='pair'){assert(!original.twoHand);gear.shield=gear.weapon;}
 else if(variant==='single'){delete gear.shield;}
 const p={...src.stats,level,ap:0,autoEnd:src.auto,equipment:Object.fromEntries(Object.entries(gear).map(([s,id])=>[s,{id,dur:100,upg:lookup.get(id).slot==='weapon'?upgrade:0}])),dailyProgress:{},style,name:style};
 for(const [slot,inst] of Object.entries(p.equipment))assert(g.checkRequirements(lookup.get(inst.id),p).ok,level+' '+style+' '+variant+' '+slot);
 g.player=p;const b=g.getEquipBonus(),wr=g.getWeaponRange(p);p.hp=p.maxHp=50+6*(p.end+b.end)+b.hpFlat;p.cached=b;
 p.moves=g.availableMoves(p).sort((a,b)=>profileSkills?Number(techs[b].style===style)-Number(techs[a].style===style):0).slice(0,3);
 const bot={...p,baseStats:{str:p.str,agi:p.agi,intu:p.intu,end:p.end,autoEnd:p.autoEnd},equipMap:p.equipment,equipBonus:b,dmgMin:wr.min,dmgMax:wr.max,style};
 for(const k of ['str','agi','intu','end'])bot[k]=p[k]+b[k];delete bot.cached;
 const h=g.weaponHands(p),avg=h.reduce((sum,z)=>{let r=g.getWeaponRange(p,z);let a=0;for(let i=r.min;i<=r.max;i++)a+=g.scaledHit(i+g.weaponPower(p,b,z)+b.dmgBonus,p,z,h.length===2);return sum+a/(r.max-r.min+1)},0);
 // Expected pure landed hit damage incl armor/block approximated only via duels below.
 return {p,bot,avg,bs:g.battlePower(p),blocks:g.maxBlockZones(),name:lookup.get(gear.weapon).name,price:[gear.weapon,gear.shield].filter(id=>id&&lookup.get(id).slot==='weapon').reduce((s,id)=>s+lookup.get(id).price,0),range:g.getFullCombatStats().damageText};
}
g.getEquipBonus=()=>g.player.cached||g.calcEquipBonusFromMap(g.player.equipment);
function duel(a,b,s){
 seed=s;const p=g.player={...a.p,dailyProgress:{}},e=g.enemy={...b.bot,dailyProgress:{}};
 g.combatState={dodgeBoost:0};g.initSkillState();
 for(g.battleRounds=1;g.battleRounds<=300;g.battleRounds++){
  const deck=g.moveDeck(p),skill=deck.find(id=>!g.waitForMove(p,id,g.battleRounds));
  const hits=g.maxAttackZones()===2?g.randomTwoZones():[g.randomZone()];
  const blocks=g.randomTwoZones().slice(0,g.maxBlockZones());
  g.resolveMoves({hits,blocks,skill},g.botAction(e,p));
  assert(Number.isFinite(p.hp+e.hp));
  if(p.hp<=0||e.hp<=0)return [p.hp>0?1:0,g.battleRounds];
 }
 return [.5,300];
}
function versus(a,b,num,seed0){let wa=0,rounds=0,cap=0;for(let i=0;i<num;i++){const s=seed0+i*7919;let [w,r]=duel(a,b,s);wa+=w;rounds+=r;cap+=r===300;[w,r]=duel(b,a,s+17);wa+=1-w;rounds+=r;cap+=r===300;}return {win:wa/(2*num),rounds:rounds/(2*num),cap,n:2*num};}
const rows=[],cross=[];
for(let l=1;l<=5;l++){
 for(const [style,variant] of [['Танк','2h'],['Берсерк','2h'],['Критовик','2h'],['Берсерк','pair'],['Уворотчик','pair'],['Критовик','pair']]){
  const reference=build(l,style,'std'),alt=build(l,style,variant);const r=versus(alt,reference,N,500000+l*30000+styles.indexOf(style)*2000+(variant==='pair'?500:0));
  rows.push({level:l,style,variant,base:reference.name,alt:alt.name,baseAvg:reference.avg,altAvg:alt.avg,baseBS:reference.bs,altBS:alt.bs,baseBlocks:reference.blocks,altBlocks:alt.blocks,basePrice:reference.price,altPrice:alt.price,...r});
 }
 const builds=styles.map(s=>build(l,s));for(let i=0;i<styles.length;i++)for(let j=i+1;j<styles.length;j++){
  const [a,b]=[builds[i],builds[j]];const r=versus(a,b,Math.round(N/2),900000+l*30000+i*2000+j*300);cross.push({level:l,a:styles[i],b:styles[j],...r});
 }
}
console.log(JSON.stringify({rows,cross}));
