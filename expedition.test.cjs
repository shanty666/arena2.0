const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('modules/expedition.js','utf8');
const maps=[...source.matchAll(/map:\[(.*?)\]/g)].map(m=>JSON.parse('['+m[1]+']'));
let now=1000000000,saves=0,allowed=true,gathering=false,confirm=true;
const c=vm.createContext({player:{level:2,money:300,exp:100,inventory:[],potions:{},materials:{t1:10},housingResources:{ore:15},hp:100,maxHp:100},enemy:null,currentLocation:"forest",currentTab:"fight",
 Date:{now:()=>now},Math:Object.create(Math),arena13:{waiting:false},saveSessionActive:()=>allowed,gatheringActive:()=>gathering,confirm:()=>confirm,
 switchLocation:id=>c.currentLocation=id, renderLocationTabs(){},renderBattleScreen(){},renderHome(){},renderForge(){},save(){saves++},
 getMaxDurability:t=>t.dur,housingAmount:(k,p=c.player)=>p.housingResources[k]||0,addHousingResource:(key,n)=>c.player.housingResources[key]=(c.player.housingResources[key]||0)+n,
 guardCombatChange:()=>allowed&&!c.enemy,esc:String});
c.Math.random=()=>.75;
vm.runInContext(fs.readFileSync('data/items.js','utf8')+fs.readFileSync('modules/dungeon-weapons.js','utf8')+';globalThis.recipes=dungeonWeaponRecipes;globalThis.getTemplate=id=>SHOP_TABLE.find(r=>r.id===id)||dungeonWeapon(id);globalThis.makeItemInstance=id=>({id,dur:getTemplate(id).dur,upg:0,craft:0});'+source+';globalThis.e=expedition',c);
const e=c.e, r=()=>c.player.mineExpedition, snapshot=()=>JSON.parse(JSON.stringify(c.player));
assert.equal(c.recipes.length,30);
assert.equal(new Set(c.recipes.map(r=>r.id)).size,30);
const swordII=c.recipes.find(w=>w.id==="mine_weapon_1_2");
assert.equal(swordII.sourceId,"bb_2_5_s");assert.equal(swordII.type,"swords");
assert.equal(swordII.name,"Клинок обвала II");
assert.deepEqual([swordII.dmgMin,swordII.dmgMax],[6,10]);
assert.equal(c.recipes.filter(r=>r.profile==="Берсерк"&&r.type==="axes").length,4);
let ratios=[];
for(const w of c.recipes){
 const b=c.getTemplate(w.sourceId);
 assert.equal(b.line,w.profile);assert.equal(b.minLvl,w.level);assert.equal(w.twoHand,false);
 assert.deepEqual(w.req,b.req);assert.deepEqual(w.bonus,b.bonus);
 assert.ok(w.dmgMin>=b.dmgMin&&w.dmgMax>=b.dmgMax);
 const ratio=(w.dmgMin+w.dmgMax)/(b.dmgMin+b.dmgMax);ratios.push(ratio);
 assert.ok(Math.abs((w.dmgMin+w.dmgMax)-(b.dmgMin+b.dmgMax)*1.15)<=.500001);
 assert.ok(Math.floor(w.price/2)<b.price+w.fee);assert.ok(!c.SHOP_TABLE.some(t=>t.id===w.id));
}
assert.equal(e.open(),false);
c.player.level=3;assert.equal(e.open(),true);
const chosen=c.recipes.find(t=>t.level===3);
gathering=true;assert.equal(e.start(chosen.id),false);gathering=false;
c.player.workShift="short";c.player.workEndTime=now+1000;assert.equal(e.start(chosen.id),false);delete c.player.workShift;
allowed=false;assert.equal(e.start(chosen.id),false);allowed=true;
c.document={getElementById:()=>({classList:{contains:()=>false}})};
assert.equal(e.start(chosen.id),false,"pending PvP search blocks entry");
delete c.document;
assert.equal(e.start(c.recipes.find(t=>t.level===5).id),false);
assert.equal(e.start(chosen.id),true);assert.equal(e.start(chosen.id),false);
function board(){return r().layout?.maps[r().floor]||maps[r().floor].map(s=>r().mirrors[r().floor]?[...s].reverse().join(""):s)}
function route(target,forbid=""){
 const b=board(),q=[[[r().x,r().y],[]]],seen=new Set();
 while(q.length){const [[x,y],moves]=q.shift(),k=x+":"+y;
  if(seen.has(k)||!b[y]?.[x]||b[y][x]==="#"||(forbid.includes(b[y][x])&&!r().cleared.includes(k)))continue;seen.add(k);
  if(typeof target==="function"?target(x,y,b[y][x]):b[y][x]===target)return moves;
  for(const [a,d] of [[1,0],[-1,0],[0,1],[0,-1]])q.push([[x+a,y+d],[...moves,[a,d]]]);
 }return null;
}
function go(kind,forbid=""){const path=route(kind,forbid);assert.ok(path,kind);for(const s of path)assert.equal(e.move(...s),true)}
function resolve(won=true){
 const a=r(),name=a.layout?.mobs[a.floor+":"+a.x+":"+a.y]?.[0]||["Пещерный паук","Слепой краб","Пещерный тролль"][a.floor],t=a.startedAt+":"+a.floor+":"+a.x+":"+a.y+":"+a.attempt;
 assert.equal(e.canFight(t,name),true);assert.equal(e.canFight(t,"Неверный"),false);
 const enemy={name,location:"caves",hp:100,maxHp:100,dmgMin:10,dmgMax:15};
 assert.equal(e.mark(t,enemy),true);assert.equal(e.mark(t,enemy),false);assert.equal(e.retreat(),false);
 c.player=snapshot();
 assert.equal(e.result({...enemy,expeditionEncounter:"wrong"},won),false);
 const writes=saves;assert.equal(e.result(enemy,won),true);assert.equal(saves,writes);assert.equal(e.result(enemy,won),false);
 return enemy;
}
assert.equal(e.move(2,0),false);assert.equal(e.down(),false);
assert.ok(!route("X","F"),"first fight gates stairs");
go("T","FO");const before=JSON.stringify(r().loot);
const prev=r().visited.length;
// Move to previous tile and return; do not reroll known content.
const [x,y]=r().visited.at(-2).split(":").map(Number),tx=r().x,ty=r().y;
assert.equal(e.move(x-tx,y-ty),true);assert.equal(e.move(tx-x,ty-y),true);
assert.equal(JSON.stringify(r().loot),before);assert.equal(r().visited.length,prev);
go("F","O");assert.equal(e.down(),false);assert.equal(e.move(0,1),false);
assert.equal(resolve().hp,42);
assert.ok(r().loot.p_small===1);c.player.hp=50;assert.equal(e.drink("p_small"),true);assert.equal(c.player.hp,80);assert.equal(e.drink("p_small"),false);
c.player.potions.p_small=1;assert.equal(e.drink("p_small",true),true);assert.equal(c.player.hp,100);assert.equal(c.player.potions.p_small,0);assert.equal(e.drink("p_small",true),false);
go("X","O");assert.equal(e.down(),true);assert.ok(!route("X","F"),"second fight gates stairs");
go("F","O");assert.equal(resolve().hp,55);go("X","O");assert.equal(e.down(),true);
go("O","B");const guardPos=[r().x,r().y],guardLoot=JSON.stringify(r().loot);
assert.equal(e.move(0,1),false);assert.equal(e.retreat(),true);assert.equal(e.retreat(),false);
assert.equal(JSON.stringify(r().loot),guardLoot);assert.ok(r().visited.includes(guardPos.join(":")));
// Re-enter the exact guarded cache after reload. Name and reward remain pre-rolled.
const beforeLayout=JSON.stringify(r().layout),expected=r().layout.finds["2:"+guardPos.join(":")];
c.player=snapshot();assert.equal(JSON.stringify(r().layout),beforeLayout);
go((x,y)=>x===guardPos[0]&&y===guardPos[1],"B");assert.equal(JSON.stringify(r().loot),guardLoot);
const prevFind=r().loot[expected]||0,stone=resolve();
assert.equal(stone.hp,45);assert.equal(stone.name,"Каменный страж");assert.equal(r().loot[expected],prevFind+1);
const [px,py]=r().previous;assert.equal(e.move(px-r().x,py-r().y),true);assert.equal(e.move(guardPos[0]-px,guardPos[1]-py),true);assert.equal(r().loot[expected],prevFind+1);
go("B","O");const boss=resolve();assert.equal(boss.name,"Древний страж штольни");assert.equal(boss.hp,110);assert.ok(boss.dungeonBoss);
assert.equal(r().recipe,chosen.id);assert.equal(c.player.dungeonRecipes,undefined);
confirm=false;assert.equal(e.extract(),false);confirm=true;
allowed=false;assert.equal(e.extract(),false);allowed=true;
const prevMoney=c.player.money,prevExp=c.player.exp,potions=r().loot.p_mid;
assert.equal(e.extract(),true);assert.equal(e.extract(),false);assert.equal(r().status,"extracted");
assert.equal(c.player.money,prevMoney);assert.equal(c.player.exp,prevExp);assert.equal(c.player.potions.p_mid,potions);
assert.ok(c.player.dungeonRecipes.includes(chosen.id));assert.equal(e.firstDone(),true);
assert.equal(e.start(chosen.id),false);
c.currentTab="forge";const base=c.getTemplate(chosen.sourceId);
assert.equal(c.craftDungeonWeapon(chosen.id),false);
c.player.inventory=[{id:base.id,dur:base.dur,upg:1}];
assert.equal(c.craftDungeonWeapon(chosen.id),false);
c.player.inventory=[{id:base.id,dur:0}];assert.equal(c.craftDungeonWeapon(chosen.id),false);
c.player.inventory=[{id:base.id,dur:base.dur}];
const ore=c.player.housingResources.ore,t1=c.player.materials.t1,money=c.player.money;
confirm=false;assert.equal(c.craftDungeonWeapon(chosen.id),false);confirm=true;
assert.equal(c.craftDungeonWeapon(chosen.id),true);assert.equal(c.craftDungeonWeapon(chosen.id),false);
assert.equal(c.player.inventory[0].id,chosen.id);assert.equal(c.player.money,money-chosen.fee);assert.equal(c.player.housingResources.ore,ore-chosen.ore);assert.equal(c.player.materials.t1,t1-chosen.material);
now+=86400000;c.currentTab="fight";
assert.equal(e.open(),true);
assert.equal(e.start(chosen.id),false,"learned once");
const next=c.recipes.find(t=>t.level===3&&t.id!==chosen.id);
assert.equal(e.start(next.id),true);go("T","FO");go("F","O");const prior=snapshot();resolve(false);
assert.equal(r().status,"lost");assert.deepEqual(JSON.parse(JSON.stringify(r().loot)),{});assert.equal(r().recipe,null);
assert.deepEqual(c.player.inventory,prior.inventory);assert.equal(e.extract(),false);assert.equal(e.start(next.id),false);
// A lucky large potion is fixed in the layout, can be drunk or extracted exactly once.
now+=86400000;c.Math.random=()=>0;
assert.equal(e.open(),true);assert.equal(e.start(next.id),true);
assert.equal(Object.values(r().layout.finds).filter(v=>v==="p_big").length,1);
go("F","O");resolve();go("X","O");assert.equal(e.down(),true);
go("F","O");resolve();go("X","O");assert.equal(e.down(),true);
const pos=Object.keys(r().layout.finds).find(k=>r().layout.finds[k]==="p_big").split(":").map(Number);
go((x,y)=>x===pos[1]&&y===pos[2],"B");assert.equal(r().loot.p_big,1);
c.player=snapshot();assert.equal(r().loot.p_big,1);c.player.hp=1;assert.equal(e.drink("p_big"),true);assert.equal(c.player.hp,c.player.maxHp);assert.equal(r().loot.p_big,0);
assert.equal(e.extract(),true);
// Legacy v2 preview save, without a seeded layout, still uses its fixed map and old encounters.
now+=86400000;c.Math.random=()=>.75;assert.equal(e.open(),true);assert.equal(e.start(next.id),true);
delete r().layout;go("T","F");const legacy=r().loot.t1||0;assert.ok(legacy>0);go("F");assert.equal(resolve().name,"Пещерный паук");assert.equal(e.extract(),true);
console.log("PASS 30 profile weapons; actual base average gain",Math.min(...ratios),Math.max(...ratios),"; three floor gates, persistent marker, potion, no reroll, live exit, lost run, one-time recipe, real craft, silver sink, 24h.");

// A one-time prize may not be accidentally discarded through standard inventory sale.
const sale=fs.readFileSync('modules/inventory.js','utf8').match(/function sellItem\(idx\) \{[\s\S]*?\n\}/)[0];
let alerts=0,saleSaves=0;
const trade=vm.createContext({player:{money:10,inventory:[{id:"mine"},{id:"normal"}]},getTemplate:id=>id==="mine"?{price:100,dungeonRecipe:true}:{price:20},alert(){alerts++},save(){saleSaves++},renderInv(){},renderHome(){},renderShop(){}});
vm.runInContext(sale,trade);
assert.equal(trade.sellItem(0),false);
assert.equal(trade.player.money,10);assert.equal(trade.player.inventory.length,2);assert.equal(alerts,1);assert.equal(saleSaves,0);
trade.sellItem(1);assert.equal(trade.player.money,20);assert.equal(trade.player.inventory.length,1);assert.equal(trade.player.inventory[0].id,"mine");assert.equal(saleSaves,1);
console.log("PASS bound rare item: sale blocked, ordinary item sale unchanged");


// A stale PvP completion callback must not remove a real dungeon enemy or launch a separate duel.
const matchCode=fs.readFileSync('modules/combat/match.js','utf8');
const startPvp=matchCode.slice(matchCode.indexOf('function startPvPFight()'),matchCode.indexOf('function cancelPvpSearch(e)'));
const stale=vm.createContext({expedition:{active:()=>true},enemy:{name:"temporary PvP search result"},battleRecording:false,document:{getElementById:()=>({classList:{add(){}}})}});
vm.runInContext(startPvp,stale);
assert.equal(stale.startPvPFight(),false);assert.equal(stale.enemy,null);
stale.enemy={name:"guardian",expeditionEncounter:"valid"};stale.battleRecording=true;
assert.equal(stale.startPvPFight(),false);assert.equal(stale.enemy.expeditionEncounter,"valid");
console.log("PASS stale PvP callback blocked, real expedition enemy retained");
