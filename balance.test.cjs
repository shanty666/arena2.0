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

// The new scale keeps the same level/AP/stat budget and migrates a saved hero once.
assert.deepEqual([...game.XP_LEVELS],[0,660,2640,7150,15950,32450,59400,99000,159500,247500,363000,522500,715000,979000]);
for(let lvl=0;lvl<game.XP_TABLE.length;lvl++){
 const old=game.LEGACY_XP_TABLE[lvl],row=game.XP_TABLE[lvl];
 assert.equal(row.length,old.length);
 assert.equal(row[0],game.XP_LEVELS[lvl]);
 for(let ap=0;ap<row.length;ap++){
  const oldEnd=old[ap+1]??game.LEGACY_XP_TABLE[lvl+1]?.[0];
  const next=row[ap+1]??game.XP_TABLE[lvl+1]?.[0];
  if(next!==undefined)assert.ok(next>row[ap]);
  const saved={level:lvl,ap,exp:oldEnd===undefined?old[ap]:Math.floor((old[ap]+oldEnd)/2),freePoints:7,totalEarned:30,money:23};
  game.migrateExperience(saved);
  assert.equal(saved.level,lvl);assert.equal(saved.ap,ap);
  assert.equal(saved.freePoints,7);assert.equal(saved.totalEarned,30);assert.equal(saved.money,23);
  assert.ok(saved.exp>=row[ap]&&(next===undefined||saved.exp<next));
  const once=saved.exp;
  game.migrateExperience(saved);assert.equal(saved.exp,once);
 }
}

// A fixed power fixture isolates the reward logic from matchmaking.
const mode=vm.runInContext('arena13',game),exchanges=vm.runInContext('exchanges',game);
const oldPower=game.battlePower;game.battlePower=f=>f.power;
game.getFatigueLevel=()=>({expMult:1});
game.checkProgress=noop;
function start(level=3){
 game.player={level,ap:0,exp:game.XP_TABLE[level][0],hp:250,maxHp:250,power:1000};
 game.combatState={xp:new Map(),xpPower:1000,damage:[0,0]};
 game.battleRounds=0;game.skillState=null;mode.mode='group';exchanges.background=false;
}
const enemy=(level=3,power=1000,hp=250,elite=false)=>({level,power,hp,maxHp:hp,isElite:elite});
start();
const a=enemy(), b=enemy();
game.hurt(a,400,'hit');game.hurt(b,250,'hit');
assert.equal(game.combatState.damage[0],500,'overkill does not inflate real damage');
assert.equal(game.awardBattleXp(1),500,'two equal opponents');
assert.equal(game.awardBattleXp(1),0,'no duplicate reward');
start();const c=enemy();game.hurt(c,200,'hit');c.hp=250;game.hurt(c,250,'hit');
assert.equal(game.awardBattleXp(.2),50,'loss and healed damage cap');
start();const weak=enemy(2,1000,250,true), old=enemy(1,1000,250,true);
game.hurt(weak,250,'hit');game.hurt(old,250,'hit');
assert.equal(game.awardBattleXp(1),50,'anti-farm applies even to elite');
start();game.hurt(enemy(3,1200),250,'hit');assert.equal(game.awardBattleXp(1),313,'stronger opponent');
start();exchanges.background=true;game.hurt(enemy(),250,'ally');
exchanges.background=false;game.hurt(game.player,25,'incoming');
assert.equal(game.awardBattleXp(1),0,'allied and incoming damage earn no XP');
start();mode.mode='practice';game.hurt(enemy(),250,'hit');assert.equal(game.awardBattleXp(1),0,'practice no XP');
start(12);game.player.exp=game.XP_LEVELS[13]-5;game.hurt(enemy(12),250,'hit');
assert.equal(game.awardBattleXp(1),5,'cap XP at final level');
game.battlePower=oldPower;
console.log('XP scale, existing saves, personal damage, defeat, anti-farm, training and MAX OK');

// Passive work: displayed rewards match actual bounds, no early or duplicate collection.
let workNow=1000;
Object.assign(game,{Date:{now:()=>workNow},save:noop,renderHome:noop,alert:noop});
for(const [type,hours,min,max] of [['short',4,5,10],['medium',6,13,20],['long',8,25,25]]){
 for(const [rand,expected] of [[0,min],[.999999,max]]){
  game.player={level:3,money:0,workShift:null,workEndTime:0,dailyProgress:{}};
  game.Math.random=()=>rand;
  game.startWork(type);
  assert.equal(game.player.workEndTime,workNow+hours*3600000);
  game.collectWork();assert.equal(game.player.money,0);
  workNow=game.player.workEndTime;
  game.collectWork();assert.equal(game.player.money,expected);
  assert.equal(game.player.dailyProgress.workShifts,1);
  game.collectWork();assert.equal(game.player.money,expected);
  game.renderWorkSection();
  const html=element('workSection').innerHTML;
  assert.ok(html.includes('4 часа (5–10 монет)')&&html.includes('6 часов (13–20 монет)')&&html.includes('8 часов (25 монет)'));
 }
}
console.log('Work: 6 payout bounds, completion, duplicate collection and UI labels OK');

// Economy 1.0: all real items get the agreed price; repair uses the base value.
game.Date=Date;
Object.assign(game,{save:noop,renderHome:noop,renderInv:noop,renderShop:noop,renderEquip:noop,confirm:()=>true});
const multipliers=[1,1.5,2.5,2.3,1.8,1.8],adjust=[1,1,1.1,1.15,1.2,1.2];
for(const item of game.SHOP_TABLE){
 assert.equal(item.price,Math.round(Math.round(item.basePrice*(multipliers[item.minLvl]??1))*(adjust[item.minLvl]??1)));
 const max=game.getMaxDurability(item);
 const inst={id:item.id,dur:0};
 game.player={level:item.minLvl,equipment:{[item.slot]:inst},money:1000};
 for(let lost=0;lost<=max;lost++){
  inst.dur=max-lost;
  assert.equal(game.getRepairCost(item.slot),Math.ceil(lost*item.basePrice*40/(max*100)));
 }
}
for(let level=0;level<=5;level++){
 game.player={level};
 assert.equal(game.getDailyReward(level),5);
 for(const [rand,base] of [[0,1],[.5,2],[.999999,3]]){
  game.Math.random=()=>rand;
  assert.equal(game.getBattleGold(),Math.round(base*(1+level*.5)));
 }
}
// Actual entry point for character creation and daily reward.
Object.assign(game,{player:null,newStats:{str:4,agi:4,intu:4,end:4},left:0,requestedTab:()=>'home',switchTab:noop,startFakeChat:noop,renderBattleScreen:noop,closeCreateModalForce:noop});
element('nameInput').value='Test';element('genderInput').value='М';element('ageInput').value='25';
element('createBtn').onclick();assert.equal(game.player.money,10);
assert.ok(!game.player.dailyQuests.includes('d_work1'));
// Preserve two unrelated daily quests and replace only an impossible legacy work task.
game.player.dailyQuests=['d_work1','d_kill10','d_block20'];
game.ensureFields();assert.ok(!game.player.dailyQuests.includes('d_work1'));
assert.equal(game.player.dailyQuests.length,3);assert.ok(game.player.dailyQuests.includes('d_kill10')&&game.player.dailyQuests.includes('d_block20'));
assert.equal(new Set(game.player.dailyQuests).size,3);
game.player.dailyQuests=['d_work1','d_kill10','d_block20'];game.player.workShift='long';game.player.workEndTime=Date.now()+1000;
game.ensureFields();assert.ok(game.player.dailyQuests.includes('d_work1'));
game.player.workShift=null;game.player.workEndTime=0;game.player.dailyProgress.workShifts=1;
game.ensureFields();assert.ok(game.player.dailyQuests.includes('d_work1'));
game.player.dailyProgress.workShifts=0;game.player.dailyClaimed=['d_work1'];game.ensureFields();assert.ok(game.player.dailyQuests.includes('d_work1'));
game.player.dailyClaimed=[];game.player.dailyQuests=game.pickDailyQuests(0);
game.claimDailyReward();assert.equal(game.player.money,15);
game.claimDailyReward();assert.equal(game.player.money,15);
const t=game.SHOP_TABLE.find(t=>t.minLvl===1&&t.slot==='weapon'&&!t.twoHand&&t.line==='Универсал');
game.player.level=1;game.player.str=game.player.agi=game.player.intu=game.player.end=50;game.player.money=1000;
const bought=game.player.money;
game.buyItem(t.id);assert.equal(game.player.money,bought-t.price);
assert.equal(game.player.inventory[0].id,t.id);
game.equipItem(0);assert.equal(game.player.equipment.weapon.id,t.id);
game.player.equipment.weapon.dur=0;
const beforeRepair=game.player.money;
game.repairItem('weapon');assert.equal(game.player.money,beforeRepair-Math.ceil(t.basePrice*40/100));
assert.equal(game.player.equipment.weapon.dur,game.getMaxDurability(t));
game.unequip('weapon');const beforeSale=game.player.money;
game.sellItem(0);assert.equal(game.player.money,beforeSale+Math.floor(t.price/2));
console.log('Economy: prices, original repair costs, battle earnings, creation, daily gift and trade OK');

// Temporary quest payouts: existing objectives, one claim only, daily quests award no XP.
const permanentMoney={q_kill1:5,q_kill10:15,q_kill50:50,q_kill200:150,q_kill1000:500,q_lvl2:10,q_lvl5:30,q_buy3:5,q_equip3:5,q_forest20:20,q_caves15:35,q_lvl10:2000,q_lvl13:20000,q_graveyard10:300};
assert.equal(game.QUEST_TABLE.length,14);
for(const q of game.QUEST_TABLE)assert.equal(q.rewardMoney,permanentMoney[q.id]);
assert.equal(game.DAILY_QUESTS_POOL.length,14);
for(const q of game.DAILY_QUESTS_POOL){
 assert.ok([1,2].includes(q.rewardMoney));
 assert.equal(q.rewardPct,0);
}
Object.assign(game,{renderQuests:noop});
game.player.dailyQuests=['d_work1'];game.player.dailyClaimed=[];game.player.dailyProgress.workShifts=1;
game.player.exp=game.XP_TABLE[1][0];game.player.money=0;game.player.level=1;game.player.ap=0;
const dailyXp=game.player.exp;
game.claimDailyQuest('d_work1');assert.equal(game.player.money,1);assert.equal(game.player.exp,dailyXp);
game.claimDailyQuest('d_work1');assert.equal(game.player.money,1);
game.player.wins=1;game.player.questsClaimed=[];
game.claimQuest('q_kill1');assert.equal(game.player.money,6);
assert.equal(game.player.exp,dailyXp+Math.floor(game.levelRange()*.1));
game.claimQuest('q_kill1');assert.equal(game.player.money,6);
console.log('Quest temporary payouts, daily zero XP and duplicate prevention OK');

// A rolling 24-hour work budget survives midnight and reloads.
const H=3600000,DAY=24*H;
let capNow=Date.UTC(2026,0,1,20);
game.Date={now:()=>capNow};game.Math.random=()=>0;
const freshWork=()=>({level:3,money:0,workShift:null,workEndTime:0,workHistory:[],dailyProgress:{}});
game.player=freshWork();const firstStart=capNow;
game.startWork('short');assert.equal(game.getWorkQuota().remaining,4);
capNow+=4*H;game.collectWork();assert.equal(game.player.money,5);
game.startWork('medium');assert.equal(game.player.workShift,null);
game.startWork('long');assert.equal(game.player.workShift,null);
game.startWork('short');assert.equal(game.getWorkQuota().remaining,0);
capNow+=4*H;game.collectWork();assert.equal(game.player.money,10);
game.player=JSON.parse(JSON.stringify(game.player));
for(const type of ['short','medium','long']){game.startWork(type);assert.equal(game.player.workShift,null);}
game.renderWorkSection();assert.ok(element('workSection').innerHTML.includes('0 из 8 ч'));
assert.equal((element('workSection').innerHTML.match(/ disabled>/g)||[]).length,3);
capNow=firstStart+DAY-1;game.startWork('short');assert.equal(game.player.workShift,null);
capNow++;assert.equal(game.getWorkQuota().remaining,4);
game.startWork('long');assert.equal(game.player.workShift,null);
game.startWork('short');assert.equal(game.player.workShift,'short');
assert.equal(game.getWorkQuota().remaining,0);
// 6 hours leave two, which is not enough for any available shift.
game.player=freshWork();game.startWork('medium');capNow+=6*H;game.collectWork();
assert.equal(game.player.money,13);assert.equal(game.getWorkQuota().remaining,2);
assert.equal(game.getWorkQuota().nextIn,18*H);
game.startWork('short');assert.equal(game.player.workShift,null);
// A shift from a previous game version still counts even if collected before rendering.
game.player={level:3,money:0,workShift:'long',workEndTime:capNow,dailyProgress:{}};
game.collectWork();assert.equal(game.player.money,25);assert.equal(game.getWorkQuota().remaining,0);
game.startWork('short');assert.equal(game.player.workShift,null);
capNow+=16*H;assert.equal(game.getWorkQuota().remaining,8);
game.startWork('long');assert.equal(game.player.workShift,'long');
game.startWork('short');assert.equal(game.player.workShift,'long');
console.log('Work limit: rolling 24h, 4+4, 6, 8, midnight, reload, legacy shift, UI OK');
// Work access follows level, while a previously booked legacy shift is still paid.
for(let level=0;level<3;level++) {
 game.player={...freshWork(),level};
 for(const type of ['short','medium','long']){game.startWork(type);assert.equal(game.player.workShift,null);}
 assert.equal(game.player.workHistory.length,0);
 game.renderWorkSection();assert.ok(element('workSection').innerHTML.includes('с 3-го уровня'));
 assert.ok(!element('workSection').innerHTML.includes('work-shift-btn'));
 for(const roll of [0,.5,.999999]){game.Math.random=()=>roll;assert.ok(!game.pickDailyQuests(level).includes('d_work1'));}
}
game.player={...freshWork(),level:2,workShift:'long',workEndTime:capNow};
game.renderWorkSection();assert.ok(element('workSection').innerHTML.includes('work-collect-btn'));
game.collectWork();assert.equal(game.player.money,25);game.collectWork();assert.equal(game.player.money,25);
game.startWork('long');assert.equal(game.player.workShift,null);
game.player={...freshWork(),level:3};game.renderWorkSection();assert.ok(element('workSection').innerHTML.includes('work-shift-btn'));
game.startWork('long');assert.equal(game.player.workShift,'long');
console.log('Work: locked before 3, legacy collection preserved, enabled at 3, daily selection OK');

// Real victory rewards use the new monster odds and current hero level.
game.Date=Date;mode.training=()=>false;mode.end=noop;mode.mode='location';
Object.assign(game,{showTotals:noop,pushHistory:noop,renderBattleScreen:noop,renderHome:noop,save:noop,
  getFatigueLevel:()=>({expMult:1,goldMult:1})});
function lootWin(level,location,elite,roll,bossLevel=null,duel=false,fatigueMult=1){
 game.getFatigueLevel=()=>({expMult:1,goldMult:fatigueMult});
 game.Math.random=()=>roll;
 game.player={level,ap:0,exp:game.XP_TABLE[level][0],name:'Test',str:10,agi:10,intu:10,end:15,
  hp:100,maxHp:100,equipment:{},inventory:[],money:0,wins:0,losses:0,fatigue:0,
  questProgress:{locationKills:{}},dailyProgress:{kills:0,streak:0},materials:{t1:0,t2:0,t3:0}};
 game.currentLocation=location;game.isDuel=duel;
 game.enemy={level:bossLevel??level,isBoss:bossLevel!==null,isElite:elite,location,name:'Monster'};
 game.combatState={};
 game.victory();
 return game.player;
}
assert.equal(game.MONSTER_ITEM_DROP,.025);assert.equal(game.ELITE_ITEM_DROP,.125);
for(let level=1;level<=5;level++){
 const win=lootWin(level,'forest',false,.024999);
 assert.equal(win.inventory.length,1);
 assert.equal(game.getTemplate(win.inventory[0].id).minLvl,level);
 assert.equal(lootWin(level,'forest',false,.025).inventory.length,0);
 const elite=lootWin(level,'forest',true,.124999);
 assert.equal(elite.inventory.length,1);
 assert.equal(game.getTemplate(elite.inventory[0].id).minLvl,level);
 assert.equal(elite.materials.t1,1);
 assert.equal(lootWin(level,'forest',true,.125).inventory.length,0);
}
assert.equal(lootWin(0,'forest',true,0).inventory.length,0);
assert.equal(lootWin(3,'caves',true,0).materials.t2,1);
assert.equal(lootWin(3,'forest',true,0).materials.t2,0);
assert.equal(lootWin(3,'castle',false,0,3).materials.t3,1);
assert.equal(lootWin(5,'castle',false,0,3).inventory.length,0);
console.log('Monster loot: half odds, exact hero level, old weak boss, materials and level 0 OK');

// Victory bonus is added after ordinary PvP/elite multipliers and before fatigue.
for(const level of [0,1,2,3,4,5,6,13])for(const duel of [false,true])for(const elite of [false,true])for(const mult of [1,.8,.5]){
 let expected=Math.round(3*(1+level*.5));
 if(duel)expected=Math.floor(expected*game.PVP_REWARD_MULT);
 if(elite)expected=Math.floor(expected*game.ELITE_GOLD_MULT);
 expected=Math.max(1,Math.floor((expected+([0,2,2,3,3,3][level]??0))*mult));
 assert.equal(lootWin(level,'forest',elite,.999999,null,duel,mult).money,expected);
}
console.log('Victory bonus: levels 0–6 and 13, PvP/elite/fatigue boundaries OK');

// Daily quest v1: rotation, eligibility, rewards, legacy save, one replacement, progress.
game.Math.random=Math.random;
game.Date=Date;
game.player={...freshWork(),level:0};
for (const level of [0,1,2,3,5,13]) {
  let prev=[];
  for(let day=0;day<150;day++){
    const ids=game.pickDailyQuests(level,prev);
    const qs=ids.map(game.dailyQuest);
    assert.equal(new Set(ids).size,3);
    assert.ok(ids.every(id=>!prev.includes(id)));
    assert.ok(qs.some(q=>q.easy));
    assert.ok(qs.every(q=>(q.minLevel||0)<=level && !q.requiresSkill));
    assert.ok(qs.reduce((sum,q)=>sum+q.rewardMoney,0)<=5);
    prev=ids;
  }
}
game.player={...freshWork(),level:0,dailyProgress:{},dailyQuests:["d_fights2","d_forest2","d_elite1"],dailyClaimed:[],
  lastDailyReset:game.todayKey(),dailyYesterday:["d_win1","d_defense5","d_chaos1"],exp:0,equipment:{},inventory:[],str:5,agi:5,intu:5,end:5};
game.renderQuests=noop; game.renderHome=noop;
game.replaceDailyQuest("d_elite1");
assert.ok(!game.player.dailyQuests.includes("d_elite1"));
assert.ok(game.player.dailyReplaced);
const replaced=[...game.player.dailyQuests];
game.replaceDailyQuest("d_forest2");
assert.deepEqual([...game.player.dailyQuests],replaced);
game.player.dailyProgress={fights:2,wins:99};
game.claimDailyQuest("d_win1");assert.equal(game.player.money,0);
game.claimDailyQuest("d_fights2");assert.equal(game.player.money,1);
game.claimDailyQuest("d_fights2");assert.equal(game.player.money,1);
const persisted=JSON.parse(JSON.stringify(game.player));game.player=persisted;game.ensureFields();
assert.deepEqual([...game.player.dailyQuests],replaced);assert.ok(game.player.dailyReplaced);
game.player.lastDailyReset="2000-1-1";game.checkDailyReset();
assert.ok(game.player.dailyQuests.every(id=>!replaced.includes(id)));
assert.equal(game.player.dailyReplaced,false);assert.equal(game.player.dailyClaimed.length,0);
assert.equal(game.getDailyQuestProgress(game.dailyQuest("d_fights2")),0);
// Legacy current-day assignment and claim continue unchanged.
game.player.dailyQuests=["d_kill10","d_buy1","d_work1"];
game.player.dailyProgress={kills:10,purchases:1,workShifts:1};
game.player.dailyClaimed=[];game.ensureFields();
assert.ok(game.player.dailyQuests.includes("d_work1"));
game.claimDailyQuest("d_buy1");assert.equal(game.player.money,2);
game.player.lastDailyReset="2000-1-1";game.checkDailyReset();
assert.ok(game.player.dailyQuests.every(id=>game.DAILY_QUESTS_POOL.some(q=>q.id===id)));
game.player.dailyProgress={};
game.player.level=3;
game.enemy={name:"Волк",level:3,location:"forest",isElite:true};
game.combatState={questActed:true,xp:new Map(),xpPower:100};
mode.mode="practice";game.finishDailyBattle("win",1);game.dailyCombatProgress("hits");
assert.equal(game.player.dailyProgress.fights,undefined);assert.equal(game.player.dailyProgress.hits,undefined);
mode.mode="group";game.finishDailyBattle("loss");game.finishDailyBattle("win",2);
assert.equal(game.player.dailyProgress.team,2);
assert.equal(game.player.dailyProgress.returned,1);
assert.equal(game.player.dailyProgress.elite,1);
assert.equal(game.player.dailyProgress.materials,2);
game.finishDailyBattle("win");assert.equal(game.getDailyQuestProgress(game.dailyQuest("d_forest3")),1);
game.enemy.name="Кабан";game.finishDailyBattle("win");assert.equal(game.getDailyQuestProgress(game.dailyQuest("d_forest3")),2);
mode.mode="chaos";game.finishDailyBattle("draw");assert.equal(game.player.dailyProgress.chaos,1);
game.combatState.questActed=false;game.finishDailyBattle("win",2);assert.equal(game.player.dailyProgress.materials,2);
game.combatState.questActed=true;game.dailyCombatProgress("hits",5);assert.equal(game.getDailyQuestProgress(game.dailyQuest("d_hits5")),5);
console.log("Daily quests v1: 900 rotations, level gates, reward cap, replacement/reload, legacy claims, real battle counters OK");
{
const oldQuestPower=game.battlePower;
game.battlePower=f=>f.power;
game.player.power=100;game.player.level=3;game.player.dailyProgress={};
game.combatState={questActed:true,xp:new Map(),xpPower:100};
const equal={power:100,level:3,maxHp:100},weak={power:50,level:3,maxHp:100};
game.recordBattleDamage(weak,100);assert.equal(game.getDailyQuestProgress(game.dailyQuest("d_dignified")),0);
game.recordBattleDamage(equal,49);assert.equal(game.getDailyQuestProgress(game.dailyQuest("d_dignified")),0);
game.recordBattleDamage(equal,1);assert.equal(game.getDailyQuestProgress(game.dailyQuest("d_dignified")),1);
game.recordBattleDamage(equal,50);assert.equal(game.getDailyQuestProgress(game.dailyQuest("d_dignified")),1);
game.battlePower=oldQuestPower;
const {level,stats,deck,gear,auto}=paths.find(p=>p.level>=2&&p.deck.length);
game.player={level,...stats,autoEnd:auto,ap:0,equipment:{},inventory:[],moves:deck,dailyProgress:{}};
for(const [slot,id] of Object.entries(gear))game.player.equipment[slot]=game.makeItemInstance(id);
assert.ok(game.dailyCandidates(level).some(q=>q.id==="d_skill2"));
game.player.moves=[];assert.ok(!game.dailyCandidates(level).some(q=>q.id==="d_skill2"));
console.log("Daily quests: equal-strength personal damage threshold and technique eligibility OK");
}

// City introduction: optional, ordered, persistent and once per hero.
{
 const before=game.player.money=10;
 game.player.cityIntroStep=undefined;game.player.cityIntroVersion=undefined;game.player.exp=0;
 game.currentTab="quests";game.enemy=null;
 game.renderHome=noop;game.renderQuests=noop;game.updateQuestBadge=noop;
 assert.equal(game.cityIntroStep(),0);
 assert.equal(game.advanceCityIntro("hall"),false);
 game.claimCityIntro();assert.equal(game.player.money,before);
 const route=["start","home","bag","hall","castle","try","forge","arena","gates","return"];
 for(let i=0;i<route.length;i++){
   assert.equal(game.advanceCityIntro(route[(i+1)%route.length]),false);
   assert.equal(game.advanceCityIntro(route[i]),true);
   assert.equal(game.cityIntroStep(),i+1);
   assert.equal(game.advanceCityIntro(route[i]),false);
   game.player=JSON.parse(JSON.stringify(game.player));
   assert.equal(game.cityIntroStep(),i+1);
   assert.equal(game.player.money,before);
 }
 game.currentTab="city";game.claimCityIntro();assert.equal(game.player.money,before);
 game.currentTab="quests";game.claimCityIntro();assert.equal(game.player.money,13);
 assert.equal(game.player.exp,0);assert.equal(game.cityIntroStep(),11);
 game.player=JSON.parse(JSON.stringify(game.player));
 game.claimCityIntro();assert.equal(game.player.money,13);
 assert.equal(game.advanceCityIntro("start"),false);
 // A previous version already paid the reward. A partially completed route retains its original steps.
 game.player.cityIntroVersion=undefined;game.player.cityIntroStep=8;
 assert.equal(game.cityIntroRoute().length,7);game.claimCityIntro();assert.equal(game.player.money,13);
 game.player.cityIntroStep=3;
 assert.equal(game.advanceCityIntro("forge"),true);
 for(const key of ["arena","gates","return"])assert.equal(game.advanceCityIntro(key),true);
 assert.equal(game.cityIntroStep(),7);game.claimCityIntro();assert.equal(game.player.money,16);
 game.claimCityIntro();assert.equal(game.player.money,16);
}
console.log("New resident: ordered route, persisted steps, no premature or duplicate payment, zero XP OK");

// General quests must leave the arena mode to the hero; dedicated quests keep their routes.
for(const q of game.QUEST_TABLE.filter(q=>['kills','level'].includes(q.type))) assert.equal(game.questDestination(q).id,'fight');
for(const id of ['d_win1','d_fights2','d_hits5','d_kill10','d_crit10']) assert.equal(game.questDestination(game.dailyQuest(id)).id,'fight');
for(const [id,dest] of [['d_team1','group'],['d_chaos1','chaos'],['d_duel3','duel'],['d_material1','forest']]) assert.equal(game.questDestination(game.dailyQuest(id)).id,dest);
console.log('Quest routes: general arena vs dedicated modes OK');
