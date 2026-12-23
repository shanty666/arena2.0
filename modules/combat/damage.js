"use strict";
function randomZone() { return ZONES[Math.floor(Math.random() * ZONES.length)]; }
function randomTwoZones() {
  var pool = ZONES.slice();
  var first = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
  return [first, pool[Math.floor(Math.random() * pool.length)]];
}

var ARMOR_KEY = { "голова": "head", "грудь": "chest", "живот": "belly", "пояс": "belt", "ноги": "legs" };

// У ботов основные характеристики уже включены в расчёт при создании.
function combatBonus(fighter) {
  return fighter === player ? getEquipBonus() : (fighter.equipBonus || calcEquipBonusFromMap(null));
}

function finishIfDead() {
  if (!enemy) return true;
  if (player.hp <= 0) { defeat(); return true; }
  if (enemy.hp <= 0) { victory(); return true; }
  return false;
}

function enemyBlocks(f=enemy) {
  var eq = f.equipMap || f.bossEquipment || {};
  var weapon = eq.weapon && getTemplate(eq.weapon.id);
  var pair = randomTwoZones();
  if (weaponHands(f).length === 2 || (weapon && weapon.twoHand)) return pair.slice(0, 1);
  return pair;
}
function playerAttack() {
  if (!enemy || enemy.hp <= 0 || player.hp <= 0) return;
  if (attackZones.length === 0) return;
  attackWithHands(player, enemy, attackZones, enemyBlocks());
}
function enemyAttack(blocks) {
  attackWithHands(enemy, player, weaponHands(enemy).length === 2 ? randomTwoZones() : [randomZone()], blocks);
}
function attackWithHands(att, def, zones, blocks) {
  var hands = weaponHands(att);
  for (var i = 0; i < hands.length && att.hp > 0 && def.hp > 0; i++) {
    if (!zones[i]) break;
    strike(att, def, zones[i], blocks, null, hands[i], hands.length === 2);
  }
}
function critThroughBlock(bonus) {
  return Math.max(0.1, 0.30 - bonus.block / 100);
}
function hurt(f,n,kind,visual){
 if(exchanges.defer(f,n,kind,visual))return;
 const pressure=Math.min(5,Math.max(0,Math.ceil(((f===player?battleRounds:moveState(f).round)-20)/5)));
 n=Math.round(n*(moveState(f).fx===0?.6:1)*(1+pressure*.1));
 if(!exchanges.background){
  const dealt=Math.max(0,Math.min(f.hp,n));
  if(combatState.damage)combatState.damage[f===player?1:0]+=dealt;
  if(f!==player&&dealt>0&&combatState.xp)recordBattleDamage(f,dealt);
 }
 f.hp-=n;
 if(!exchanges.background && window.pulse)window.pulse(f,kind,n,visual)
}
function strike(att, def, zone, blocks, forcedDmg, slot, dual) {
  slot = slot || weaponHands(att)[0];
  var weapon = weaponAt(att,slot);
  var type = weapon && weapon.type;
  var defensiveTypes = weaponHands(def).map(function(hand) {
    var t = weaponAt(def,hand);
    return t && t.type;
  });
  var isP = (att === player);
  var eb = combatBonus(att);
  var db = combatBonus(def);

  var effAttIntu = att.intu + (isP ? eb.intu : 0);
  var effDefAgi = def.agi + (def===player ? db.agi : 0);
  var defDodgeBase = Math.min(45, effDefAgi * 0.3 + db.dodge / 10);
  var attAntiDodge = Math.min(40, eb.antiDodge / 10);
  var effDodge = Math.max(0, defDodgeBase - attAntiDodge);
  if (def===player) effDodge = Math.floor(effDodge * getFatigueLevel().dodgeMult);
  const offense=moveState(att), defense=moveState(def);
  effDodge=(effDodge+(defense.fx===6?15:0))*(offense.fx===16?.5:1);
  if (Math.random() * 100 < effDodge) {
    if(!exchanges.background && window.pulse)window.pulse(def,"Уворот",0,{type,dual,slot});
    addLog(fighterName(att) + " бьёт в «" + zone + "», но " + fighterName(def) + " <span class='heal'>уклоняется</span>!", "sys");
    if (def===player) { player.dailyProgress.dodges = (player.dailyProgress.dodges || 0) + 1; dailyCombatProgress("defense"); }
    var counterChance = Math.min(25, effDefAgi * 0.3 + (defensiveTypes.includes("knives") ? 5 : 0) + Math.floor(db.counter / 3));
    if (defense.fx===12||Math.random()*100<counterChance) {
      const reply=defense.fx===12;
      if(reply)defense.fx=-1;
      var cDmg = counterDamage(def,effDefAgi)*(reply&&(def.level??player.level)===2?5:1);
      hurt(att,cDmg,"Контрудар");
      addLog("<span class='counter'>⚡ " + fighterName(def) + " контрудар: " + cDmg + " урона!</span>");
    }
    if(!exchanges.background) combatState.dodgeBoost = 0;
    return;
  }
  var dmg;
  if (forcedDmg !== undefined && forcedDmg !== null) {
    dmg = forcedDmg;
  } else {
    var wr = getWeaponRange(att,slot);
    dmg = wr.min + Math.floor(Math.random() * (wr.max - wr.min + 1)) + weaponPower(att, eb, slot);
    if (isP) dmg = Math.max(1, Math.floor(dmg * getFatigueLevel().dmgMult));
    if (eb.dmgBonus) dmg += eb.dmgBonus;
    dmg=scaledHit(dmg,att,slot,dual);
  }
  var pierceActive = false;
  if (eb.armorPierce > 0 && Math.random() * 100 < eb.armorPierce) {
    pierceActive = true;
    addLog("<span class='pierce-log'>🗡️ Пробитие брони сработало!</span>", "sys");
  }
  var attCrit = Math.min(55, effIntuition(att,eb,type));
  var defAntiCrit = Math.min(40, db.antiCrit / 10);
  var effCrit = Math.max(0, attCrit - (offense.fx===10?0:defAntiCrit));
  var crit = Math.random()*100 < effCrit;
  dmg=Math.round(dmg*offense.mult*offense.weak);
  if(offense.fx===9 && (pierceActive||!blocks.includes(zone))){
    dmg=Math.round(dmg*.85);
    crit=true;
    offense.fx=-1;
  }
  if (!pierceActive && blocks.indexOf(zone) >= 0) {
    if (crit) {
      var critMult = Math.min(3.0, 1.5 + effAttIntu * 0.02 + eb.critDmg);
      dmg = Math.max(1, Math.floor(Math.floor(dmg * critMult) * (offense.fx===8?(1+critThroughBlock(db))/2:critThroughBlock(db))));
      if (isP) player.dailyProgress.crits = (player.dailyProgress.crits || 0) + 1;
    } else {
      dmg = offense.fx===8?Math.round(dmg/2):0;
      if (def===player) {
        player.dailyProgress.blocks = (player.dailyProgress.blocks || 0) + 1;
      }
    }
  } else {
    if (pierceActive) addLog("🗡️ <span class='epic'>Пронзание! Блок игнорируется!</span>", "sys");
    if (crit) {
      var critMult2 = Math.min(3.0, 1.5 + effAttIntu * 0.02 + eb.critDmg);
      dmg = Math.floor(dmg * critMult2);
      if (isP) player.dailyProgress.crits = (player.dailyProgress.crits || 0) + 1;
    }
  }

  if((isP||def===player)&&arena13.mode!=="practice"&&arena13.mode!=="fists"){
  if (isP) {
    if (Math.random() < WEAPON_WEAR_CHANCE) {
      wearSlot(slot);
      recalcMaxHp();
    }
  } else {
    if (Math.random() < ARMOR_WEAR_CHANCE) {
      var armorSlots = SLOTS.filter(function(s) { return s !== "weapon" && s !== "shield" && player.equipment[s]; });
      if (armorSlots.length > 0) {
        var randomSlot = armorSlots[Math.floor(Math.random() * armorSlots.length)];
        wearSlot(randomSlot);
        recalcMaxHp();
      }
    }
    if (blocks.indexOf(zone) >= 0 && hasShield() && Math.random() < SHIELD_WEAR_CHANCE) {
      wearSlot("shield");
      recalcMaxHp();
    }
  }
  }

  /* ПАРИРОВАНИЕ защитника (шанс снизить урон на 50%) */
  if(dmg>0&&defense.fx===14){
    defense.fx=-1;
    dmg=Math.max(1,Math.floor(dmg*.75));
    hurt(att,counterDamage(def,effDefAgi),"Контрудар");
  }
  if(dmg>0&&offense.fx===1)defense.debuff=(def===player?battleRounds:defense.round)+1;
  var parried = false;
  var parryChance = db.parry + (defensiveTypes.includes("swords") ? 4 : 0);
  if (dmg > 0 && parryChance > 0 && Math.random() * 100 < parryChance) {
    parried = true;
    dmg = Math.max(1, Math.floor(dmg * 0.5));
    addLog("<span class='heal'>🛡 " + fighterName(def) + " парирует! Урон снижен вдвое.</span>", "sys");
  }

  /* СНИЖЕНИЕ УРОНА от брони защитника */
  var armor = db.dmgReduction + (db.rollArmor?.(ARMOR_KEY[zone])??db.zoneArmor[ARMOR_KEY[zone]]??0);
  armor*=(defense.fx===3?.7:defense.fx===15?1.2:1)*(offense.fx===4?.3:offense.fx===16?.5:1);
  if (type === "axes") armor *= 0.8;
  if (type === "clubs") armor *= weapon.twoHand?.85:.7;
  if (dmg > 0) dmg = Math.max(1, Math.round(dmg * 70 / (70 + armor)));

  /* Штраф за пропуск хода */
  if (def===player && combatState && combatState.punishNextHit && combatState.punishNextHit !== 1) {
    dmg = Math.floor(dmg * combatState.punishNextHit);
    addLog("<span class='dmg'>⚡ Штраф за пропуск хода: +20% урона!</span>", "sys");
    combatState.punishNextHit = 1;
  }

  var blocked = !pierceActive && blocks.indexOf(zone) >= 0;
  if(isP && dmg>0 && def.hp>0)dailyCombatProgress("hits");
  if(def===player && (blocked||parried))dailyCombatProgress("defense");
  var label = crit ? "<b>КРИТ</b> " : "";
  if (dual) label = (slot === "weapon" ? "Правая · " : "Левая · ") + label;
  if (blocked) label += crit ? "сквозь блок " : "блок ";
  addLog(fighterName(att) + " → «" + zone + "»: " + label + "<span class='dmg'>" + dmg + "</span> урона.", crit ? "crit-log" : "");
  hurt(def,dmg,crit?"Крит":blocked?"Блок":"Удар",{type,blocked,parried,dual,slot});
  if (!exchanges.background && blocks.indexOf(zone) < 0) combatState.dodgeBoost = 0;
}

function counterDamage(def,agi){
  return Math.floor(1+agi*.45+(weaponAt(def,"weapon")?.dmgMin||0)*.5);
}
