"use strict";
function pushHistory(result) {
  if(result!=="draw")window.recordRun?.(result==="win");
  if (!player.battleHistory) player.battleHistory = [];
  player.battleHistory.unshift({
    ts: Date.now(),
    mode:arena13.mode, type: isDuel ? "duel" : "battle",
    enemy: enemy ? esc(enemy.name) : "—",
    result: result,
    rounds: battleRounds,
    damage:combatState.damage||[0,0], events: battleEvents.slice(-80)
  });
  if (player.battleHistory.length > 50) player.battleHistory.length = 50;
}
function showHistory(filter = "all") {
  const allowed=["all","win","loss","draw"];
  if(!allowed.includes(filter))filter="all";
  var h = (player.battleHistory || []).filter(b=>filter==="all"||b.result===filter);
  document.querySelectorAll("#historyFilters [data-history]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.history===filter));
  var html = "";
  if (h.length === 0) html = "<p style='color:#725333'>"+(filter==="all"?"Боёв ещё не было. Вперёд на арену!":"Нет боёв по выбранному фильтру.")+"</p>";
  var lastDay = "";
  h.forEach(function(b) {
    var d = new Date(b.ts);
    var day = d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
    if (day !== lastDay) { html += "<div class='hist-day'>─── " + day + " ───</div>"; lastDay = day; }
    var time = d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
    var res = b.result==="draw"?"Ничья":b.result === "win" ? "<span style='color:#16604d;font-weight:bold'>ПОБЕДА</span>" : "<span style='color:#205678;font-weight:bold'>ПОРАЖЕНИЕ</span>";
    var icon = b.mode ? ({fists:"Физический бой",group:"Групповой бой",chaos:"Хаотичный бой",duel:"Дуэль"})[b.mode] : b.type === "duel" ? "⚔ Дуэль" : "🗡 Бой";
    html += "<details class='hist-entry'><summary>" + time + " · " + icon + ": <b>" + b.enemy + "</b> — " + res + " (" + b.rounds + (["group","chaos"].includes(b.mode)?" разменов":" раундов") + ")</summary><div class='hist-events'>" + (b.damage?"Урон "+b.damage.join(" / ")+" · "+b.xp+" опыта · "+b.gold+" монет<br>":"")+b.events.join("<br>") + "</div></details>";
  });
  document.getElementById("historyContent").innerHTML = html;
  document.getElementById("historyXpContent").innerHTML = xpTableHtml();
  document.getElementById("historyOverlay").classList.remove("hidden");
  const xp=document.getElementById("historyXpContent"),row=xp.querySelector(".current-row");
  if(row)xp.scrollTop+=row.getBoundingClientRect().top-xp.getBoundingClientRect().top-xp.clientHeight/3;
}
function closeHistory(e) { if (e.target === document.getElementById("historyOverlay")) document.getElementById("historyOverlay").classList.add("hidden"); }
function closeHistoryForce() { document.getElementById("historyOverlay").classList.add("hidden"); }

function xpTableHtml() {
  var html = "<table class='xp-table'><tr><th>Ур.</th><th>Ап</th><th>Порог XP</th><th>Награда</th></tr>";
  for (var i = 0; i <= MAX_LEVEL; i++) {
    var xpArr = XP_TABLE[i];
    var rewArr = AP_REWARDS[i] || [];
    for (var j = 0; j < xpArr.length; j++) {
      var isCurrent = player && player.level === i && player.ap === j;
      var rew = rewArr[j] || 0;
      var rewText;
      if (i === MAX_LEVEL && j === 0) rewText = "<b style='color:#862d19'>MAX</b>";
      else if (rew > 0) rewText = "<span style='color:#16604d;font-weight:bold'>+" + rew + "</span>";
      else rewText = "<span class='empty-ap'>—</span>";
      if (i || j) rewText += " · +" + (j ? 1 : 3) + " вын.";
      var apLabel = j === 0 ? "<b>0</b> <span style='color:#725333;font-size:10px'>(вход)</span>" : j;
      html += "<tr class='" + (isCurrent ? "current-row" : "") + "'><td>" + i + "</td><td>" + apLabel + "</td><td>" + xpArr[j].toLocaleString() + "</td><td>" + rewText + "</td></tr>";
    }
  }
  return html + "</table>";
}
function showXpTable() {
  document.getElementById("xpTableContent").innerHTML = xpTableHtml();
  document.getElementById("xpTableOverlay").classList.remove("hidden");
}
function closeXpTable(e) { if (e.target === document.getElementById("xpTableOverlay")) document.getElementById("xpTableOverlay").classList.add("hidden"); }
function closeXpTableForce() { document.getElementById("xpTableOverlay").classList.add("hidden"); }

function renderResetSection() {
  var section = document.getElementById("resetSection");
  var cost = getResetCost(player.resetCount);
  var isFree = player.resetCount < FREE_RESETS;
  var freeLeft = Math.max(0, FREE_RESETS - player.resetCount);
  var costText = isFree ? "<span class='free'>Бесплатно</span> (осталось: " + freeLeft + ")" : "<span class='paid'>" + cost + " монет</span>";
  section.innerHTML = "<div class='reset-panel'><h3>🔄 Сброс характеристик</h3><div class='reset-cost'>Стоимость: " + costText + "</div><div class='reset-info'>Всего сбросов: " + player.resetCount + "</div><button onclick='openResetModal()'>Сбросить характеристики</button></div>";
}
function openResetModal() {
  if(enemy)return alert("Заверши бой перед сбросом.");
  var cost = getResetCost(player.resetCount);
  var isFree = player.resetCount < FREE_RESETS;
  if (!isFree && player.money < cost) { alert("Не хватает монет!"); return; }
  resetStats = { str: 1, agi: 1, intu: 1, end: 1 };
  resetLeft = 12 + player.totalEarned;
  renderResetDistribute();
  document.getElementById("resetOverlay").classList.remove("hidden");
}
function renderResetDistribute() {
  var block = document.getElementById("resetDistributeBlock");
  block.innerHTML = "";
  STAT_KEYS.forEach(function(k) {
    var row = document.createElement("div");
    row.className = "stat-row";
    var mb = document.createElement("button"); mb.className = "stat-btn"; mb.textContent = "−"; mb.disabled = (resetStats[k] <= 1);
    mb.onclick = function() { if (resetStats[k] > 1) { resetStats[k]--; resetLeft++; renderResetDistribute(); } };
    var pb = document.createElement("button"); pb.className = "stat-btn"; pb.textContent = "+"; pb.disabled = (resetLeft <= 0);
    pb.onclick = function() { if (resetLeft > 0) { resetStats[k]++; resetLeft--; renderResetDistribute(); } };
    var label = document.createElement("span"); label.textContent = STAT_NAMES[k] + ": ";
    var val = document.createElement("span"); val.className = "val"; val.textContent = resetStats[k];
    row.appendChild(label); row.appendChild(mb); row.appendChild(val); row.appendChild(pb);
    block.appendChild(row);
  });
  document.getElementById("resetPointsLeft").textContent = resetLeft;
  document.getElementById("resetConfirmBtn").disabled = (resetLeft > 0);
}
function confirmReset() {
  if(!guardCombatChange())return;
  if (resetLeft > 0) { alert("Распредели все очки!"); return; }
  var cost = getResetCost(player.resetCount);
  var isFree = player.resetCount < FREE_RESETS;
  if (!isFree) { if (player.money < cost) { alert("Не хватает монет!"); return; } player.money -= cost; }
  player.resetCount++;
  player.str = resetStats.str; player.agi = resetStats.agi; player.intu = resetStats.intu; player.end = resetStats.end + automaticEnd(player);
  validateLoadout();
  player.freePoints = 0;
  recalcMaxHp();
  player.hp = Math.min(player.hp, player.maxHp);
  save(); closeResetModalForce(); renderHome(); renderShop();
}
function closeResetModal(e) { if (e.target === document.getElementById("resetOverlay")) document.getElementById("resetOverlay").classList.add("hidden"); }
function closeResetModalForce() { document.getElementById("resetOverlay").classList.add("hidden"); }

var selectedAvatar = null, creatingSample = false;

function sampleHero() {
  if(enemy||!saveSessionActive())return;
  if (player && !confirm("Заменить текущего тестового персонажа?")) return;
  player=null;
  document.getElementById("nameInput").value="Лада";
  document.getElementById("genderInput").value="Ж";
  selectedAvatar=FEMALE_AVATARS[0];
  newStats={str:18,agi:12,intu:10,end:11};
  left=0;
  creatingSample=true;
  try{document.getElementById("createBtn").click();}finally{creatingSample=false;}
  player.level=5; player.exp=XP_TABLE[5][0]; player.totalEarned=calcTotalEarned(5,0);syncEndurance();
  player.money=1500; player.materials={t1:60,t2:30,t3:10};
  player.potions={};player.scrolls={scroll_1:5};
  var pool=SHOP_TABLE.filter(function(t){return checkRequirements(t).ok && checkMinLevel(t);});
  SLOTS.forEach(function(slot){
    var t=pool.filter(function(i){return i.slot===slot && (slot!=="weapon" || i.type==="axes");}).sort(function(a,b){return b.minLvl-a.minLvl;})[0];
    if(t) player.equipment[slot]=makeItemInstance(t.id);
  });
  ["knives","swords","clubs","axes","shield","chest","belt","helmet"].forEach(function(type){
    var t=pool.find(function(i){return i.type===type;});
    if(t)player.inventory.push(makeItemInstance(t.id));
  });
  recalcMaxHp(); player.hp=player.maxHp; save(); switchTab(requestedTab());
}
function openCreateModal() {
  if(enemy||!saveSessionActive())return;
  document.getElementById("createOverlay").classList.toggle("initial",!player);
  newStats = { str: 1, agi: 1, intu: 1, end: 1 };
  left = 12;
  selectedAvatar = null;
  document.getElementById("nameInput").value = "";
  document.getElementById("ageInput").value = "25";
  document.getElementById("genderInput").value = "М";
  renderCreateStats();
  renderCreateAvatars();
  document.getElementById("createOverlay").classList.remove("hidden");
}

function renderCreateAvatars() {
  var box = document.getElementById("avatarBlock");
  if (!box) return;
  var gender = document.getElementById("genderInput").value;
  var list = (gender === "Ж") ? FEMALE_AVATARS : MALE_AVATARS;
  if (list.indexOf(selectedAvatar) < 0) {
    selectedAvatar = list[0];
  }
  box.innerHTML = heroChoices(list,selectedAvatar,"selectAvatar");
}

function selectAvatar(url) {
  selectedAvatar = url;
  renderCreateAvatars();
}
function renderCreateStats() {
  var block = document.getElementById("statsBlock");
  block.innerHTML = "";
  STAT_KEYS.forEach(function(k) {
    var row = document.createElement("div");
    row.className = "stat-row";
    var mb = document.createElement("button"); mb.className = "stat-btn"; mb.textContent = "−"; mb.disabled = (newStats[k] <= 1);
    mb.onclick = function() { if (newStats[k] > 1) { newStats[k]--; left++; renderCreateStats(); } };
    var pb = document.createElement("button"); pb.className = "stat-btn"; pb.textContent = "+"; pb.disabled = (left <= 0);
    pb.onclick = function() { if (left > 0) { newStats[k]++; left--; renderCreateStats(); } };
    var label = document.createElement("span"); label.textContent = STAT_NAMES[k] + ": ";
    var val = document.createElement("span"); val.className = "val"; val.textContent = newStats[k];
    row.appendChild(label); row.appendChild(mb); row.appendChild(val); row.appendChild(pb);
    block.appendChild(row);
  });
  document.getElementById("pointsLeft").textContent = left;
}
document.getElementById("createBtn").onclick = function() {
  if(enemy||!saveSessionActive())return;
  var name = document.getElementById("nameInput").value.trim();
  var gender = document.getElementById("genderInput").value;
  var age = parseInt(document.getElementById("ageInput").value) || 25;
  if (age < 14) age = 14; if (age > 99) age = 99;
  if (!name) { alert("Введи имя."); return; }
  if (left > 0) { alert("Распредели все очки."); return; }
  if (player && player.name && !confirm("Удалить персонажа «" + player.name + "»?")) return;
  var choices = gender === "Ж" ? FEMALE_AVATARS : MALE_AVATARS;
  var chosenAvatar = choices.includes(selectedAvatar)?selectedAvatar:choices[0];
  player = {
    name: name, gender: gender, age: age,
    avatarUrl: chosenAvatar,
    str: newStats.str, agi: newStats.agi, intu: newStats.intu, end: newStats.end,
    level: 0, ap: 0, exp: 0, freePoints: 0, totalEarned: 0,
    money: 10, wins: 0, losses: 0,
    inventory: [], equipment: {},
    potions: {}, scrolls: {}, durability: {}, upgrades: {},
    questProgress: { kills: 0, buys: 0 }, questsClaimed: [],
    resetCount: 0, fatigue: 0, lastFatigueTick: Date.now(),
    lastHpRegen: Date.now(), lastDailyReward: 0,
    dailyProgress: { kills: 0, blocks: 0, dodges: 0, streak: 0 },
    dailyClaimed: [], lastDailyReset: todayKey(), dailyQuests: pickDailyQuests(0),
    battleHistory: [],
    workShift: null, workEndTime: 0,
    workHistory: []
  };
  player.maxHp = 50 + player.end * 6;
  player.hp = player.maxHp;
  ensureFields();
  var jump=creatingSample?requestedTab():"city"; save(); closeCreateModalForce();
  enemy = null; isDuel = false; skillState = null; combatState = { dodgeBoost: 0 };
  battleRecording = false; battleEvents = []; battleRounds = 0;
  renderBattleScreen(); renderHome();
  switchTab(jump);
  startFakeChat();
  if(!creatingSample)greetNewHero();
};
function closeCreateModal(e) { if (player && e.target === document.getElementById("createOverlay")) document.getElementById("createOverlay").classList.add("hidden"); }
function closeCreateModalForce() { if (!player) return; document.getElementById("createOverlay").classList.add("hidden"); }

function switchTab(tab,outside=false) {
  if(!saveSessionActive())return;
  if(typeof expedition!=="undefined"&&expedition.active()&&!enemy){tab="fight";outside=true;currentLocation="caves";}
  if(!enemy&&currentTab==='fight'&&tab!=='fight')arena13.clear();
  if(!enemy&&tab==='fight'&&!outside){
    if(currentTab!=='fight'||currentLocation!=='arena')arena13.clear(true);
    currentLocation='arena';
  }
  if(enemy&&tab!=="fight"){
    if(location.hash!=="#fight")history.replaceState(null,"","#fight");
    if(currentTab!=="fight")switchTab("fight",true);
    return;
  }
  if(tab==="equip"||tab==="inv")tab="bag";
  if (!player) return;
  document.querySelectorAll(".tab").forEach(function(x) { x.classList.toggle("active", x.dataset.tab === (["home","bag"].includes(tab)?tab:"city")); });
  if (tab !== currentTab && matchMedia('(max-width: 750px)').matches) window.scrollTo(0,0);
  if(tab==="tavern"&&currentTab!==tab)switchTavernTab("talk");
  if(tab==="quests"&&currentTab!==tab)switchQuestTab("story");
  if(tab==="bag"&&currentTab!==tab)switchBagTab("equipment");
  currentTab = tab;
  if(window.placeRail)window.placeRail();
  if(window.fitTown)window.fitTown();
  syncDock();
  if (location.hash !== "#"+tab) history.replaceState(null,"","#"+tab);
  updateFolio();
  document.querySelectorAll("#game > .panel").forEach(function(p) { p.classList.add("hidden"); });
  document.getElementById(tab).classList.remove("hidden");
  if(typeof heroJournal!=="undefined")heroJournal.visitTab(tab);
  renderTab();
  if(typeof livingCity!=="undefined")livingCity.renderAt(tab);
  if(tab==="city")renderCityIntroHint();
  if(tab==="hall")advanceCityIntro("hall");
  if(tab==="home")advanceCityIntro("home");
  if(tab==="bag")advanceCityIntro("bag");
  if(tab==="quests"&&!advanceCityIntro("castle"))advanceCityIntro("return");
  if(tab==="forge")advanceCityIntro("forge");
  if(tab==="fight"&&!enemy)advanceCityIntro(currentLocation==="arena"?"arena":"gates");
  renderMentorGuide();
  if(tab==="fight"&&currentLocation==="arena"&&!enemy)arena13.guide(true);
}
function switchQuestTab(tab) {
  currentQuestTab = tab;
  document.querySelectorAll(".quest-tab").forEach(function(t) {
    t.classList.toggle("active", t.dataset.questTab === tab);
    t.setAttribute("aria-pressed", String(t.dataset.questTab === tab));
  });
  ["story", "daily", "main", "location", "done"].forEach(function(k) {
    var p = document.getElementById("questTab_" + k);
    if (p) p.classList.toggle("hidden", k !== tab);
  });
}
function switchTavernTab(tab) {
  document.querySelectorAll("[data-tavern-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.tavernTab===tab)));
  document.querySelectorAll("[data-tavern-panel]").forEach(p=>p.hidden=p.dataset.tavernPanel!==tab);
}
function openTavernKitchen(){
  switchTab("tavern");
  if(currentTab==="tavern")switchTavernTab("kitchen");
}
function switchBagTab(tab) {
  document.querySelectorAll("[data-bag-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.bagTab===tab)));
  document.querySelectorAll("[data-bag-panel]").forEach(p=>p.hidden=p.dataset.bagPanel!==tab);
  if(currentTab==="bag"){
    renderBagSupplies();
    if(typeof renderFishBag==="function")renderFishBag();
    window.placeRail?.();
  }
}

function showPlayerCard() {
  if (!player) return;
  var tf = player.wins + player.losses;
  var wr = tf > 0 ? Math.round(player.wins / tf * 100) : 0;
  var isMax = player.level >= MAX_LEVEL;
  document.getElementById("modalAvatar").innerHTML = portrait(getPlayerAvatar());
  document.getElementById("modalName").textContent = player.name;
  var equipHtml = "";
  SLOTS.forEach(function(s) {
    var inst = player.equipment ? player.equipment[s] : null;
    var d = inst ? getTemplate(inst.id) : null;
    var durStr = "";
    if (d && inst) {
      var maxDur = getMaxDurability(d);
      var curDur = inst.dur !== undefined ? inst.dur : maxDur;
      var lv = inst.upg || 0;
      var cLv = inst.craft || 0;
      var crTxt = (s !== "weapon" && cLv > 0) ? " [Крафт +" + cLv + "/3]" : "";
      durStr = " [" + curDur + "/" + maxDur + "]" + (lv > 0 ? " +" + lv : "") + crTxt;
    }
    equipHtml += "<div class='modal-equip-item'>" + handLabel(s,d) + ": " + (d ? "<span>" + d.name + "</span>" + durStr : "<span style='color:#555'>пусто</span>") + "</div>";
  });
  var cs = getFullCombatStats();
  var fl = getFatigueLevel();

  var w = getEquippedWeapon();
  var wr = getWeaponRange(player);
  document.getElementById("modalStats").innerHTML =
    "<div class='modal-stat'><span class='label'>Пол</span><span class='value'>" + (player.gender === "Ж" ? "👩" : "👨") + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Возраст</span><span class='value'>" + player.age + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Уровень</span><span class='value" + (isMax ? " max-level" : "") + "'>" + player.level + " · ап " + player.ap + (isMax ? " MAX" : "") + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Билд</span><span class='value'>" + styleName() + "</span></div>" +
    "<div class='modal-stat'><span class='label'>HP</span><span class='value'>" + player.hp + " / " + player.maxHp + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Усталость</span><span class='value'>" + fl.emoji + " " + fl.name + " (" + player.fatigue + "%)</span></div>" +
    "<div class='modal-stat'><span class='label'>Оружие</span><span class='value'>" + (w ? wr.min + "-" + wr.max + ((getTemplate(w.id) || {}).twoHand ? " (2Р)" : "") : "кулаки 3-5") + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Свободные очки</span><span class='value'>" + player.freePoints + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Сила</span><span class='value'>" + player.str + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Ловкость</span><span class='value'>" + player.agi + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Интуиция</span><span class='value'>" + player.intu + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Выносливость</span><span class='value'>" + player.end + "</span></div>" +
    "<div class='modal-stat'><span class='label'>💥 Крит</span><span class='value' style='color:#205678'>" + cs.critText + "% (x" + cs.critMult.toFixed(2) + ")</span></div>" +
    "<div class='modal-stat'><span class='label'>🎯 Бонус урона</span><span class='value' style='color:#205678'>+" + cs.dmgBonus + "</span></div>" +
    "<div class='modal-stat'><span class='label'>🗡️ Пробитие брони</span><span class='value' style='color:#904311'>" + cs.armorPierce + "%</span></div>" +
    "<div class='modal-stat'><span class='label'>🛡 Парирование</span><span class='value' style='color:#16604d'>" + cs.parry + "%</span></div>" +
    "<div class='modal-stat'><span class='label'>🔰 Снижение урона</span><span class='value'>−" + cs.dmgReduction + "</span></div>" +
    "<div class='modal-stat'><span class='label'>💨 Уворот</span><span class='value' style='color:#16604d'>" + cs.dodge.toFixed(1) + "%</span></div>" +
    "<div class='modal-stat'><span class='label'>⚡ Контрудар</span><span class='value' style='color:#734574'>" + cs.counter.toFixed(1) + "%</span></div>" +
    "<div class='modal-stat'><span class='label'>🛡 Блок крита</span><span class='value'>" + cs.block.toFixed(1) + "%</span></div>" +
    "<div class='modal-stat'><span class='label'>Побед / Поражений</span><span class='value'>" + player.wins + " / " + player.losses + " (" + wr + "%)</span></div>" +
    "<div class='modal-stat'><span class='label'>Монеты</span><span class='value' style='color:#862d19'>" + player.money + "</span></div>";
  var za = cs.zoneArmor || { head: 0, chest: 0, belly: 0, belt: 0, legs: 0 };
  const armorLabel=n=>Number(n.toFixed(2)).toLocaleString("ru-RU");
  var zoneHtml = "<div class='modal-section'><div class='modal-section-title'>🛡 Зонная броня</div>" +
    "<div class='modal-stat'><span class='label'>Голова</span><span class='value'>−" + armorLabel(za.head) + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Грудь</span><span class='value'>−" + armorLabel(za.chest) + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Живот</span><span class='value'>−" + armorLabel(za.belly) + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Пояс</span><span class='value'>−" + armorLabel(za.belt) + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Ноги</span><span class='value'>−" + armorLabel(za.legs) + "</span></div>" +
    "</div>";
  document.getElementById("modalEquipSection").innerHTML = "<div class='modal-section'><div class='modal-section-title'>Экипировка (13 слотов)</div>" + equipHtml + "</div>" + zoneHtml;
  document.getElementById("modalOverlay").classList.remove("hidden");
}
  // === НОВАЯ ФУНКЦИЯ: ПОКАЗАТЬ СПИСОК ЭКИПИРОВКИ ===
function showEquipList() {
  if (!player) return;
  
  var content = document.getElementById("equipListContent");
  var html = "";
  var hasItems = false;

  // Перебираем все возможные слоты
  SLOTS.forEach(function(slotKey) {
    var inst = player.equipment[slotKey];
    if (!inst) return; // Если слот пустой — пропускаем
    
    hasItems = true;
    var itemData = getTemplate(inst.id); // Получаем полные данные предмета
    if (!itemData) return;

    // Формируем строку статуса прочности и улучшений
    var statusStr = "";
    var maxDur = getMaxDurability(itemData);
    var curDur = inst.dur !== undefined ? inst.dur : maxDur;
    
    if (curDur <= 0) {
      statusStr += " <span style='color:#a92b1c'>[СЛОМАНО]</span>";
    } else if (curDur < maxDur * 0.3) {
      statusStr += " <span style='color:#205678'>[" + curDur + "/" + maxDur + "]</span>";
    } else {
      statusStr += " <span style='color:#16604d'>[" + curDur + "/" + maxDur + "]</span>";
    }

    // Улучшения (+N заточки или крафта)
    var upgradeStr = "";
    if (isWeapon(itemData) && inst.upg > 0) {
      upgradeStr = " <span class='upg' style='color:#734574'>+" + inst.upg + "</span>";
    } else if (slotKey !== "weapon" && inst.craft > 0) {
      upgradeStr = " <span class='upg' style='color:#734574'>[Крафт +" + inst.craft + "/3]</span>";
    }

    // Характеристики (бонусы)
    var statsHtml = bonusText(itemData.bonus); // Используем твою существующую функцию!
    
    // Специфика для оружия (урон)
    if (itemData.slot === "weapon") {
       statsHtml = "Урон: " + itemData.dmgMin + "-" + itemData.dmgMax + 
                   (statsHtml !== "—" ? " · " + statsHtml : "");
    }

    html += "<div class='equip-list-item'>" +
              "<div class='equip-slot-name'>" + handLabel(slotKey,itemData) + "</div>" +
              "<div class='equip-item-info'>" +
                "<div class='equip-item-name'>" + itemData.name + upgradeStr + statusStr + "</div>" +
                "<div class='equip-item-stats'>" + statsHtml + "</div>" +
              "</div>" +
            "</div>";
  });

  if (!hasItems) {
    html = "<div class='equip-empty-msg'>Персонаж голый!<br>Загляни в магазин.</div>";
  }

  content.innerHTML = html;
  document.getElementById("equipListOverlay").classList.remove("hidden");
}

function closeEquipList(e) {
  if (e.target === document.getElementById("equipListOverlay")) {
    document.getElementById("equipListOverlay").classList.add("hidden");
  }
}

function closeEquipListForce() {
  document.getElementById("equipListOverlay").classList.add("hidden");
}
function showEnemyCard() {
  if(enemy&&(isDuel||exchanges.active))return openVisitor(enemy.name);
  if (!enemy) return;
  var age = ENEMY_AGES[enemy.name] || 25;
  var gender = ENEMY_GENDERS[enemy.name] || "М";
  document.getElementById("modalAvatar").innerHTML = portrait(getBotAvatar(enemy.name, gender));
  document.getElementById("modalName").textContent = enemy.name;
  var statsHtml =
    "<div class='modal-stat'><span class='label'>Пол</span><span class='value'>" + (gender === "Ж" ? "👩" : "👨") + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Возраст</span><span class='value'>" + age + "</span></div>" +
    "<div class='modal-stat'><span class='label'>HP</span><span class='value'>" + Math.max(0, enemy.hp) + "/" + enemy.maxHp + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Урон</span><span class='value'>" + (enemy.dmgMin || 1) + "-" + (enemy.dmgMax || 2) + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Сила</span><span class='value'>" + enemy.str + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Ловкость</span><span class='value'>" + enemy.agi + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Интуиция</span><span class='value'>" + enemy.intu + "</span></div>" +
    "<div class='modal-stat'><span class='label'>Выносливость</span><span class='value'>" + enemy.end + "</span></div>";
  if (isDuel) statsHtml += "<div class='modal-stat'><span class='label'>Тип</span><span class='value' style='color:#734574'>⚔ Дуэль (статы ×" + DUEL_STAT_MULT + ")</span></div>";
  if (skillState) {
    var bn = { crit: "🗡️ Крит", dodge: "🏃 Ловкач", tank: "🛡️ Танк" };
    statsHtml += "<div class='modal-stat'><span class='label'>Билд</span><span class='value'>" + styleName(enemy) + "</span></div>";
  }
  document.getElementById("modalStats").innerHTML = statsHtml;
  document.getElementById("modalEquipSection").innerHTML = "";
  document.getElementById("modalOverlay").classList.remove("hidden");
}
function closeModal(e) { if (e.target === document.getElementById("modalOverlay")) document.getElementById("modalOverlay").classList.add("hidden"); }
function closeModalForce() { document.getElementById("modalOverlay").classList.add("hidden"); }
document.getElementById("pSide").onclick = function() { showPlayerCard(); };
document.getElementById("eSide").onclick = function() { showEnemyCard(); };

document.querySelectorAll(".tab,.shop-tab,.quest-tab").forEach(function(t) {
  t.setAttribute("role","button"); t.tabIndex=0;
  t.onkeydown=function(e){ if(e.key==="Enter" || e.key===" "){ e.preventDefault(); t.click(); } };
});
document.querySelectorAll(".tab").forEach(function(t) { t.onclick = function() { switchTab(t.dataset.tab); }; });
document.querySelectorAll(".shop-tab").forEach(function(t) { t.onclick = function() { switchShopTab(t.dataset.shopTab); }; });
function renderTab() {
  if (!player) return;
  if (currentTab === "home") renderHome();
  if (currentTab === "hall") window.renderHall?.();
  if (currentTab === "carpenter") renderCarpenter();
  if (currentTab === "residence") renderResidence();
  if (isGatheringTab()) renderGathering();
  if (currentTab === "fight") renderBattleScreen();
  if(currentTab==="bag"){renderEquip();renderInv();}
  if (currentTab === "forge") renderForge();
  if (currentTab === "shop") renderShop();
  if (currentTab === "quests") renderQuests();
  if (currentTab === "online") renderOnline();
  if (currentTab === "leaderboard") renderLeaderboard();
  if(typeof renderFishUI==="function")renderFishUI(currentTab);
  if(typeof heroJournal!=="undefined")heroJournal.render(currentTab);
}

