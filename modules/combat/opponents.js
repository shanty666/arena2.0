"use strict";
function makeEnemy() {
  var loc = LOCATIONS.find(function(l) { return l.id === currentLocation; }) || LOCATIONS[0];
  var eb = getEquipBonus();

  var mult = 1.1 * loc.statMult;
  var st = {
    str: Math.max(1, Math.floor((player.str + eb.str) * mult)),
    agi: Math.max(1, Math.floor((player.agi + eb.agi) * mult)),
    intu: Math.max(1, Math.floor((player.intu + eb.intu) * mult)),
    end: Math.max(1, Math.floor((player.end + eb.end) * mult))
  };

  var eq = {};
  SLOTS.forEach(function(s) {
    var inst = gearOf(player)[s];
    if (inst) {
      var t = getTemplate(inst.id);
      if (t) eq[s] = { id: inst.id, dur: getMaxDurability(t), upg: 0, craft: 0 };
    }
  });
  var eqBonus = calcEquipBonusFromMap(eq);

  var hp = 50 + st.end * 6 + eqBonus.hpFlat;
  var wr = getWeaponRange(player);
  var dmgMin = wr.min;
  var dmgMax = wr.max;

  var isElite = arena13.mode!=="fists" && Math.random() < ELITE_CHANCE;
  var name = loc.enemies[Math.floor(Math.random() * loc.enemies.length)];

  if (isElite) {
    hp = Math.floor(hp * ELITE_HP_MULT);
    dmgMin = Math.max(1, Math.round(dmgMin * ELITE_DMG_MULT));
    dmgMax = Math.max(2, Math.round(dmgMax * ELITE_DMG_MULT));
    var pool = ELITE_NAMES[loc.id] || [name];
    name = pool[Math.floor(Math.random() * pool.length)];
  }

  return {
    name: name,
    location: loc.id,
    archetype: getPlayerBuild(),
    isElite: isElite,
    str: st.str, agi: st.agi, intu: st.intu, end: st.end,
    maxHp: hp, hp: hp,
    dmgMin: dmgMin, dmgMax: dmgMax,
    baseStats: {str:player.str,agi:player.agi,intu:player.intu,end:player.end,autoEnd:player.autoEnd},
    equipMap: eq,
    equipBonus: eqBonus
  };
}
function makeDuelEnemy() {
  var eb = getEquipBonus();
  var dStr = Math.max(1, Math.floor((player.str + eb.str) * DUEL_STAT_MULT));
  var dAgi = Math.max(1, Math.floor((player.agi + eb.agi) * DUEL_STAT_MULT));
  var dIntu = Math.max(1, Math.floor((player.intu + eb.intu) * DUEL_STAT_MULT));
  var dEnd = Math.max(1, Math.floor((player.end + eb.end) * DUEL_STAT_MULT));
  var dHp = 50 + dEnd * 6;
  var wr = getWeaponRange(player);
  return {
    name: "Тень " + player.name,
    str: dStr, agi: dAgi, intu: dIntu, end: dEnd, maxHp: dHp, hp: dHp,
    dmgMin: Math.max(1, Math.round(wr.min * DUEL_STAT_MULT)), dmgMax: Math.max(2, Math.round(wr.max * DUEL_STAT_MULT))
  };
}
/* === АВАТАРЫ === */
var MALE_AVATARS=[0,1,2,3], FEMALE_AVATARS=[4,5,6,7];
function portrait(i){
  var y=[30,64,98.8][Math.floor(i/4)];
  return "<span class='picture' style='background-position:"+((i%4)*100/3)+"% "+y+"%'></span>";
}
function getPlayerAvatar(){return Number.isInteger(player.avatarUrl)?player.avatarUrl:0;}
function getBotAvatar(name,gender){
  if(/волк/i.test(name)) return 10;
  if(/скелет|мертв|зомби/i.test(name)) return 11;
  return gender==="Ж"?6:8+(name.length%2);
}
function gearImage(t){
  var n=({knives:0,swords:1,axes:2,clubs:3,shield:4,head:5,chest:6,belt:7,legs:8,wrists:9,bracers:10,greaves:11,ring1:12,ring2:12,earring:13,amulet:13,potion:14,scroll:15,weapon:1})[t.slot==="weapon"&&t.type?t.type:t.slot];
  return "<span class='gear' style='background-position:"+(n%4*100/3)+"% "+(Math.floor(n/4)*100/3)+"%'></span>";
}
/* === PVP-ПРОТИВНИК === */
var PVP_NAMES = [
  "Тень_Арены", "Мечник77", "Кровавый_Лорд", "Гладиатор_X", "Ночной_Клинок",
  "Стальной_Волк", "Хитрый_Лис", "Бешеный_Топор", "Странник_Дорог",
  "Охотник_Теней", "Ветеран_Битв", "Молодой_Лев", "Седой_Волк", "Ловчий"
];

function makePvPEnemy() {
  var eb = getEquipBonus();
  var playerLevel = player.level;
  var rollHigher = Math.random() < 0.5 && playerLevel < MAX_LEVEL;
  var oppLevel = rollHigher ? playerLevel + 1 : playerLevel;

  var mult = 1.15;
  var dStr = Math.max(1, Math.floor((player.str + eb.str) * mult));
  var dAgi = Math.max(1, Math.floor((player.agi + eb.agi) * mult));
  var dIntu = Math.max(1, Math.floor((player.intu + eb.intu) * mult));
  var dEnd = Math.max(1, Math.floor((player.end + eb.end) * mult));

  var eq = {};
  SLOTS.forEach(function(s) {
    var inst = player.equipment ? player.equipment[s] : null;
    if (inst) {
      var t = getTemplate(inst.id);
      if (t) eq[s] = { id: inst.id, dur: getMaxDurability(t), upg: 0, craft: 0 };
    }
  });
  var eqBonus = calcEquipBonusFromMap(eq);

  var wr = getWeaponRange(player);
  var dmgMin = wr.min;
  var dmgMax = wr.max;

  var dHp = 50 + dEnd * 6 + eqBonus.hpFlat;

  var name = PVP_NAMES[Math.floor(Math.random() * PVP_NAMES.length)] + " [" + oppLevel + "]";

  return {
    name: name,
    level: oppLevel,
    isHigherLevel: oppLevel > playerLevel,
    str: dStr, agi: dAgi, intu: dIntu, end: dEnd,
    maxHp: dHp, hp: dHp,
    dmgMin: dmgMin, dmgMax: dmgMax,
    baseStats: {str:player.str,agi:player.agi,intu:player.intu,end:player.end,autoEnd:player.autoEnd},
    equipMap: eq,
    equipBonus: eqBonus
  };
}
function pickBossEquipment(archId) {
  var prefer = ARCHETYPE_PREFERRED_STAT[archId];
  var eq = {};

  var wTypes = ARCHETYPE_WEAPON_TYPES[archId];
  var wPool = SHOP_TABLE.filter(function(t) {
    return t.slot === "weapon" && wTypes.indexOf(t.type) >= 0;
  });
  wPool.sort(function(a, b) { return (b.dmgMin + b.dmgMax) - (a.dmgMin + a.dmgMax); });
  if (wPool.length > 0) {
    var w = wPool[Math.floor(Math.random() * Math.min(3, wPool.length))];
    eq.weapon = { id: w.id, dur: getMaxDurability(w), upg: 0, craft: 0 };
  }

  ["head","chest","belt","legs","wrists","bracers","greaves","earring","amulet"].forEach(function(slot) {
    var pool = SHOP_TABLE.filter(function(t) {
      if (t.slot !== slot) return false;
      if (!t.bonus) return false;
      return (t.bonus[prefer] || 0) > 0;
    });
    pool.sort(function(a, b) { return (b.bonus[prefer] || 0) - (a.bonus[prefer] || 0); });
    if (pool.length > 0) {
      var pick = pool[Math.floor(Math.random() * Math.min(3, pool.length))];
      eq[slot] = { id: pick.id, dur: getMaxDurability(pick), upg: 0, craft: 0 };
    }
  });

  if (archId === "tank") {
    var shPool = SHOP_TABLE.filter(function(t) { return t.slot === "shield"; });
    if (shPool.length > 0) {
      var sh = shPool[Math.floor(Math.random() * shPool.length)];
      eq.shield = { id: sh.id, dur: getMaxDurability(sh), upg: 0, craft: 0 };
    }
  }

  return eq;
}
function pickEnemyEquipment(level, archId, isElite) {
  var prefer = ARCHETYPE_PREFERRED_STAT[archId] || "str";
  var wTypes = ARCHETYPE_WEAPON_TYPES[archId] || ["swords"];
  var eq = {};

  var minLvl = Math.max(1, level - 1);
  var maxLvl = level + 1;

  function levelOk(t) {
    return t.minLvl >= minLvl && t.minLvl <= maxLvl;
  }

  var wPool = SHOP_TABLE.filter(function(t) {
    return t.slot === "weapon" && wTypes.indexOf(t.type) >= 0 && levelOk(t);
  });
  if (wPool.length === 0) {
    wPool = SHOP_TABLE.filter(function(t) {
      return t.slot === "weapon" && wTypes.indexOf(t.type) >= 0 && t.minLvl <= maxLvl;
    });
  }
  if (wPool.length > 0) {
    var w = wPool[Math.floor(Math.random() * wPool.length)];
    eq.weapon = { id: w.id, dur: getMaxDurability(w), upg: 0, craft: 0 };
  }

  ["head","chest","belt","legs","wrists","bracers","greaves","earring","amulet"].forEach(function(slot) {
    var pool = SHOP_TABLE.filter(function(t) {
      if (t.slot !== slot) return false;
      if (!levelOk(t)) return false;
      if (!t.bonus) return false;
      return (t.bonus[prefer] || 0) > 0;
    });
    if (pool.length === 0) {
      pool = SHOP_TABLE.filter(function(t) {
        if (t.slot !== slot) return false;
        if (!levelOk(t)) return false;
        return true;
      });
    }
    if (pool.length > 0) {
      var pick = pool[Math.floor(Math.random() * pool.length)];
      eq[slot] = { id: pick.id, dur: getMaxDurability(pick), upg: 0, craft: 0 };
    }
  });

  if (archId === "tank") {
    var shPool = SHOP_TABLE.filter(function(t) {
      return t.slot === "shield" && levelOk(t);
    });
    if (shPool.length === 0) {
      shPool = SHOP_TABLE.filter(function(t) {
        return t.slot === "shield" && t.minLvl <= maxLvl;
      });
    }
    if (shPool.length > 0) {
      var sh = shPool[Math.floor(Math.random() * shPool.length)];
      eq.shield = { id: sh.id, dur: getMaxDurability(sh), upg: 0, craft: 0 };
    }
  }

  return eq;
}
function makeBossEnemy() {
  var cfg = getBossConfig(currentLocation);
  if (!cfg) return null;
  var eb = getEquipBonus();
  var playerTotal = (player.str + eb.str) + (player.agi + eb.agi)
                  + (player.intu + eb.intu) + (player.end + eb.end);
  var budget = playerTotal * cfg.levelMult;

  var arch = pickArchetype();
  var st = allocStats(budget, arch.weights);
  var eq = pickBossEquipment(arch.id);

  var baseStats = {...st};
  var bossBonus = calcEquipBonusFromMap(eq);
  STAT_KEYS.forEach(function(key) { st[key] += bossBonus[key]; });
  var bonHp = bossBonus.hpFlat;

  var w = eq.weapon ? getTemplate(eq.weapon.id) : null;
  var dmgMin = w ? w.dmgMin : 3;
  var dmgMax = w ? w.dmgMax : 5;

  var hp = 50 + st.end * 6 + bonHp;

  return {
    name: cfg.name,
    location: cfg.location,
    archetype: arch.name,
    isBoss: true,
    str: st.str, agi: st.agi, intu: st.intu, end: st.end,
    maxHp: hp, hp: hp,
    dmgMin: dmgMin, dmgMax: dmgMax,
    equipBonus: bossBonus,
    baseStats, bossEquipment: eq
  };
}
