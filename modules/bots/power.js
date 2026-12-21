"use strict";
// Сравниваем полностью здоровых бойцов. На входе герой или кандидат с baseStats.
function powerComponents(f) {
  const base = f.baseStats || f;
  const equipMap = arena13.mode==="fists" ? {} : f.equipMap || f.equipment || {};
  const b = calcEquipBonusFromMap(equipMap);
  const unit = {level:f.level, baseStats:base, equipMap,
    str:base.str+b.str, agi:base.agi+b.agi, intu:base.intu+b.intu};
  const hands = weaponHands(unit);
  const types = hands.map(slot => weaponAt(unit,slot)?.type);
  const dual = hands.length === 2;
  const blocks = dual || weaponAt(unit)?.twoHand ? 1 : 2;
  let weapon = 0, stats = 0;
  for (const slot of hands) {
    const item = weaponAt(unit,slot);
    const mult = item ? getInstUpgMult(equipMap[slot]) : 1;
    const mean = item ? (Math.round(item.dmgMin*mult)+Math.round(item.dmgMax*mult))/2 : 4;
    const hit = n => scaledHit(n,unit,slot,dual);
    weapon += hit(mean+b.dmgBonus);
    stats += hit(mean+b.dmgBonus+weaponPower(unit,b,slot))-hit(mean+b.dmgBonus);
  }
  // Вероятности в процентных пунктах. Учитываем пределы боевой формулы.
  const crit = Math.min(55,unit.intu*.4+b.crit/10+(types.includes("swords")?4:0));
  const dodge = Math.max(0,Math.min(45,unit.agi*.3+b.dodge/10));
  const counter = Math.min(25,unit.agi*.3+Math.floor(b.counter/3)+(types.includes("knives")?5:0));
  const mods = crit*(Math.min(3,1.5+unit.intu*.02+b.critDmg)-1)
    + dodge*(1+counter/100) + Math.min(40,b.antiCrit/10)+Math.min(40,b.antiDodge/10)
    + (b.parry+(types.includes("swords")?4:0))/2 + b.armorPierce*.4 + Math.min(20,b.block)*crit/100;
  const armor = Object.values(b.zoneArmor).reduce((a,v)=>a+v,0)/5+b.dmgReduction;
  const hp = 50+6*(base.end+b.end)+b.hpFlat;
  const moves = Math.min(3,availableMoves(unit).length);
  const protection = (1+armor/70)*3/(5-blocks);
  return {stats,weapon,protection,hp,mods,moves,agi:unit.agi,intu:unit.intu};
}

// Кандидат для проверки. Подбор соперников пока не подключён.
function battlePower(f) {
  const {stats,weapon,protection,hp,mods,moves} = powerComponents(f);
  // Опорный удар 45, сглаживание +2 для слабых сборок.
  const attack = (stats+weapon+2)/47;
  const impact = protection*(hp/280)*(1+mods/100);
  return Math.round(1000 * attack**.45 * impact**.45 * (1+moves/3)**.10);
}
