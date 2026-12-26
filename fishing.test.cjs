const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
let now=Date.UTC(2026,0,1),blocked=false,expedition=false,gathering=false,dialogs=true,rng=.01,saves=0;
class Clock extends Date{static now(){return now}}
const math=Object.create(Math);math.random=()=>rng;
const game=vm.createContext({Date:Clock,Math:math,enemy:null,exchanges:{active:false},arena13:{waiting:false},expedition:{active:()=>expedition},gatheringActive:()=>gathering,saveSessionActive:()=>!blocked,document:{getElementById:()=>null},window:{},save:()=>{saves++;return !blocked},confirm:()=>dialogs,renderShop(){},tickHpRegen(){}});
vm.runInContext(fs.readFileSync(__dirname+'/modules/fishing.js','utf8'),game);
const call=(name,...args)=>game[name](...args),p=game.player={level:0,money:300,hp:20,maxHp:100,exp:123,dailyProgress:{}};
game.currentTab='shop';
assert.equal(call('buyFishSupply','rod'),false);
p.level=1;dialogs=false;assert.equal(call('buyFishSupply','rod'),false);dialogs=true;
assert.equal(call('buyFishSupply','rod'),true);assert.equal(p.money,250);assert.equal(call('buyFishSupply','rod'),false);
for(let i=0;i<8;i++)assert.equal(call('buyFishSupply','bait'),true);
assert.equal(p.money,226);assert.equal(p.fishing.bait,8);
const counts={};
for(let i=0;i<1000;i++){const id=call('fishRoll',(i+.5)/1000);counts[id]=(counts[id]||0)+1;}
assert.deepEqual(counts,{carp:400,perch:240,pike:136,salmon:24,null:200});
game.currentTab='fishing';game.arena13.waiting=true;assert.equal(call('startFishing'),false);game.arena13.waiting=false;
gathering=true;assert.equal(call('startFishing'),false);gathering=false;
p.workShift='long';p.workEndTime=now+1000;assert.equal(call('startFishing'),false);p.workShift=null;
expedition=true;assert.equal(call('startFishing'),false);expedition=false;
blocked=true;assert.equal(call('startFishing'),false);blocked=false;
rng=.99;assert.equal(call('startFishing'),true);assert.equal(p.fishing.bait,7);
assert.equal(call('startFishing'),false);assert.equal(call('finishFishing'),false);
now+=180000;assert.equal(call('finishFishing'),true);assert.equal(p.fishing.catches.length,0);
assert.equal(call('finishFishing'),false);
for(const [i,roll] of [.1,.45,.67,.79,.1].entries()){
 rng=roll;assert.equal(call('startFishing'),true);const cast=JSON.stringify(game.player.fishing.cast);
 game.player=JSON.parse(JSON.stringify(game.player));rng=.99;assert.equal(JSON.stringify(game.player.fishing.cast),cast);
 now+=180000;assert.equal(call('finishFishing'),true);assert.equal(call('finishFishing'),false);
 assert.equal(game.player.fishing.catches.length,i+1);
}
assert.equal(call('startFishing'),false);assert.equal(game.player.fishing.bait,2);
assert.deepEqual(JSON.parse(JSON.stringify(game.player.fishing.fish)),{carp:2,perch:1,pike:1,salmon:1});
const expiry=game.player.fishing.catches[0]+3600000;
now=expiry-1;assert.equal(call('startFishing'),false);now=expiry;assert.equal(call('startFishing'),true);
now+=180000;assert.equal(call('finishFishing'),true);
game.currentTab='tavern';const before=game.player.money;
for(const id of ['carp','perch','pike','salmon'])assert.equal(call('cookFish',id),true);
assert.equal(game.player.money,before-14);assert.equal(call('cookFish','salmon'),false);
game.currentTab='bag';assert.equal(call('cookFish','carp'),false);
game.enemy={};assert.equal(call('eatFish','carp'),false);game.enemy=null;
expedition=true;assert.equal(call('eatFish','carp'),false);expedition=false;
assert.equal(call('eatFish','carp'),true);assert.equal(game.player.hp,35);
assert.equal(call('eatFish','perch'),true);assert.equal(game.player.hp,60);
assert.equal(call('eatFish','pike'),true);assert.equal(game.player.hp,95);
assert.equal(call('eatFish','salmon'),false);now+=3600000;
assert.equal(call('eatFish','salmon'),true);assert.equal(game.player.hp,100);
assert.equal(game.player.exp,123);assert.equal(game.player.fishing.food.salmon,0);
console.log('All 1000 outcomes, exact prices, failure, elapsed time, reload, rolling limits, cooking, consumption and combat blocks OK');
