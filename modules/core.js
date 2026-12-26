"use strict";

function esc(s) {
  return String(s).replace(/[&<>"']/g, function(c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
/* === СИСТЕМА ЭКЗЕМПЛЯРОВ ПРЕДМЕТОВ ===
   Экземпляр: { id: "w_kinjal", dur: 27, upg: 3, craft: 0 }
   Шаблон берётся из SHOP_TABLE по id */
function getTemplate(iid) {
  if (!iid) return null;
  return SHOP_TABLE.find(function(x) { return x.id === iid; }) || (typeof dungeonWeapon==="function"?dungeonWeapon(iid):null);
}
function makeItemInstance(iid) {
  var t = getTemplate(iid);
  if (!t) return null;
  return { id: iid, dur: getMaxDurability(t), upg: 0, craft: 0 };
}
function getInstUpg(inst) { return (inst && inst.upg) || 0; }
function getInstCraft(inst) { return (inst && inst.craft) || 0; }
function getInstUpgMult(inst) {
  var lv = getInstUpg(inst);
  if (lv <= 0) return 1;
  return 1 + UPGRADE_DATA[lv - 1].mult;
}
function getInstCraftMult(inst) {
  var lv = getInstCraft(inst);
  if (lv <= 0) return 1;
  return 1 + CRAFT_RECIPES[lv - 1].mult;
}

var skillState = null;
// Не сбрасывать DOM-фокус и не прерывать нажатия при периодическом обновлении.
const actionMarkupCache=new WeakMap();
function stableActionHTML(box,html){
 if(actionMarkupCache.get(box)===html)return;
 const focused=document.activeElement,action=box.contains(focused)?focused.getAttribute("onclick"):null;
 actionMarkupCache.set(box,html);box.innerHTML=html;
 if(action)[...box.querySelectorAll("button:not(:disabled)")].find(b=>b.getAttribute("onclick")===action)?.focus({preventScroll:true});
}
var player = null, enemy = null;
var attackZones = [], blockZones = [];
var newStats = { str: 1, agi: 1, intu: 1, end: 1 };
var left = 12;
var currentTab = "home";
function crest(name){
  var h=Array.from(String(name)).reduce(function(n,c){return (n*31+c.codePointAt(0))>>>0},0);
  var k=h%3, a=Math.floor(h/3)%3;
  var title="Клан «"+["Соколы","Стражи","Рыси"][k]+"» · "+["Свет","Равновесие","Тьма"][a]+" · демо";
  return '<span class="arms" title="'+title+'" aria-label="'+title+'"><i style="background:'+["#933429","#205875","#276146"][k]+'">'+["✧","✚","◆"][k]+'</i>'+["☀︎","◈","☾"][a]+'</span>';
}
function requestedTab(){
  var key=location.hash.slice(1);
  return ["city","fight","shop","forge","leaderboard","quests","online","home","bag","hall","tavern","fishing","carpenter","lumber","mine","residence","journal","orders","equip","inv"].includes(key)?key:"city";
}
window.onhashchange=function(){if(player)switchTab(requestedTab());};
var currentQuestTab = "story";
var resetStats = { str: 1, agi: 1, intu: 1, end: 1 };
var resetLeft = 0;
var combatState = { dodgeBoost: 0 };
var isDuel = false;
var battleEvents = [];
var battleRounds = 0;
var battleRecording = false;
var turnDeadline = 0;

function updateFolio(){
  if(!player)return;
  window.updateLobbyHero?.();
  const base=XP_TABLE[player.level][0], next=XP_TABLE[player.level+1]?.[0], pct=next?Math.max(0,Math.min(100,(player.exp-base)*100/(next-base))):100;
  document.getElementById("folio").innerHTML='<b>'+esc(player.name)+' ['+player.level+']</b><span id="life" aria-label="Здоровье" style="--pct:'+Math.max(0,100*player.hp/player.maxHp)+'%">'+player.hp+' / '+player.maxHp+'</span><span class="folioXp" title="Опыт до следующего уровня"><small>Опыт</small><span class="folioXpBar" style="--xp:'+pct+'%">'+Number(player.exp).toLocaleString('ru')+(next?' / '+Number(next).toLocaleString('ru'):' · MAX')+'</span></span><b class="folioMoney" title="Серебро">Серебро: '+Number(player.money).toLocaleString('ru')+'</b>';
}
let battleMutating=false;
function save() {
  if(!player||saveBlocked||battleMutating||exchanges.resolving)return false;
  if(saveLoading){saveDeferred=true;return false;}
  player.xpVersion=2;
  const record={...arena13.saved()};
  delete record._arenaBattle;
  const battle=captureBattle();
  if(battle)record._arenaBattle=battle;
  updateFolio();
  return writeHeroSave(JSON.stringify(record));
}
function migrateExperience(saved) {
  if (!saved || saved.xpVersion === 2) return saved;
  const level = Math.min(MAX_LEVEL, Math.max(0, saved.level || 0));
  const old = LEGACY_XP_TABLE[level], next = XP_TABLE[level];
  const ap = Math.min(old.length-1, Math.max(0, saved.ap || 0));
  if (level === MAX_LEVEL) saved.exp = next[0];
  else {
    const oldEnd = old[ap+1] ?? LEGACY_XP_TABLE[level+1][0];
    const end = next[ap+1] ?? XP_TABLE[level+1][0];
    const progress = Math.max(0, Math.min(1, ((saved.exp || 0)-old[ap])/(oldEnd-old[ap])));
    saved.exp = Math.min(end-1, next[ap]+Math.floor(progress*(end-next[ap])));
  }
  saved.xpVersion = 2;
  return saved;
}
function loadSave() { try { return migrateExperience(JSON.parse(localStorage.getItem("book_classic_save"))); } catch (e) { return null; } }
function two(n) { return n < 10 ? "0" + n : "" + n; }

function getDailyReward(lvl) {
  if (lvl <= 5) return 5;
  if (lvl <= 9) return 80;
  if (lvl <= 12) return 150;
  return 300;
}
function getBattleGold() { return Math.round((1 + Math.floor(Math.random() * 3)) * (1 + (player?.level ?? 0) * 0.5)); }
function getXpForBot(l) { return (l < 0 || l >= MAX_LEVEL) ? 0 : 100+50*l; }
function getResetCost(rc) { if (rc < FREE_RESETS) return 0; return Math.floor(30 * Math.pow(1.5, rc - FREE_RESETS)); }
function levelRange() {
  if (!player || player.level >= MAX_LEVEL) return 0;
  var cur = XP_TABLE[player.level][0];
  var nxt = XP_TABLE[player.level + 1] ? XP_TABLE[player.level + 1][0] : cur;
  return Math.max(0, nxt - cur);
}
function questExp(q) { return Math.floor(levelRange() * (q.rewardPct || 0) / 100); }

function checkRequirements(item, stats = player) {
  if (!item || !item.req) return { ok: true, missing: [] };
  var missing = [];
  for (var stat in item.req) {
    var ps = stats[stat] || 0;
    if (ps < item.req[stat]) missing.push(STAT_NAMES[stat] + " " + ps + "/" + item.req[stat]);
  }
  return { ok: missing.length === 0, missing: missing };
}
function checkMinLevel(item, level = player.level) { return !item.minLvl || level >= item.minLvl; }

function nextThreshold() {
  if (player.level >= MAX_LEVEL) return Infinity;
  var arr = XP_TABLE[player.level];
  if (player.ap + 1 < arr.length) return arr[player.ap + 1];
  if (player.level + 1 < XP_TABLE.length) return XP_TABLE[player.level + 1][0];
  return Infinity;
}

function calcTotalEarned(lvl, ap) {
  var total = 0;
  for (var i = 0; i <= lvl && i < AP_REWARDS.length; i++) {
    var arr = AP_REWARDS[i];
    var end = (i === lvl) ? ap : arr.length - 1;
    for (var j = 0; j <= end && j < arr.length; j++) total += arr[j];
  }
  return total;
}

function checkProgress() {
  var guard = 0;
  while (player.exp >= nextThreshold() && guard < 5000) {
    guard++;
    var arr = XP_TABLE[player.level];
    if (player.ap + 1 < arr.length) {
      player.ap++;
      syncEndurance(); recalcMaxHp();
      var p = AP_REWARDS[player.level][player.ap] || 0;
      if (p > 0) {
        player.freePoints += p;
        player.totalEarned += p;
        var word = p === 1 ? "очко" : (p < 5 ? "очка" : "очков");
        addLog("⬆ <span class='heal'>Ап " + player.ap + "! +" + p + " " + word + " характеристик.</span>", "heal");
      } else {
        addLog("⬆ Ап " + player.ap + ". (без очков)", "sys");
      }
    } else {
      player.level++;
      player.ap = 0; syncEndurance();
      window.battleFx?.level(player.level);
      var b = AP_REWARDS[player.level] ? AP_REWARDS[player.level][0] : 0;
      if (b > 0) { player.freePoints += b; player.totalEarned += b; }
      recalcMaxHp();
      player.hp = player.maxHp;
      addLog("<b>🎉 УРОВЕНЬ " + player.level + "!</b>" + (b > 0 ? " <span style='color:#16604d'>+" + b + " очков!</span>" : ""), "heal");
      if (player.level >= MAX_LEVEL) { addLog("<b class='max-level'>⭐ МАКСИМАЛЬНЫЙ УРОВЕНЬ! ⭐</b>", "heal"); break; }
    }
  }
}
function guardCombatChange() {
  if(!saveSessionActive())return false;
  if(enemy){alert("Менять характеристики, экипировку и лечиться можно после боя.");return false;}
  if(typeof expedition!=="undefined"&&expedition.active()){alert("Сначала завершите поход в штольню.");return false;}
  return true;
}
function spendPoint(k) {
  if (!player || player.freePoints <= 0 || !guardCombatChange()) return;
  player.freePoints--;
  player[k]++;
  recalcMaxHp();
  save();
  renderHome();
}

function getMaxDurability(item) {
  if (!item) return 0;
  if (item.dur) return item.dur;
  if (item.slot === "weapon") return 10;
  return 15;
}
function getRepairCoeff(item) { return DUR_REPAIR_COEFF; }
function getRepairCost(slot) {
  var inst = player.equipment[slot];
  if (!inst) return 0;
  var t = getTemplate(inst.id);
  if (!t) return 0;
  var maxDur = getMaxDurability(t);
  var curDur = inst.dur !== undefined ? inst.dur : maxDur;
  var lost = maxDur - curDur;
  if (lost <= 0) return 0;
  return Math.ceil(lost * (t.basePrice ?? t.price) * Math.round(getRepairCoeff(t) * 100) / (maxDur * 100));
}
function getTotalRepairCost() { var t = 0; SLOTS.forEach(function(s) { t += getRepairCost(s); }); return t; }
function wearSlot(slot) {
  var inst = player.equipment && player.equipment[slot];
  if (!inst) return;
  var t = getTemplate(inst.id);
  if (!t) return;
  if (inst.dur === undefined) inst.dur = getMaxDurability(t);
  if (inst.dur <= 0) return;
  inst.dur--;
  if (inst.dur <= 0) {
    addLog("💔 <span class='dmg'>" + t.name + " сломан! Нужна починка.</span>", "dmg");
  }
}
function repairAll() {
  if(!guardCombatChange())return;
  var total = getTotalRepairCost();
  if (total <= 0) { addLog("🔧 Всё снаряжение в идеальном состоянии!", "sys"); return; }
  if (player.money < total) { alert("Не хватает монет! Нужно: " + total); return; }
  player.money -= total;
  SLOTS.forEach(function(s) {
    var inst = player.equipment[s];
    if (!inst) return;
    var t = getTemplate(inst.id);
    if (t) inst.dur = getMaxDurability(t);
  });
  addLog("🔧 <span class='heal'>Всё снаряжение починено! (-" + total + " монет)</span>", "heal");
  save(); renderHome(); renderEquip();
}
function craftUpgrade(slot) {
  if(!guardCombatChange())return;
  var inst = player.equipment[slot];
  if (!inst) return;
  var t = getTemplate(inst.id);
  if (!t) return;
  if (isWeapon(t)) return;
  var curLv = inst.craft || 0;
  if (curLv >= 3) { alert("Максимальный крафт +3!"); return; }
  var recipe = CRAFT_RECIPES[curLv];
  if (player.materials.t1 < recipe.t1 || player.materials.t2 < recipe.t2 || player.materials.t3 < recipe.t3) {
    alert("Не хватает материалов!");
    return;
  }
  if (player.money < recipe.cost) {
    alert("Не хватает монет!");
    return;
  }
  if (!craftStepChanges(inst, slot) && !confirm("Эта ступень пока не изменит характеристики из-за округления. Продолжить ради следующей ступени?")) return;
  player.materials.t1 -= recipe.t1;
  player.materials.t2 -= recipe.t2;
  player.materials.t3 -= recipe.t3;
  player.money -= recipe.cost;
  inst.craft = recipe.lv; if(window.anvil)window.anvil(true,t.name+" +"+recipe.lv);
  addLog("🔨 <span class='heal'>" + t.name + " улучшен крафтом до +" + recipe.lv + "!</span>", "heal");
  recalcMaxHp();
  save(); renderForge(); renderEquip(); renderHome();
}
function repairItem(slot) {
  if(!guardCombatChange())return;
  var cost = getRepairCost(slot);
  if (cost <= 0) return;
  if (player.money < cost) { alert("Не хватает монет!"); return; }
  player.money -= cost;
  var inst = player.equipment[slot];
  if (!inst) return;
  var t = getTemplate(inst.id);
  if (t) inst.dur = getMaxDurability(t);
  addLog("🔧 <span class='heal'>" + (t ? t.name : "Предмет") + " починен (-" + cost + " монет)</span>", "heal");
  save(); renderHome(); renderEquip();
}
function tryUpgrade(slot, useProtect) {
  if(!guardCombatChange())return;
  var inst = player.equipment[slot];
  if (!inst) return;
  var t = getTemplate(inst.id);
  if (!t) return;
  var curLv = inst.upg || 0;
  if (curLv >= 5) { alert("Максимальная заточка +5!"); return; }
  var nextLv = curLv + 1;
  var scrollId = "scroll_" + nextLv;
  if (!player.scrolls || !player.scrolls[scrollId] || player.scrolls[scrollId] <= 0) { alert("Нет свитка заточки +" + nextLv + "! Купи в магазине."); return; }
  if (useProtect && (!player.scrolls["scroll_protect"] || player.scrolls["scroll_protect"] <= 0)) { alert("Нет защитного свитка!"); return; }
  player.scrolls[scrollId]--;
  if (useProtect) player.scrolls["scroll_protect"]--;
  var chance = UPGRADE_DATA[curLv].chance + (useProtect ? PROTECT_BONUS : 0);
  if (Math.random() * 100 < chance) {
    inst.upg = nextLv; if(window.anvil)window.anvil(true,t.name+" +"+nextLv);
    addLog("⚒️ <span class='heal'>" + t.name + " заточен до +" + nextLv + "!</span>", "heal");
  } else {
    var resetTo = (nextLv >= 5) ? 1 : 0;
    inst.upg = resetTo; if(window.anvil)window.anvil(false,t.name+" +"+resetTo);
    addLog("💥 <span class='dmg'>Заточка НЕ удалась! " + t.name + " → +" + resetTo + "</span>", "dmg");
  }
  player.dailyProgress.upgrades = (player.dailyProgress.upgrades || 0) + 1;
  save(); renderEquip(); renderHome(); renderShop();
}
function getCraftLevel(itemId) {
  if (!itemId) return 0;
  return (player.craftLevel && player.craftLevel[itemId]) || 0;
}

function locationAllowsT2(locId) {
  var loc = LOCATIONS.find(function(l) { return l.id === locId; });
  return loc && loc.minLevel >= 3;
}

function getFatigueLevel() {
  var pct = player.fatigue;
  for (var i = FATIGUE_LEVELS.length - 1; i >= 0; i--) if (pct >= FATIGUE_LEVELS[i].min) return FATIGUE_LEVELS[i];
  return FATIGUE_LEVELS[0];
}
function getPlayerBuild() {
  if (player.intu >= player.agi && player.intu >= player.end-(player.autoEnd||0) && player.intu >= player.str) return "crit";
  if (player.agi >= player.intu && player.agi >= player.end-(player.autoEnd||0) && player.agi >= player.str) return "dodge";
  return "tank";
}

