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
  if (handItem(eq,"shield") && !isWeapon(handItem(eq,"shield"))) {
    var rest = ZONES.filter(function(z) { return pair.indexOf(z) < 0; });
    pair.push(rest[Math.floor(Math.random() * rest.length)]);
  }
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
function hurt(f,n,kind){
 if(exchanges.defer(f,n,kind))return;
 if(combatState.damage)combatState.damage[f===player?1:0]+=Math.min(Math.max(0,f.hp),n);
 f.hp-=n;
 if(window.pulse)window.pulse(f,kind,n)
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
  var effDefAgi = def.agi + (isP ? 0 : db.agi);
  var effDefEnd = def.end + (isP ? 0 : db.end);
  var defDodgeBase = Math.min(45, effDefAgi * 0.3 + Math.floor(db.dodge / 10));
  var attAntiDodge = Math.min(40, effAttIntu * 0.3 + Math.floor(eb.antiDodge / 10));
  var effDodge = Math.max(0, defDodgeBase - attAntiDodge);
  if (!isP) effDodge = Math.floor(effDodge * getFatigueLevel().dodgeMult);
  if (skillState) {
    if (!isP && skillState.pFx.shadow > 0) effDodge += 10;
    if (isP && skillState.eFx.shadow > 0) effDodge += 10;
    if (!isP && skillState.pFx.rush) effDodge = 90;
    if (isP && skillState.eFx.rush) effDodge = 90;
  }
  if (Math.random() * 100 < effDodge) {
    if(window.pulse)window.pulse(def,"Уворот",0);
    addLog(fighterName(att) + " бьёт в «" + zone + "», но " + fighterName(def) + " <span class='heal'>уклоняется</span>!", "sys");
    if (!isP) {
      player.dailyProgress.dodges = (player.dailyProgress.dodges || 0) + 1;
      if (skillState && skillState.build === "dodge") addCharge("player", 1);
    } else {
      if (skillState && skillState.eBuild === "dodge") addCharge("enemy", 1);
    }
    var counterChance = Math.min(25, effDefAgi * 0.3 + (defensiveTypes.includes("knives") ? 5 : 0) + Math.floor(db.counter / 3));
    if (Math.random() * 100 < counterChance) {
      var cDmg = Math.max(1, Math.floor(1 + (def.str + (def === player ? db.str : 0)) * 0.4));
      hurt(att,cDmg,"Контрудар");
      addLog("<span class='counter'>⚡ " + fighterName(def) + " контрудар: " + cDmg + " урона!</span>");
    }
    combatState.dodgeBoost = 0;
    return;
  }
  var dmg;
  if (forcedDmg !== undefined && forcedDmg !== null) {
    dmg = forcedDmg;
  } else {
    var wr = getWeaponRange(att,slot);
    dmg = wr.min + Math.floor(Math.random() * (wr.max - wr.min + 1)) + weaponPower(att, eb, slot);
    if (isP) dmg = Math.max(1, Math.floor(dmg * getFatigueLevel().dmgMult));
    if (skillState && (isP ? skillState.pFx : skillState.eFx).rush) dmg = Math.floor(dmg * 1.5);
    if (skillState && (isP ? skillState.pFx : skillState.eFx).series) dmg = Math.floor(dmg * 1.3);
    if (eb.dmgBonus) dmg += eb.dmgBonus;
    if (dual) dmg = pairedDamage(dmg);
  }
  if (skillState && !isP && skillState.pFx.wall) {
    addLog("🛡️ <span class='heal'>Железная стена! Урон поглощён!</span>", "heal");
    skillState.pFx.wall = false;
    if (skillState.build === "tank") addCharge("player", 1);
    return;
  }
  if (skillState && isP && skillState.eFx.wall) {
    addLog("<span class='dmg'>🤖 Бот: Железная стена! Урон поглощён!</span>");
    skillState.eFx.wall = false;
    if (skillState.eBuild === "tank") addCharge("enemy", 1);
    return;
  }
  var pierceActive = false;
  if (skillState && isP && skillState.pFx.pierce) { pierceActive = true; skillState.pFx.pierce = false; }
  if (skillState && !isP && skillState.eFx.pierce) { pierceActive = true; skillState.eFx.pierce = false; }
  if (eb.armorPierce > 0 && Math.random() * 100 < eb.armorPierce) {
    pierceActive = true;
    addLog("<span class='pierce-log'>🗡️ Пробитие брони сработало!</span>", "sys");
  }
  var attCrit = Math.min(55, effIntuition(att,eb,type));
  var defAntiCrit = Math.min(40, effDefEnd * 0.3 + Math.floor(db.antiCrit / 10));
  var effCrit = Math.max(0, attCrit - defAntiCrit);
  var crit = false;
  if (skillState && isP && skillState.pFx.gCrit) { crit = true; skillState.pFx.gCrit = false; }
  else if (skillState && !isP && skillState.eFx.gCrit) { crit = true; skillState.eFx.gCrit = false; }
  else crit = Math.random() * 100 < effCrit;
  if (!pierceActive && blocks.indexOf(zone) >= 0) {
    if (crit) {
      var critMult = Math.min(3.0, 1.5 + effAttIntu * 0.02 + eb.critDmg);
      dmg = Math.max(1, Math.floor(Math.floor(dmg * critMult) * critThroughBlock(db)));
      var tc1 = isP ? document.getElementById("eSide") : document.getElementById("pSide");
      var ag1 = document.querySelector(".battle-grid");
      tc1.classList.add("crit-flash"); ag1.classList.add("shake");
      setTimeout(function() { tc1.classList.remove("crit-flash"); ag1.classList.remove("shake"); }, 500);
      if (isP && skillState && skillState.build === "crit") addCharge("player", 1);
      if (!isP && skillState && skillState.eBuild === "crit") addCharge("enemy", 1);
      if (isP) player.dailyProgress.crits = (player.dailyProgress.crits || 0) + 1;
    } else {
      dmg = 0;
      if (!isP) {
        player.dailyProgress.blocks = (player.dailyProgress.blocks || 0) + 1;
        if (skillState && skillState.build === "tank") addCharge("player", 1);
      } else {
        if (skillState && skillState.eBuild === "tank") addCharge("enemy", 1);
      }
    }
  } else {
    if (pierceActive) addLog("🗡️ <span class='epic'>Пронзание! Блок игнорируется!</span>", "sys");
    if (crit) {
      var critMult2 = Math.min(3.0, 1.5 + effAttIntu * 0.02 + eb.critDmg);
      dmg = Math.floor(dmg * critMult2);
      var tc = isP ? document.getElementById("eSide") : document.getElementById("pSide");
      var ag = document.querySelector(".battle-grid");
      tc.classList.add("crit-flash"); ag.classList.add("shake");
      setTimeout(function() { tc.classList.remove("crit-flash"); ag.classList.remove("shake"); }, 500);
      if (isP && skillState && skillState.build === "crit") addCharge("player", 1);
      if (!isP && skillState && skillState.eBuild === "crit") addCharge("enemy", 1);
      if (isP) player.dailyProgress.crits = (player.dailyProgress.crits || 0) + 1;
    }
  }
  if (isP && skillState) addCharge("player", 1);
  if (!isP && skillState) addCharge("enemy", 1);

  if(arena13.mode!=="practice"&&arena13.mode!=="fists"){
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
  var parryChance = db.parry + (defensiveTypes.includes("swords") ? 4 : 0);
  if (dmg > 0 && parryChance > 0 && Math.random() * 100 < parryChance) {
    dmg = Math.max(1, Math.floor(dmg * 0.5));
    addLog("<span class='heal'>🛡 " + fighterName(def) + " парирует! Урон снижен вдвое.</span>", "sys");
  }

  /* СНИЖЕНИЕ УРОНА от брони защитника */
  var armor = db.dmgReduction + (db.zoneArmor[ARMOR_KEY[zone]] || 0);
  if (type === "axes") armor *= 0.8;
  if (type === "clubs") armor *= 0.7;
  if (dmg > 0) dmg = Math.max(1, Math.round(dmg * 70 / (70 + armor)));

  /* Штраф за пропуск хода */
  if (!isP && combatState && combatState.punishNextHit && combatState.punishNextHit !== 1) {
    dmg = Math.floor(dmg * combatState.punishNextHit);
    addLog("<span class='dmg'>⚡ Штраф за пропуск хода: +20% урона!</span>", "sys");
    combatState.punishNextHit = 1;
  }

  var blocked = !pierceActive && blocks.indexOf(zone) >= 0;
  var label = crit ? "<b>КРИТ</b> " : "";
  if (dual) label = (slot === "weapon" ? "Правая · " : "Левая · ") + label;
  if (blocked) label += crit ? "сквозь блок " : "блок ";
  addLog(fighterName(att) + " → «" + zone + "»: " + label + "<span class='dmg'>" + dmg + "</span> урона.", crit ? "crit-log" : "");
  hurt(def,dmg,crit?"Крит":blocked?"Блок":"Удар");
  if (blocks.indexOf(zone) < 0) combatState.dodgeBoost = 0;
}

