// node simulate-dungeon-team.cjs [repetitions] [--groups] > results.json
// Exercises actual room creation, odd recruitment, shuffle, bot generation, team timers and XP.
// Rendering and persistent storage are stubbed; deterministic game clock and random seeds.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=__dirname,count=Number(process.argv[2]||2),modeGroups=process.argv.includes('--groups'),fixtures=require('./balance-paths.json').map((p,i)=>({...p,ap:0,style:["Танк","Берсерк","Уворотчик","Критовик","Ловкач","Универсал"][i%6],kind:"full",upg:0,craft:0,name:"profile-"+i}));assert(Number.isSafeInteger(count)&&count>0);
const read=f=>fs.readFileSync(path.join(root,f),'utf8'),noop=()=>{},nodes={};
const node=id=>nodes[id]??={style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>true},addEventListener:noop,removeAttribute:noop,querySelector:()=>node('child'),querySelectorAll:()=>[]};
const document={getElementById:node,querySelector:node,querySelectorAll:()=>[],addEventListener:noop,documentElement:{style:{}}};
const src=read('modules/combat/exchanges.js');
const pairs=src.slice(0,src.indexOf(' function closePanels()'))+`
 render=paint=syncDock=noop;docked=()=>true;
 return {tick,game:()=>game,resolve,begin,`+src.slice(src.indexOf('start,submit,center,paint,channel')).replace('center,','');
const game=require(path.join(root,'load-game.cjs')).replace(/^const exchanges=.*$/m,'');
// Expose only the test entry point, then let unchanged room/fill/launch/teams methods run.
const arena=read('arena.js').replace('return {participant,clear,gates,drinks,drink,panorama,guide,',`return {testChaos(n,seconds){selected='chaos';clear();const r=room(n,seconds,180);rooms=[r];r.rows[0].push(player.name);while(count(r)<n)fill(r);pending=r;launch();return match;},testGroup(n,seconds,fists){selected='group';clear();const r=room(n,seconds,180);r.unarmed=fists;rooms=[r];r.rows[0].push(player.name);while(count(r)<n)fill(r);pending=r;launch();return match;},participant,clear,gates,drinks,drink,panorama,guide,`);
assert(arena.includes('testChaos(n,seconds)'));
vm.compileFunction([read('data/items.js'),read('data/balance.js'),
'const matchMedia=()=>({matches:false,addEventListener:noop});',game,arena,pairs,'('+run.toString()+')();'].join('\n'),['document','window','localStorage','setTimeout','setInterval','noop','Math','Date','count','assert','emit','node','modeGroups','fixtures'])
(document,{}, {getItem:()=>null,setItem:noop},noop,noop,noop,Object.create(Math),{now:()=>0},count,assert,console.log,node,modeGroups,fixtures);

function run(){
 let seed=1,t=0,outcome,xp,personalDamage,teamActions;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 Date.now=()=>t;const items=new Map([...SHOP_TABLE,...dungeonWeaponRecipes].map(x=>[x.id,x]));getTemplate=id=>items.get(id)||null;
 const actualRecalc=recalcMaxHp;
 renderHome=wearSlot=save=renderBattleScreen=addLog=chatSave=chatAdd=switchChatTab=pushHistory=resetTurnDeadline=checkProgress=noop;
 chatLoad=()=>[];fighterName=f=>f.name;getFatigueLevel=()=>({dmgMult:1,dodgeMult:1,expMult:1,goldMult:1});guardGathering=()=>true;
 function recordEnd(result){
  personalDamage=combatState.damage[0];
  xp=awardBattleXp(result===1?1:.2);
  finishDailyBattle(result===1?'win':'loss');
  outcome=result;
  arena13.end();enemy=null;skillState=null;
 }
 victory=()=>recordEnd(1);defeat=()=>recordEnd(0);
 showTotals=gain=>{outcome=.5;xp=gain;personalDamage=combatState.damage[0]};
 noOpponentFound=()=>{arena13.end();enemy=null;};
 const rows=[];
 const styles=Object.keys(BOT_PATHS);
 for(const [si,fixture] of fixtures.entries())for(const n of (modeGroups?[4,6]:[2,3,4,5,6,7,8,9,10]))for(let rep=0;rep<count;rep++)for(const fists of (modeGroups?[false,true]:[false]))for(const rare of [false,true]){
  const {level,ap,style}=fixture;
  seed=(500000+level*1000000+si*10000+ap*271+n*97+rep*7919)>>>0;t=0;outcome=null;xp=0;personalDamage=0;teamActions=0;
  currentLocation='arena';currentTab='fight';enemy=null;arena13.end();
  const outfit=fixture.kind,upg=fixture.upg,recipe=dungeonWeaponRecipes.find(r=>r.level===level&&r.profile===style);
  player={...fixture.stats,name:'Игрок',level,ap,equipment:Object.fromEntries(Object.entries(fixture.gear).map(([k,id])=>{if(k==="weapon"||k==="shield"&&isWeapon(getTemplate(id)))id=rare&&(k==="weapon"||process.argv.includes("--double"))?recipe.id:recipe.sourceId;return [k,{id,dur:getMaxDurability(getTemplate(id)),upg:isWeapon(getTemplate(id))?upg:0,craft:isWeapon(getTemplate(id))?0:fixture.craft}]})),hp:1,maxHp:1,exp:XP_TABLE[level][ap],money:0,dailyProgress:{},questProgress:{locationKills:{}}};
  recalcMaxHp();player.hp=player.maxHp;
  player.moves=availableMoves(player).sort((a,b)=>Number(TECHNIQUES[b].style===style)-Number(TECHNIQUES[a].style===style)).slice(0,3);
  const seconds=[30,60,90,180][rep%4];
  const match=modeGroups?arena13.testGroup(n,seconds,fists):arena13.testChaos(n,seconds);
  if(!match||!exchanges.active){rows.push({rare,level,ap,style,n,rep,fists,outfit,upg,name:fixture.name,miss:true});continue;}assert(arena13.mode===(modeGroups?'group':'chaos'));assert.equal(isUnarmedBattle(),fists);
  const g=exchanges.game(),size=Math.ceil(n/2);
  assert.equal(g.ours.length,size);assert.equal(g.foes.length,size);assert.equal(g.pairs.length,size*size);
  assert.equal(!!match.extra,!modeGroups&&n%2===1);assert.equal(match.rows.flat().length,size*2);
  assert.equal(new Set([...g.ours,...g.foes].map(f=>f.name)).size,size*2);
  assert.ok(g.ours[0]===player&&g.foes.every(f=>f.level===level));
  const sum=team=>team.reduce((s,f)=>s+battlePower(f),0);
  const own=sum(g.ours),foe=sum(g.foes),gap=Math.abs(own-foe)/Math.min(own,foe)*100;
  const speed=[4000,8000,16000,22000][rep%4];
  while(exchanges.active){
   t+=250;exchanges.tick();if(!exchanges.active)break;
   assert.ok(t<1800000,'chaos timeout '+level+' '+n+' '+rep);
   assert.ok([...g.ours,...g.foes].every(f=>Number.isFinite(f.hp)));
   if(player.hp<=0||t%speed)continue;
   const opts=exchanges.game().pairs.filter(p=>p.a===player&&p.b.hp>0&&p.from!==player);
   const p=opts.find(q=>q.from)||opts.find(q=>q.ready<=t);
   if(!p)continue;
   enemy=p.b;skillState=p.state;
   const deck=moveDeck(player),skill=deck.find(id=>!waitForMove(player,id,battleRounds+1)&&(id!==17||player.hp<player.maxHp*.8));
   const hits=randomTwoZones(),blocks=randomTwoZones();
   if(maxBlockZones()===3)blocks.push(ZONES.find(x=>!blocks.includes(x)));
   const choice={hits:hits.slice(0,maxAttackZones()),blocks:blocks.slice(0,maxBlockZones()),skill};
   if(p.from)exchanges.resolve(p,choice,t);else exchanges.begin(p,player,choice,t);
   teamActions++;
  }
  assert.ok(outcome!==null&&Number.isFinite(xp)&&xp>=0,'missing result');
  rows.push({rare,level,style,name:fixture.name,ap,n,size,rep,outfit,upg,seconds,fists,win:outcome,rounds:battleRounds,gameSeconds:t/1000,xp,personalDamage,gap,own,foe,teamActions});
 }
 assert.equal(rows.length,fixtures.length*(modeGroups?4:9)*count*2);
 emit(JSON.stringify(rows));
}
