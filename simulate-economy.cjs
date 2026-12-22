// node simulate-economy.cjs [duel|mixed] [seeds per class/profile=2] [days=120] > economy.jsonl
// Independent heroes, real engine/rewards/repair/quests, simulated clock. Mixed: every fourth fight is a hunt.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const noop=()=>{},nodes={},node=id=>nodes[id]??={style:{},classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop};
const dom={getElementById:node,querySelector:node,querySelectorAll:()=>[],addEventListener:noop};
let now=Date.UTC(2026,0,1),seed=1;
class Clock extends Date{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}}
const rng=Object.create(Math);
rng.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const cfg={mixed:process.argv[2]==='mixed',reps:+(process.argv[3]||2),limit:+(process.argv[4]||120)};
assert.ok(['duel','mixed'].includes(process.argv[2]||'duel')&&Number.isSafeInteger(cfg.reps)&&cfg.reps>0&&Number.isSafeInteger(cfg.limit)&&cfg.limit>0,'Invalid arguments');
const src=[read('data/items.js'),read('data/balance.js'),require('./load-game.cjs').replace('arena13={mode:"",advance:()=>false}','arena13={mode:"",advance:()=>false,training:()=>false,end:()=>{}}'),'('+run.toString()+')();'].join('\n');
vm.compileFunction(src,['document','window','setTimeout','setInterval','matchMedia','Math','Date','noop','clock','resetSeed','confirm','alert','cfg','assert','emit'])(dom,{},noop,noop,()=>({matches:false,addEventListener:noop}),rng,Clock,noop,v=>now=v,v=>seed=v,()=>true,noop,cfg,assert,console.log);
function run(){
 save=renderHome=renderInv=renderEquip=renderShop=renderQuests=renderBattleScreen=addLog=chatSave=chatAdd=switchChatTab=showTotals=pushHistory=noop;
 fighterName=()=>'';chatLoad=()=>[];
 const templates=new Map(SHOP_TABLE.map(x=>[x.id,x]));
 getTemplate=id=>templates.get(id)||null;
 const baseSlots=['weapon','chest','head','greaves','legs','wrists','bracers','belt'];
 const day0=Date.UTC(2026,0,1);
 let fights=0,miss=0,repairSum=0,hunts=0,rest=0;
 function slots(style,level){return [...baseSlots,...(style==='Танк'||style==='Ловкач'?['shield']:[]),...(level>=4?['earring','amulet','ring1','ring2']:[])];}
 function countGear(level,style){return slots(style,level).filter(s=>getTemplate(player.equipment[s]?.id)?.minLvl===level).length}
 function spend(style){
   while(player.freePoints>0){
     const weights=BOT_PATHS[style][Math.min(4,player.level)],stats=STAT_KEYS.map(k=>player[k]-(k==='end'?(player.autoEnd||0):0));
     const k=STAT_KEYS[weights.map((w,i)=>w/stats[i]).reduce((j,v,i,a)=>v>a[j]?i:j,0)];
     spendPoint(k);
   }
 }
 function repair(all=false){
   for(const s of SLOTS){
     const inst=player.equipment[s],d=inst&&getTemplate(inst.id);
     if(!d)continue;
     if(all||inst.dur<=getMaxDurability(d)*.3){
       const m=player.money;repairItem(s);repairSum+=m-player.money;
     }
   }
 }
 function gear(style){
   if(player.level<1)return;
   for(const slot of slots(style,player.level)){
     const prior=getTemplate(player.equipment[slot]?.id);
     if(prior?.minLvl===player.level)continue;
     if(slot==='shield'&&getTemplate(player.equipment.weapon?.id)?.twoHand)continue;
     const pool=SHOP_TABLE.filter(d=>{
       if(d.minLvl>player.level||d.minLvl<=(prior?.minLvl||0)||!checkRequirements(d).ok)return false;
       if(slot==='shield'&&style==='Ловкач')return d.slot==='weapon'&&d.type==='knives'&&!d.twoHand&&!!player.equipment.weapon;
       if(slot==='weapon')return d.slot==='weapon'&&(!(style==='Танк'||style==='Ловкач')||!d.twoHand)&&(style!=='Ловкач'||d.type==='knives');
       return d.slot===(slot==='ring2'?'ring1':slot);
     }).sort((a,b)=>b.minLvl-a.minLvl||Number(b.line===style)-Number(a.line===style)||a.price-b.price);
     const d=pool.find(x=>(!prior||x.minLvl===player.level)&&player.money>=x.price+getTotalRepairCost()+2);
     if(!d)continue;
     const idx=player.inventory.length;buyItem(d.id);
     if(player.inventory.length===idx+1){
       equipItem(idx,slot==='shield'&&style==='Ловкач',slot);
       while(player.inventory.length)sellItem(player.inventory.length-1);
     }
   }
 }
 function battle(){
   const hunt=cfg.mixed&&fights%4===0;
   arena13.mode=hunt?'location':'duel';currentLocation=hunt?(player.level>=3?'caves':'forest'):'arena';isDuel=!hunt;
   enemy=hunt?makeEnemy():makePvPEnemy();if(!enemy){miss++;return false;}
   combatState={dodgeBoost:0};initSkillState();startBattleLog();
   while(player.hp>0&&enemy.hp>0){
     clock(Date.now()+8000);tickFatigue();
     const skill=moveDeck(player).find(id=>!waitForMove(player,id,battleRounds+1)&&(id!==17||player.hp<player.maxHp*.8));
     const hits=randomTwoZones(),blocks=randomTwoZones();
     if(maxBlockZones()===3){const rest=ZONES.filter(z=>!blocks.includes(z));blocks.push(rest[Math.floor(Math.random()*rest.length)]);}
     battleRounds++;resolveMoves({hits:hits.slice(0,maxAttackZones()),blocks:blocks.slice(0,maxBlockZones()),skill},botAction(enemy,player));
     assert.ok(battleRounds<500&&Number.isFinite(player.hp+enemy.hp));
   }
   if(player.hp>0)victory();else defeat();
   if(hunt){hunts++;while(player.inventory.length)sellItem(player.inventory.length-1);}
   fights++;return true;
 }
 function simulate(style,rep,minutes,work){
   resetSeed(93487+rep*1009+Object.keys(BOT_PATHS).indexOf(style)*1837+minutes*11+Number(work)*29);
   clock(day0);enemy=null;fights=miss=repairSum=hunts=rest=0;
   const base=botStats(0,0,style);
   player={...base,name:'Test',gender:'М',age:25,level:0,ap:0,exp:0,money:10,wins:0,losses:0,freePoints:0,totalEarned:0,inventory:[],equipment:{},hp:50+base.end*6,maxHp:50+base.end*6};
   ensureFields();
   let day=0,used=0,started=day0,active=0;
   const out={};
   function observe(){
     const l=player.level;if(l===0||l>6)return;
     const stage=out[l]??={day,at:used,entry:player.money,entryNet:player.money-getTotalRepairCost(),first:null,weapon:null,three:null,full:null,half:null,end:null};
     if(l===6)return;
     const n=countGear(l,style);
     if(n>=1&&stage.first===null)stage.first=used;
     if(getTemplate(player.equipment.weapon?.id)?.minLvl===l&&stage.weapon===null)stage.weapon=used;
     if(n>=3&&stage.three===null)stage.three=used;
     if(n>=slots(style,l).length&&stage.full===null)stage.full=used;
     if(player.exp>=XP_TABLE[l][0]+(XP_TABLE[l+1][0]-XP_TABLE[l][0])*.5&&stage.half===null)
       stage.half={cash:player.money,net:player.money-getTotalRepairCost(),n,at:used};
     stage.end={cash:player.money,n,at:used,old:slots(style,l).filter(s=>{const t=getTemplate(player.equipment[s]?.id);return t&&t.minLvl<l}).length,ancient:slots(style,l).filter(s=>{const t=getTemplate(player.equipment[s]?.id);return t&&t.minLvl<=l-2}).length,broken:slots(style,l).filter(s=>player.equipment[s]?.dur===0).length};
   }
   function claims(){
     for(const q of QUEST_TABLE){if(!player.questsClaimed.includes(q.id)&&getQuestProgress(q)>=q.target){claimQuest(q.id);spend(style);observe();}}
     for(const qid of player.dailyQuests){const q=DAILY_QUESTS_POOL.find(q=>q.id===qid);if(q&&!player.dailyClaimed.includes(qid)&&getDailyQuestProgress(q)>=q.target){claimDailyQuest(qid);spend(style);observe();}}
   }
   function actions(){spend(style);observe();repair();gear(style);claims();gear(style);observe();}
   for(day=1;day<=cfg.limit&&player.level<6;day++){
     started=day0+(day-1)*86400000+20*3600000;
     clock(started);enemy=null;tickHpRegen();tickFatigue();checkDailyReset();claimDailyReward();
     if(work&&player.workShift)collectWork();actions();
     while(Date.now()-started<minutes*60000&&player.level<6){
       if(player.hp<Math.ceil(player.maxHp*.8)||(player.pvpLastFight||0)+PVP_COOLDOWN_MS>Date.now()){
         clock(Date.now()+10000);tickHpRegen();tickFatigue();rest+=10000;continue;
       }
       clock(Date.now()+10000);tickFatigue();
       const before=Date.now();if(!battle()){clock(before+10000);if(miss>1000)throw Error('match fail');}
       used=active+Date.now()-started;
       actions();assert.ok(player.money>=0&&Number.isFinite(player.exp));
     }
     used=active+Date.now()-started;active=used;
     repair(true);observe();
     if(work&&!player.workShift)startWork('long');
   }
   return {mixed:cfg.mixed,style,rep,minutes,work,level:player.level,day:day-1,fights,hunts,miss,repairSum,rest,materials:player.materials,out};
 }
 for(const minutes of [30,60,120])for(const work of [false,true])for(const style of Object.keys(BOT_PATHS))for(let rep=0;rep<cfg.reps;rep++)
   emit(JSON.stringify(simulate(style,rep,minutes,work)));
}
