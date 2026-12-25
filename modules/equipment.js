"use strict";
function calcEquipBonusFromMap(equipMap) {
  var b = {
    agi: 0, intu: 0, str: 0, end: 0,
    crit: 0, critDmg: 0, dodge: 0, counter: 0, block: 0,
    antiCrit: 0, antiDodge: 0, hpFlat: 0,
    dmgBonus: 0, armorPierce: 0, parry: 0, dmgReduction: 0,
    zoneArmor: { head: 0, chest: 0, belly: 0, belt: 0, legs: 0 }
  };
  if (!equipMap) return b;
  const right=handItem(equipMap,"weapon"), left=handItem(equipMap,"shield");
  const pair=isWeapon(right)&&isWeapon(left)&&!right.twoHand;
  const half=pair && !(right.type==="knives" && left.type==="knives");
  const ranges=[];
  // Keep the average for item comparisons. Roll each piece independently on hit.
  Object.defineProperty(b,"rollArmor",{value:zone=>ranges.reduce((sum,{armor,mult})=>{
    if(!armor[zone])return sum;
    const [lo,hi]=armor[zone];
    return sum+(lo+Math.floor(Math.random()*(hi-lo+1)))*mult;
  },0)});
  if(pair)b.dmgBonus=(right.pairDamage||0)+(left.pairDamage||0);
  SLOTS.forEach(function(s) {
    var inst = equipMap[s];
    if (!inst) return;
    var item = getTemplate(inst.id);
    if (!item) return;
    if (inst.dur !== undefined && inst.dur <= 0) return;
    var mult = isWeapon(item) ? getInstUpgMult(inst) : getInstCraftMult(inst);
    const factor=half&&s==="shield"?.5:1;
    var bon = item.bonus;
    const scale = n => n * (isWeapon(item) && n < 0 ? 1 : mult);
    if(item.ranges){
      const armorMult = 1 + (CRAFT_RECIPES[getInstCraft(inst)-1]?.armorMult || 0);
      ranges.push({armor:item.ranges,mult:armorMult});
      for(const [zone,[lo,hi]] of Object.entries(item.ranges)) b.zoneArmor[zone]+=(lo+hi)*armorMult/2;
    }
    if (bon) {
      if (bon.str) b.str += factor * Math.round(scale(bon.str));
      if (bon.agi) b.agi += factor * Math.round(scale(bon.agi));
      if (bon.intu) b.intu += factor * Math.round(scale(bon.intu));
      if (bon.end) b.end += factor * Math.round(scale(bon.end));
      if (bon.crit) b.crit += factor * scale(bon.crit);
      if (bon.critDmg) b.critDmg += factor * scale(bon.critDmg);
      if (bon.dodge) b.dodge += factor * scale(bon.dodge);
      if (bon.counter) b.counter += factor * scale(bon.counter);
      if (bon.block) b.block += factor * scale(bon.block);
      if (bon.antiCrit) b.antiCrit += factor * scale(bon.antiCrit);
      if (bon.antiDodge) b.antiDodge += factor * scale(bon.antiDodge);
      if (bon.hpFlat) b.hpFlat += factor * Math.round(scale(bon.hpFlat));
      if (bon.dmgBonus) b.dmgBonus += factor * Math.round(scale(bon.dmgBonus));
      if (bon.armorPierce) b.armorPierce += factor * scale(bon.armorPierce);
      if (bon.parry) b.parry += factor * scale(bon.parry);
      if (bon.dmgReduction) b.dmgReduction += factor * Math.round(scale(bon.dmgReduction));
    }
    if (item.zoneArmor) {
      for (var z in item.zoneArmor) {
        if (b.zoneArmor[z] === undefined) b.zoneArmor[z] = 0;
        b.zoneArmor[z] += item.zoneArmor[z];
      }
    }
  });
  return b;
}

// Compare functional bonuses on a usable instance; broken equipment can be repaired later.
function craftStepChanges(inst, slot) {
  const item = {...inst, dur: Math.max(1, inst.dur || 0)}, lv = getInstCraft(inst);
  if (!CRAFT_RECIPES[lv]) return false;
  return JSON.stringify(calcEquipBonusFromMap({[slot]:item})) !==
    JSON.stringify(calcEquipBonusFromMap({[slot]:{...item, craft:lv+1}}));
}

function getEquipBonus() {
  return calcEquipBonusFromMap(gearOf(player));
}
function getFullCombatStats() {
  var eb = getEquipBonus();
  var w = getEquippedWeapon();
  var hands = weaponHands(player);
  var types = hands.map(function(slot) { return (weaponAt(player,slot) || {}).type; });
  var ranges = hands.map(function(slot) {
    var range = getWeaponRange(player,slot);
    var flat = weaponPower(player,eb,slot) + eb.dmgBonus;
    return [range.min,range.max].map(function(n) {
      return scaledHit(n + flat,player,slot,hands.length===2);
    }).join("–");
  });
  var critRates = types.map(function(type) {
    return Math.min(55, effIntuition(player,eb,type)).toFixed(1);
  });
  var effAgi = player.agi + eb.agi;
  var effIntu = player.intu + eb.intu;
  var effEnd = player.end + eb.end;
  var wr = getWeaponRange(player);
  var dmgMin = wr.min + weaponPower(player, eb) + eb.dmgBonus;
  var dmgMax = wr.max + weaponPower(player, eb) + eb.dmgBonus;
  var crit = Number(critRates[0]);
  var critMult = Math.min(3.0, 1.5 + effIntu * 0.02 + eb.critDmg);
  var dodge = Math.max(0, Math.min(45, effAgi * 0.3 + eb.dodge / 10));
  var counter = Math.min(25, effAgi * 0.3 + (types.includes("knives") ? 5 : 0) + Math.floor(eb.counter / 3));
  var block = 100 * (1 - critThroughBlock(eb));
  var antiCrit = Math.min(40, eb.antiCrit / 10);
  var antiDodge = Math.min(40, eb.antiDodge / 10);
  var maxHp = 50 + effEnd * 6 + eb.hpFlat;
  return {
    dmgMin: dmgMin, dmgMax: dmgMax,
    crit: crit, critText: critRates.join("% / "), damageText: ranges.join(" + "), critMult: critMult,
    dodge: dodge, counter: counter, block: block,
    antiCrit: antiCrit, antiDodge: antiDodge, maxHp: maxHp,
    dmgBonus: eb.dmgBonus, armorPierce: eb.armorPierce,
    parry: eb.parry + (types.includes("swords") ? 4 : 0), dmgReduction: eb.dmgReduction,
    zoneArmor: eb.zoneArmor
  };
}
function durColor(cur, max) {
  var pct = cur / max;
  if (cur <= 0) return "dur-broken";
  if (pct < 0.25) return "dur-crit";
  if (pct < 0.5) return "dur-warn";
  return "dur-ok";
}
function fighterName(f) {
  if (f === player) return "<b data-nick='"+esc(player.name)+"' style='color:#862d19'>" + esc(player.name) + "</b>";
  return "<b "+(isDuel?"data-nick='"+esc(f.name)+"'":"")+" style='color:#205678'>" + esc(f.name) + "</b>";
}

/* === БОЕВОЙ ЭКРАН === */
function dollHtml(equipMap, seed, dim, avatarUrl, who) {
var pos = {
earring: [1, 1], head: [1, 2], amulet: [1, 3],
weapon: [3, 1], shield: [3, 3],
chest: [4, 1], bracers: [4, 3],
wrists: [5, 1], belt: [5, 2], ring1: [5, 3],
legs: [6, 1], greaves: [6, 2], ring2: [6, 3]
};
function qualityClass(item) {
if (!item) return "";
if (item.price >= 100) return "legendary";
if (item.price >= 60) return "epic";
if (item.price >= 30) return "rare";
return "common";
}
var html = "<div class='doll'>";
html += "<div class='avatar' style='grid-column:2;grid-row:2/5;" + (dim ? "opacity:.3;" : "") + "'>";
var col=[0,2,1,0,0,2,1,2,1,0,0,0][avatarUrl] || 0;
var female=avatarUrl>=4 && avatarUrl<8;
var mirror=(who==="player")!==female;
html += dim ? "<span class='waiting'>?</span>" : (isHeroAvatar(avatarUrl) ? "<span class='figure heroFigure' style='"+heroStyle(avatarUrl,equipMap||{})+"'></span>" : avatarUrl===10||avatarUrl===11 ? portrait(avatarUrl) :
  "<span class='figure' style='background-position:"+col*50+"% "+(female?0:100)+"%;transform:scaleX("+(mirror?-1:1)+")'></span>");
html += "</div>";
/* Кнопка "Вещи" — на телефоне она видна, на компе скрыта через CSS */
if (who === "player") {
html += "<button type='button' class='doll-equip-btn' onclick='event.stopPropagation();showPlayerCard()'>🎒 Вещи</button>";
} else if (who === "enemy") {
html += "<button type='button' class='doll-equip-btn' onclick='event.stopPropagation();showEnemyCard()'>🎒 Вещи</button>";
}
// Six outward-facing equipment slots. The full loadout stays in the character card.
var edge=["head","chest","weapon","shield","legs","ring1"];
for (var s in pos) {
var inst = equipMap && equipMap[s];
var item = inst ? getTemplate(inst.id) : null;
var broken = inst && inst.dur !== undefined && inst.dur <= 0;
var cls = "slot " + (edge.includes(s)?"edge":"aux");
if(edge.includes(s)) pos[s]=[edge.indexOf(s)+1,1];
if (item) cls += " filled " + qualityClass(item);
if (broken) cls += " broken";
var title = item
? item.name + (broken ? " (СЛОМАНО)" : "")
: SLOT_NAMES[s] + ": пусто";
var content = broken ? "×" : gearImage(item || {slot:s});
var badge = "";
if (inst) {
var upg = inst.upg || 0;
var craft = inst.craft || 0;
if (isWeapon(item) && upg > 0) {
badge = "<span class='badge upg'>+" + upg + "</span>";
} else if (s !== "weapon" && craft > 0) {
badge = "<span class='badge'>+" + craft + "</span>";
}
}
html += "<div class='" + cls + "' title='" + title + "' style='grid-column:" + pos[s][1] + ";grid-row:" + pos[s][0] + ";'>" + content + badge + "</div>";
}
html += "</div>";
return html;
}
function statsSideHtml(who) {
  if (who === "player") {
    var eb = getEquipBonus();
    return STAT_KEYS.map(function(k) {
      var base = player[k], bon = eb[k] || 0;
      return STAT_NAMES[k] + ": <b>" + (base + bon) + "</b> " + (bon > 0 ? "<span class='bonus'>(" + base + "+" + bon + ")</span>" : "<span class='zero'>(" + base + "+0)</span>");
    }).join("<br>");
  }
  if (!enemy) return "";
  return STAT_KEYS.map(function(k) { return STAT_NAMES[k] + ": <b>" + enemy[k] + "</b> <span class='zero'>(" + enemy[k] + "+0)</span>"; }).join("<br>");
}
