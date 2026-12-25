"use strict";
function isUnarmedBattle(){return arena13.mode==="fists"||arena13.unarmed===true;}
function gearOf(f) {
  if(isUnarmedBattle())return {};
  return (f === player ? f.equipment : f.equipMap || f.bossEquipment) || {};
}
function handItem(eq, slot) {
  var inst = eq[slot];
  return inst && !(inst.dur <= 0) ? getTemplate(inst.id) : null;
}
function isWeapon(t) { return !!t && t.slot === "weapon"; }
function weaponHands(f) {
  var eq = gearOf(f), right = handItem(eq,"weapon"), left = handItem(eq,"shield");
  if (isWeapon(left) && !(right && right.twoHand)) return right ? ["weapon","shield"] : ["shield"];
  return ["weapon"];
}
function weaponAt(f, slot) {
  var t = handItem(gearOf(f),slot || weaponHands(f)[0]);
  return isWeapon(t) ? t : null;
}
function getEquippedWeapon() {
  var slot = weaponHands(player)[0];
  return weaponAt(player,slot) ? gearOf(player)[slot] : null;
}
function hasShield() {
  var t = handItem(gearOf(player),"shield");
  return !!t && t.slot === "shield";
}
function handLabel(slot, item) {
  return slot === "shield" && isWeapon(item) ? "⚔ Левая рука" : SLOT_NAMES[slot];
}
function scaledHit(dmg,f,slot,dual) {
  if(dual){
    const knives=weaponHands(f).every(hand=>weaponAt(f,hand)?.type==="knives");
    dmg=Math.max(1,Math.round(dmg*(knives?.8:slot==="weapon"?1:.5)));
  }
  return Math.max(1,Math.round(1.6*dmg));
}
function effIntuition(f, bonus, type) {
  return (f.intu + (f === player ? bonus.intu : 0)) * 0.4 + (type === "swords" ? 4 : 0) + bonus.crit / 10;
}
function weaponNote(t) {
  return ({knives:"Ловкость усиливает удар, +5 п.п. к контратаке после уворота",
    axes:"Игнорирует 20% брони", swords:"+4 п.п. к криту, +4 п.п. к парированию",
    clubs:t.twoHand?"Игнорирует 15% брони":"Игнорирует 30% брони"})[t.type] || "";
}
function getWeaponRange(att, slot) {
  if (att === player || slot === "shield") {
    var inst = slot ? gearOf(att)[slot] : getEquippedWeapon();
    if (inst && inst.dur <= 0) inst = null;
    if (!inst) return { min: 3, max: 5 };
    var t = getTemplate(inst.id);
    if (!t) return { min: 3, max: 5 };
    var mult = getInstUpgMult(inst);
    return { min: Math.round(t.dmgMin * mult), max: Math.round(t.dmgMax * mult) };
  }
  return { min: att.dmgMin || 3, max: att.dmgMax || 5 };
}
function maxBlockZones() {
  var inst = getEquippedWeapon();
  var t = inst ? getTemplate(inst.id) : null;
  if (weaponHands(player).length === 2) return 1;
  var base = (t && t.twoHand) ? 1 : 2;
  if (thirdBlock()) return 3;
  return base;
}
function weaponPower(att, bonus, slot) {
  var weapon = weaponAt(att,slot);
  var str = att.str + (att === player ? bonus.str : 0);
  var agi = att.agi + (att === player ? bonus.agi : 0);
  if (weapon && weapon.type === "knives") return Math.floor(str * 0.25 + agi * 0.30);
  return Math.floor(str * 0.5);
}
