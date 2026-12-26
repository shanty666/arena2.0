const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
let writes=0,blocked=false,expedition=false,failWrite=false;
const g=vm.createContext({
 window:{},document:{getElementById:()=>null},save:()=>{writes++;return !blocked&&!failWrite},saveSessionActive:()=>!blocked,
 enemy:null,exchanges:{active:false},arena13:{waiting:false},expedition:{active:()=>expedition},
 livingCity:{points:p=>p.points||0},currentTab:"orders",currentLocation:"arena"
});
vm.runInContext(fs.readFileSync(__dirname+"/modules/hero-journal.js","utf8")+";globalThis.journal=heroJournal",g);
const j=g.journal,plain=v=>JSON.parse(JSON.stringify(v));
let p=g.player={level:0,money:300,exp:42,points:0,fishing:{fish:{carp:1},food:{perch:1}},housingResources:{fang_wolf:1,pine:1,stone:1},
 homeFurniture:{trophy_lynx:"trophy_lynx"},questProgress:{locationKills:{forest:3}},heroJournal:{fish:["bogus","carp","carp"],orders:{bad:"done"}}};
j.ensure();assert.deepEqual(plain(p.heroJournal.fish),["carp","perch"]);assert.deepEqual(plain(p.heroJournal.dishes),["perch"]);
assert.deepEqual(plain(p.heroJournal.beasts),["wolf","lynx"]);assert.deepEqual(plain(p.heroJournal.places),["forest"]);
assert.equal(j.completed(),0);
assert.equal(j.action("river","active"),false);assert.equal(j.action("neighbors","done"),false);
assert.equal(j.action("neighbors","active"),true);assert.equal(j.action("neighbors","active"),false);
assert.equal(j.action("neighbors","done"),false);
p.points=1;assert.equal(j.action("neighbors","done"),true);assert.equal(j.action("neighbors","done"),false);
p.level=3;assert.equal(j.action("river","active"),true);assert.equal(j.action("river","done"),true);
assert.equal(j.action("supper","active"),true);assert.equal(j.action("supper","done"),true);
assert.equal(j.action("bench","active"),true);assert.equal(j.action("bench","done"),true);
assert.equal(j.completed(),4);assert.equal(j.orderSummary(),0);
assert.equal(p.money,300);assert.equal(p.exp,42);assert.equal(p.housingResources.pine,1);assert.equal(p.fishing.fish.carp,1);
p.fishing.fish.carp=0;p.fishing.food.perch=0;p.housingResources.fang_wolf=0;
g.player=JSON.parse(JSON.stringify(p));p=g.player;j.ensure();
assert.equal(j.completed(),4);assert.deepEqual(plain(p.heroJournal.fish),["carp","perch"]);
assert.deepEqual(plain(p.heroJournal.beasts),["wolf","lynx"]);
assert.equal(j.find("fish","pike"),true);assert.equal(j.find("fish","salmon"),true);assert.equal(j.find("fish","salmon"),false);
assert.ok(j.titles().includes("Знаток реки"));
for(const id of ["boar","bear","dog"])assert.equal(j.find("beasts",id),true);
assert.ok(j.titles().includes("Лесной следопыт"));
g.currentTab="journal";const before=writes;
assert.equal(j.visitTab("hall"),true);assert.equal(j.visitTab("hall"),false);assert.equal(writes,before+1);
assert.equal(j.visitDistrict("craft"),true);assert.equal(j.visitDistrict("tavern"),true);
assert.equal(j.visitTab("graveyard"),false);
failWrite=true;assert.equal(j.visitTab("shop"),false);assert.ok(!p.heroJournal.places.includes("shop"));failWrite=false;assert.equal(j.visitTab("shop"),true);
j.win({location:"caves"},true);assert.ok(!p.heroJournal.places.includes("caves"));
j.win({location:"caves"},false);assert.ok(p.heroJournal.places.includes("caves"));
g.currentTab="orders";g.player={level:3,points:1,money:50,exp:20};
blocked=true;assert.equal(j.action("neighbors","active"),false);blocked=false;
g.enemy={};assert.equal(j.action("neighbors","active"),false);g.enemy=null;
expedition=true;assert.equal(j.action("neighbors","active"),false);expedition=false;
g.arena13.waiting=true;assert.equal(j.action("neighbors","active"),false);g.arena13.waiting=false;
failWrite=true;assert.equal(j.action("neighbors","active"),false);assert.equal(g.player.heroJournal.orders.neighbors,undefined);failWrite=false;
assert.equal(j.action("neighbors","active"),true);
failWrite=true;assert.equal(j.action("neighbors","done"),false);assert.equal(g.player.heroJournal.orders.neighbors,"active");failWrite=false;
assert.equal(j.action("neighbors","done"),true);assert.equal(g.player.money,50);assert.equal(g.player.exp,20);
console.log("Journal: legacy evidence migration, unique discoveries, persistent records, earned titles, four one-time orders, level/session/battle gates, no inventory/XP/silver changes OK");
// A plaque is cosmetic, requires ownership and a complete collection, and is reversible.
g.currentTab='residence';g.ownsHouse=()=>true;g.renderResidence=()=>{};g.player={level:3,money:50,exp:20,hp:10,maxHp:99};
assert.equal(j.placePlaque('river'),false);for(const id of ['carp','perch','pike','salmon'])j.find('fish',id);
assert.equal(j.plaques().length,1);failWrite=true;assert.equal(j.placePlaque('river'),false);assert.equal(j.plaque(),undefined);failWrite=false;
assert.equal(j.placePlaque('river'),true);assert.equal(j.plaque().id,'river');assert.match(j.plaqueHTML(),/Знаток реки/);
g.player=JSON.parse(JSON.stringify(g.player));assert.equal(j.plaque().id,'river');assert.equal(j.placePlaque(''),true);assert.equal(j.plaque(),undefined);assert.equal(g.player.money,50);assert.equal(g.player.exp,20);assert.equal(g.player.hp,10);
g.ownsHouse=()=>false;assert.equal(j.placePlaque('river'),false);console.log('Памятный знак: доступ, сохранение, отмена, отказ записи, без бонусов OK');
// Real writer errors block the session and Retry serializes the current RAM.
// A pending action must not silently disappear before the successful second write.
g.currentTab='orders';g.player={level:3,points:1};g.saveBlocked=false;g.save=()=>{g.saveBlocked=true;return false};
assert.equal(j.action('neighbors','active'),false);assert.equal(g.player.heroJournal.orders.neighbors,'active');
g.saveBlocked=false;assert.equal(j.action('neighbors','done'),false);assert.equal(g.player.heroJournal.orders.neighbors,'done');
g.currentTab='city';g.saveBlocked=false;assert.equal(j.visitDistrict('plaza'),true);assert.ok(g.player.heroJournal.places.includes('plaza'));
g.currentTab='residence';g.ownsHouse=()=>true;for(const id of ['carp','perch','pike','salmon'])j.find('fish',id);g.saveBlocked=false;
assert.equal(j.placePlaque('river'),false);assert.equal(j.plaque().id,'river');console.log('Pending writer retry retains action, place and plaque until retry/reload');
