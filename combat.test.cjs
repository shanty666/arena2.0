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
Object.assign(game, {addLog:noop, renderBattleScreen:noop, wearSlot:noop, recalcMaxHp:noop,
  getFatigueLevel:()=>({dmgMult:1,dodgeMult:1}), combatState:{}, skillState:null});
const ids = game.SHOP_TABLE.map(x=>x.id);
assert.equal(new Set(ids).size, ids.length);
assert.equal(game.getTemplate('p_ri_strannogo_voitelya').price,48);
assert.equal(game.getTemplate('p_ri_strannogo_voitelya').basePrice,22);
const pairs = new Set();
for(let i=0;i<5;i++) for(let j=0;j<4;j++){
  const rolls = [(i+.5)/5,(j+.5)/4];
  game.Math.random = ()=>rolls.shift();
  const zones = game.randomTwoZones();
  assert.notEqual(...zones);
  pairs.add(zones.join('/'));
}
assert.equal(pairs.size,20);
function fighter(equipment={}) {
  return {str:0,agi:0,intu:0,end:0,hp:100,equipment,dailyProgress:{},
    equipBonus:game.calcEquipBonusFromMap(equipment)};
}
game.Math.random = ()=>.99;
for (const playerAttacks of [true,false]) {
  for(const [i,zone] of game.ZONES.entries()){
    const attacker = fighter(), defender = fighter({chest:{id:'p_ch_bezumca',dur:1}});
    game.player = playerAttacks ? attacker : defender;
    game.enemy = playerAttacks ? defender : attacker;
    game.strike(attacker,defender,zone,[],20);
    assert.equal(100-defender.hp,[20,18,18,20,20][i],zone);
  }
}
assert.equal(fighter({chest:{id:'p_ch_bezumca',dur:0}}).equipBonus.dmgReduction,0);
for (const item of game.SHOP_TABLE) {
  const b = game.calcEquipBonusFromMap({[item.slot]:{id:item.id,dur:1}});
  for(const [key,value] of Object.entries(item.bonus||{}))
    assert.equal(b[key],value,item.id+' '+key);
  for(const [key,value] of Object.entries(item.ranges||{})){
    assert.ok(Object.values(game.ARMOR_KEY).includes(key));
    const random=game.Math.random;
    game.Math.random=()=>0;
    assert.equal(b.rollArmor(key),value[0],item.id);
    game.Math.random=()=>0.999999;
    assert.equal(b.rollArmor(key),value[1],item.id);
    game.Math.random=random;
    assert.equal(b.zoneArmor[key],(value[0]+value[1])/2,item.id);
  }
}
let result = '';
game.victory = ()=>{result+='W';game.enemy=null};
game.defeat = ()=>{result+='L';game.enemy=null};
game.Math.random = ()=>0;
for(const mode of ['attack','reply','timeout']){
  game.player=fighter(); game.enemy=fighter();
  const defender=mode==='attack'?game.enemy:game.player;
  defender.agi=100;
  game.player.hp=game.enemy.hp=1; game.initSkillState();
  game.turnDeadline=Date.now()+10000;
  game.attackZones=mode==='attack'?['грудь']:[];
  game.blockZones=[];
  if(mode==='timeout') game.timeoutSkip();
  else element('fightBtn').onclick();
}
assert.equal(result,'LWW');
// Просроченный клик вызывает именно штатный пропуск, а не новый ход.
const skip=game.timeoutSkip;let skips=0;game.timeoutSkip=()=>{skips++;};
game.player=fighter();game.enemy=fighter();game.turnDeadline=Date.now()-1;
element('fightBtn').onclick();assert.equal(skips,1);game.timeoutSkip=skip;

console.log('OK', ids.length, 'items, 20 block pairs, armor both ways, counter kills');
for(const reverse of [false,true]) {
  const a=fighter(), d=fighter();
  game.player=reverse?d:a;
  game.enemy=reverse?a:d;
  game.Math.random=()=>.99;
  game.strike(a,d,'голова',['голова'],20);
  assert.equal(d.hp,100);
  a.intu=25;
  game.Math.random=()=>.05;
  game.strike(a,d,'голова',['голова'],20);
  assert.equal(d.hp,88);
}
game.Math.random=()=>.5;
for(const t of game.SHOP_TABLE.filter(t=>t.slot==='weapon')){
  const equipment={weapon:{id:t.id,dur:1}};
  if(!t.twoHand) equipment.shield={id:'p_s_legkiy_krugly',dur:1};
  game.player=fighter(equipment);
  game.enemy={equipMap:equipment};
  assert.equal(new Set(game.enemyBlocks()).size,game.maxBlockZones());
}
Object.assign(game,{renderHome:noop,renderInv:noop,renderEquip:noop,save:noop,alert:noop});
game.enemy=null;
const knife='w_kinjal_demona', sword='w_mech_prohodimca';
const hero=game.player=Object.assign(fighter(),{str:40,agi:40,intu:40,end:70,level:5,
  inventory:[knife,sword,'w_bulava_predka','p_s_legkiy_krugly'].map(game.makeItemInstance)});
game.equipItem(0);
game.equipItem(0,true);
assert.equal(game.maxAttackZones(),2);
assert.equal(game.maxBlockZones(),1);
assert.equal(game.hasShield(),false);
game.equipItem(0);
assert.equal(hero.equipment.weapon.id,knife);
assert.equal(hero.inventory.length,2);
hero.equipment.shield.upg=3;
assert.equal(game.getWeaponRange(hero,'shield').max,12);
hero.equipment.weapon.dur=0;
assert.equal(game.maxAttackZones(),1);
assert.equal(game.getEquippedWeapon().id,sword);
assert.equal(game.maxBlockZones(),2);
hero.equipment.weapon.dur=1;
game.unequip('weapon');
assert.equal(hero.equipment.weapon.id,sword);
game.equipItem(1);
assert.equal(game.maxBlockZones(),2);
game.equipItem(1,true);
assert.equal(game.maxBlockZones(),1);
assert.ok(hero.inventory.some(i=>i.id==='p_s_legkiy_krugly'));
game.enemy=fighter();
hero.freePoints=12;const beforeLock=JSON.stringify(hero);
game.spendPoint('str');game.stripGear();game.equipItem(0);game.unequip('weapon');
game.repairAll();game.repairItem('weapon');game.tryUpgrade('weapon',false);game.craftUpgrade('head');game.healAtDoctor();game.confirmReset();
assert.equal(JSON.stringify(hero),beforeLock);
game.enemy.agi=100;
game.Math.random=()=>0;
hero.hp=1;
game.attackWithHands(hero,game.enemy,['голова','ноги'],[]);
assert.ok(hero.hp<=0);
assert.equal(game.enemy.hp,100);
game.Math.random=()=>.99;
hero.hp=100;
game.enemy.agi=0;
game.enemy.hp=1;
game.attackWithHands(hero,game.enemy,['голова','ноги'],[]);
assert.equal(game.enemy.hp,1-game.scaledHit(12+game.weaponPower(hero,game.getEquipBonus(),'weapon')+game.getEquipBonus().dmgBonus,hero,"weapon",true));
console.log('OK dual wield, shield swap, upgrade, broken hand, lethal first hit and counter');

// Weapon balance experiment: same statline, no armor, no skill or critical.
function cleanPair(id,stats){
  const inst=game.makeItemInstance(id);
  const p=game.player={...stats,equipment:{weapon:{...inst},shield:{...inst}}};
  const b=game.getEquipBonus();
  return game.weaponHands(p).reduce((sum,slot)=>{
    const range=game.getWeaponRange(p,slot);
    let total=0;
    for(let n=range.min;n<=range.max;n++)total+=game.scaledHit(n+game.weaponPower(p,b,slot)+b.dmgBonus,p,slot,true);
    return sum+total/(range.max-range.min+1);
  },0);
}
const oldDodgePair=cleanPair('w_kinjal_geroya',{str:9,agi:22,intu:22,end:46});
const newDodgePair=cleanPair('w_zhalo_strannika',{str:9,agi:22,intu:22,end:46});
assert.ok(newDodgePair>oldDodgePair*1.10,'higher-level dodger pair must improve');
const axe=game.getTemplate('w_sekira_voenachalnika');
const unupgraded=game.calcEquipBonusFromMap({weapon:{id:axe.id,dur:1,upg:0}});
const upgraded=game.calcEquipBonusFromMap({weapon:{id:axe.id,dur:1,upg:3}});
assert.equal(upgraded.dodge,unupgraded.dodge);
assert.equal(upgraded.antiCrit,unupgraded.antiCrit);
assert.ok(upgraded.dmgBonus>unupgraded.dmgBonus);
for(const [prefix,list] of [['Ветер',[1,2,3,4,5].map(l=>'bb_'+l+'_2_k')],['Сумерки',[1,2,3,4,5].map(l=>'bb_'+l+'_4_k')]]){
  const avg=list.map(id=>{const t=game.getTemplate(id);return (t.dmgMin+t.dmgMax)/2;});
  assert.ok(avg.every((n,i)=>i===0||n>avg[i-1]),prefix);
}
assert.match(game.bonusText({parry:4,armorPierce:15,antiCrit:-15,crit:55}),/\+4% парирование/);
assert.match(game.bonusText({parry:4,armorPierce:15,antiCrit:-15,crit:55}),/\+15% пробитие блока/);
assert.match(game.bonusText({antiCrit:-15,crit:55}),/-1.5% анти-крит/);
console.log('Weapon progression: pair upgrade, preserved penalties, dagger lines, real modifier labels OK');

// Strengthening changes actual rolls as well as comparison values; no per-piece rounding.
{
 const levels=[1,1.1,1.2,1.3], oldRandom=game.Math.random;
 for(const item of game.SHOP_TABLE.filter(t=>!game.isWeapon(t)&&t.ranges)){
  for(let craft=0;craft<=3;craft++){
   const b=game.calcEquipBonusFromMap({[item.slot]:{id:item.id,dur:1,craft}}),m=levels[craft];
   for(const [zone,[lo,hi]] of Object.entries(item.ranges)){
    game.Math.random=()=>0;assert.ok(Math.abs(b.rollArmor(zone)-lo*m)<1e-8,item.id+' min '+craft);
    game.Math.random=()=>.999999;assert.ok(Math.abs(b.rollArmor(zone)-hi*m)<1e-8,item.id+' max '+craft);
    assert.ok(Math.abs(b.zoneArmor[zone]-(lo+hi)*m/2)<1e-8,item.id+' average '+craft);
   }
  }
 }
 game.Math.random=oldRandom;
 assert.deepEqual(Array.from(game.CRAFT_RECIPES,x=>x.armorMult),[.1,.2,.3]);
 console.log('Armor strengthening: exact rolls and expected armor +10/20/30% across all armor items OK');
}

assert.equal(game.craftStepChanges({id:'g1_head_3',dur:0,craft:0},'head'),true);
assert.equal(game.craftStepChanges({id:'p_gl_kozh_strelka',dur:1,craft:0},'wrists'),false);
