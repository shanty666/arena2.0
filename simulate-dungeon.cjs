// Paired seeds on the real combat engine; normal shop and crafted profiles face the same opponent.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const noop=()=>{},nodes={},element=id=>nodes[id]??={style:{},classList:{add:noop,remove:noop},addEventListener:noop};
const game=vm.createContext({document:{querySelectorAll:()=>[],getElementById:element,querySelector:element,addEventListener:noop},matchMedia:()=>({matches:false,addEventListener:noop}),window:{},setInterval:noop,setTimeout:noop,Math:Object.create(Math)});
for(const f of ['data/items.js','data/balance.js'])vm.runInContext(fs.readFileSync(f,'utf8'),game);
vm.runInContext(require('./load-game.cjs')+';globalThis.recipes=dungeonWeaponRecipes;globalThis.styles=Object.keys(BOT_PATHS);',game);
const paths=require('./balance-paths.json'),samples=Number(process.argv[2]||24),catalog=new Map([...game.SHOP_TABLE,...game.recipes].map(t=>[t.id,t]));
let seed=0;
game.Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
Object.assign(game,{getTemplate:id=>catalog.get(id)||null,addLog:noop,wearSlot:noop,recalcMaxHp:noop,fighterName:()=>'',getFatigueLevel:()=>({dmgMult:1,dodgeMult:1}),save:noop,renderBattleScreen:noop});
const available=game.availableMoves;
game.availableMoves=f=>f.unlocked||available(f);
game.getEquipBonus=()=>game.player.cached||game.calcEquipBonusFromMap(game.player.equipment);
function profile(i,rare){
 const path=paths[i],recipe=game.recipes.find(t=>t.level===path.level&&t.profile===game.styles[i%6]),p=game.player={level:path.level,...path.stats,autoEnd:path.auto,ap:0,equipment:{},dailyProgress:{blocks:0,dodges:0}};
 for(const [slot,id] of Object.entries(path.gear)){
  const replace=slot==='weapon'||slot==='shield'&&catalog.get(id)?.slot==='weapon';
  p.equipment[slot]={id:replace?(rare&&(slot==="weapon"||process.argv.includes("--double"))?recipe.id:recipe.sourceId):id,dur:20,upg:0};
 }
 p.cached=game.calcEquipBonusFromMap(p.equipment);
 const wr=game.getWeaponRange(p);p.hp=p.maxHp=50+6*(p.end+p.cached.end)+p.cached.hpFlat;
 p.unlocked=available(p);
 const bot={level:p.level,ap:0,style:recipe.profile,baseStats:p,equipMap:p.equipment,equipBonus:p.cached,dmgMin:wr.min,dmgMax:wr.max,hp:p.hp,maxHp:p.hp};
 for(const k of ['str','agi','intu','end'])bot[k]=p[k]+p.cached[k];
 bot.unlocked=available(bot);
 assert.ok(game.battlePower(p)>0);return {p,bot,recipe};
}
const base=paths.map((_,i)=>profile(i,false)),rare=paths.map((_,i)=>profile(i,true));
function fight(p,e,max=240){
 game.player=p;game.enemy=e;game.combatState={dodgeBoost:0};game.initSkillState();
 const deck=game.moveDeck(p);let cursor=0;
 for(game.battleRounds=1;game.battleRounds<=max;game.battleRounds++){
  let skill;
  for(let i=0;i<deck.length;i++){const id=deck[cursor++%deck.length];if(!game.waitForMove(p,id,game.battleRounds)){skill=id;break}}
  const hit=game.weaponHands(p).length===2?game.randomTwoZones():[game.randomZone()];
  const blocks=game.randomTwoZones().slice(0,game.maxBlockZones());
  while(blocks.length<game.maxBlockZones()){const z=game.randomZone();if(!blocks.includes(z))blocks.push(z)}
  game.resolveMoves({hits:hit,blocks,skill},game.botAction(e,p));
  assert.ok(Number.isFinite(p.hp+e.hp));
  if(p.hp<=0||e.hp<=0)return p.hp>0?1:0;
 }
 return .5;
}
const duelRows=[];const prepared=process.argv.includes("--prepared");
if(!process.argv.includes("--expedition"))for(let i=0;i<30;i++){
 const wins=[0,0],caps=[0,0],l=paths[i].level;
 for(let j=(l-1)*6;j<l*6;j++)for(let k=0;k<samples;k++)for(let v=0;v<2;v++){
  seed=500000+i*20000+j*300+k;
  const a=structuredClone((v?rare:base)[i].p),b=structuredClone(base[j].bot);
  const win=fight(a,b);wins[v]+=win;caps[v]+=win===.5;
 }
 duelRows.push({level:l,profile:rare[i].recipe.profile,n:6*samples,base:wins[0],rare:wins[1],caps,power:[game.battlePower(base[i].bot),game.battlePower(rare[i].bot)]});
}
const expeditionRows=[];
for(let i=12;i<30;i++){
 let wins=0,stages=[0,0,0],spent=0;
 for(let k=0;k<samples*2;k++){
  seed=1800000+i*300+k;
  const p=structuredClone(base[i].p);
  // Real cave enemies and same strength helper; one guaranteed potion after each early win;
  // no optional loot, no offline healing or extra gear, no durability loss in this combat-only model.
  for(let f=0;f<3;f++){
   game.player=p;game.currentLocation='caves';
   const enemy=game.dungeonEnemyStrength(game.locationEnemy(["Пещерный паук","Слепой краб","Пещерный тролль"][f]),f,f===2);
   const victory=fight(p,enemy);if(victory!==1)break;
   stages[f]++;
   if(f<2){const heal=(f===0?30:80)+(prepared?80:0);spent+=Math.min(p.maxHp-p.hp,heal);p.hp=Math.min(p.maxHp,p.hp+heal);}
   else wins++;
  }
 }
 expeditionRows.push({level:paths[i].level,profile:base[i].recipe.profile,n:samples*2,stages,wins,healing:spent});
}
const rate=(a,b)=>a.reduce((s,r)=>s+r[b],0)/a.reduce((s,r)=>s+r.n,0);
if(duelRows.length)console.log("Duels",duelRows.reduce((s,r)=>s+2*r.n,0),rate(duelRows,"base"),rate(duelRows,"rare"),"caps",duelRows.reduce((s,r)=>s+r.caps[0]+r.caps[1],0));
console.log("Expedition",expeditionRows.reduce((s,r)=>s+r.n,0),rate(expeditionRows,"wins"),"by profile",expeditionRows.map(r=>r.level+":"+r.profile+":"+Math.round(100*r.wins/r.n)).join(" "));
if(process.env.RESULTS)fs.writeFileSync(process.env.RESULTS,JSON.stringify({duelRows,expeditionRows},null,2));
console.log(JSON.stringify(duelRows));
