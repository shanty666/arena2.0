"use strict";
function renderHome() {
  updateFolio();
  if(window.passport)window.passport();else document.getElementById("portrait").innerHTML=portrait(getPlayerAvatar())+"<button onclick='showPlayerCard()'>Карточка бойца</button>";
  checkDailyReset();
  var isMax = player.level >= MAX_LEVEL;
  var base = XP_TABLE[player.level][player.ap];
  var next = nextThreshold();
  var xpPct = isMax ? 100 : Math.min(100, Math.floor((player.exp - base) / Math.max(1, next - base) * 100));
  var isLastAp = !isMax && player.ap + 1 >= XP_TABLE[player.level].length;
  var leftXp = isMax ? 0 : Math.max(0, next - player.exp);
  var lvlText = isMax
    ? "<span class='max-level'>⭐ Уровень " + player.level + " (MAX) ⭐</span>"
    : "Уровень " + player.level + " · ап " + player.ap + "/" + (XP_TABLE[player.level].length - 1) + " | " + (isLastAp ? "до уровня" : "до апа") + ": " + leftXp.toLocaleString() + " XP";
  var html = "<div class='hero-name'>" + esc(player.name) + " <small> · " + styleName() + "</small></div>" +
    "<p>"+lvlText+"</p><div class='xpbar'><div style='width:"+xpPct+"%'></div></div>"+
    "<p>Здоровье <b>"+player.hp+" / "+player.maxHp+"</b></p>"+
    "<div class='attributes'>"+STAT_KEYS.map(function(k){return "<span>"+STAT_NAMES[k]+" <b>"+player[k]+"</b></span>";}).join("")+"</div>"+
    "<div class='quick'><button onclick='switchTab(&quot;fight&quot;)'>Выйти на арену</button> <button onclick='switchTab(&quot;shop&quot;)'>В магазин</button></div>";
  document.getElementById("homeInfo").innerHTML = html;

  var ps = document.getElementById("pointsSection");
  var ph = "<div class='points-panel'><h3>✨ Свободные очки характеристик: " + player.freePoints + "</h3>";
  if (player.freePoints > 0) {
    ph += "<div class='reset-info'>Получены за апы и уровни. Распредели вручную!</div>";
    STAT_KEYS.forEach(function(k) {
      ph += "<div class='stat-row'><span style='width:110px;'>" + STAT_NAMES[k] + ": <b>" + player[k] + "</b></span><button class='stat-btn' onclick='spendPoint(\"" + k + "\")'>+</button></div>";
    });
  } else {
    ph += "<div class='reset-info'>Нет свободных очков. Получай новые при повышении уровня или апа.</div>";
  }
  ph += "</div>";
  ps.innerHTML = player.freePoints ? ph : "";

  renderWorkSection();

  var cs = getFullCombatStats();
  var w = getEquippedWeapon();
  document.getElementById("combatStatsSection").innerHTML =
    "<div style='background:#fff4da;border:1px solid #be965c;padding:12px;margin-top:10px;border-radius:4px;'>" +
    "<div style='color:#862d19;font-weight:bold;margin-bottom:8px;'>⚔ Боевые показатели</div>" +
    "<div class='combat-stats-grid'>" +
    "<span class='cs-label'>Урон:</span><span class='cs-val'>" + cs.damageText + (w && (getTemplate(w.id) || {}).twoHand ? " (2Р)" : "") + "</span>" +
    "<span class='cs-label'>💥 Крит:</span><span class='cs-val' style='color:#205678'>" + cs.critText + "% (x" + cs.critMult.toFixed(2) + ")</span>" +
    "<span class='cs-label'>💨 Уворот:</span><span class='cs-val' style='color:#16604d'>" + cs.dodge.toFixed(1) + "%</span>" +
    "<span class='cs-label'>⚡ Контрудар:</span><span class='cs-val' style='color:#734574'>" + cs.counter.toFixed(1) + "%</span>" +
    "<span class='cs-label'>🛡 Блок крита:</span><span class='cs-val'>" + cs.block.toFixed(1) + "%</span>" +
    "<span class='cs-label'>🔰 Анти-крит:</span><span class='cs-val'>" + cs.antiCrit.toFixed(1) + "%</span>" +
    "<span class='cs-label'>🎯 Анти-уворот:</span><span class='cs-val'>" + cs.antiDodge.toFixed(1) + "%</span>" +
    "<span class='cs-label'>🗡️ Пробитие блока:</span><span class='cs-val' style='color:#904311'>" + cs.armorPierce + "%</span>" +
    "<span class='cs-label'>🛡 Парирование:</span><span class='cs-val' style='color:#16604d'>" + cs.parry + "%</span>" +
    "<span class='cs-label'>🎯 Бонус урона:</span><span class='cs-val' style='color:#205678'>+" + cs.dmgBonus + "</span>" +
    "<span class='cs-label'>🔰 Снижение урона:</span><span class='cs-val'>−" + cs.dmgReduction + "</span>" +
    "<span class='cs-label'>Зон блока:</span><span class='cs-val'>" + maxBlockZones() + (hasShield() ? " (🛡)" : "") + "</span>" +
    "</div></div>";

  renderPotionSection();
  renderWorkshop(); renderHealSection(); renderFatigueSection(); renderResetSection(); renderDailyReward();
  document.getElementById("homeButtons").innerHTML =
    "<button onclick='showXpTable()'>📊 Таблица опыта</button>" +
    "<button onclick='showHistory()'>📜 История боёв</button>" +
    "<button onclick='openCreateModal()' style='background:#5a1a1a;border-color:#a5281e;color:#205678;'>Новый персонаж</button>";
  updateQuestBadge();
}

function renderWorkSection() {
  var section = document.getElementById("workSection");
  if (!section) return;
  if (typeof fishingActive==="function"&&fishingActive()) {section.innerHTML="<div class='work-panel'><h3>Работа</h3><p>Герой ловит рыбу. Смену можно начать после заброса.</p></div>";return;}
  if (gatheringActive()) { section.innerHTML="<div class='work-panel'><h3>Работа</h3><p>Герой собирает ресурсы: "+gatherCountdown()+". Смену можно начать после сбора.</p></div>"; return; }
  if (!player.workShift && player.level < WORK_MIN_LEVEL) {
    section.innerHTML = "<div class='work-panel'><h3>💼 Работа (пассивный доход)</h3><div class='reset-info'>🔒 Работа доступна с " + WORK_MIN_LEVEL + "-го уровня.</div></div>";
    return;
  }
  var timeLeft = getWorkTimeLeft();
  const quota = getWorkQuota();
  var isWorking = player.workShift !== null;
  var isReady = isWorking && timeLeft <= 0;
  var shiftNames = { short: "4 часа", medium: "6 часов", long: "8 часов" };
  var html = "<div class='work-panel'><h3>💼 Работа (пассивный доход)</h3>" +
    "<div class='reset-info'>Доступно работы: <b>" + quota.remaining + " из 8 ч</b> за 24 часа.</div>";
  if (isWorking) {
    html += "<div class='reset-info'>Текущая смена: <b>" + shiftNames[player.workShift] + "</b></div>";
    if (isReady) {
      html += "<div class='work-timer'>✅ Смена завершена!</div>";
      html += "<button class='work-collect-btn' onclick='collectWork()'>💰 Забрать награду</button>";
    } else {
      html += "<div class='work-timer'>⏳ Осталось: " + formatWorkTime(timeLeft) + "</div>";
    }
  } else {
    html += quota.remaining < 4
      ? "<div class='reset-info'>Следующая смена через " + formatWorkTime(quota.nextIn) + ".</div>"
      : "<div class='reset-info'>Выбери смену в пределах оставшихся часов.</div>";
    html += "<div style='margin-top:10px;'>";
    ["short", "medium", "long"].forEach(function(type) {
      html += "<button class='work-shift-btn' onclick='startWork(\"" + type + "\")'" + (WORK_HOURS[type] > quota.remaining ? " disabled" : "") + ">" + shiftNames[type] + " (" + workRewardText(type) + " монет)</button>";
    });
    html += "</div>";
  }
  html += "</div>";
  section.innerHTML = html;
}

function renderPotionSection() {
  var section = document.getElementById("potionSection");
  var owned = POTIONS.filter(function(p) { return (player.potions && player.potions[p.id]) > 0; });
  if (owned.length === 0) { section.innerHTML = ""; return; }
  var html = "<div class='potion-panel'><h3>🧪 Зелья (только вне боя)</h3>";
  owned.forEach(function(p) {
    html += "<div class='stat-row'><span>" + p.icon + " " + p.name + " ×" + player.potions[p.id] + " <span style='color:#725333;font-size:12px'>(" + p.desc + ")</span></span><button onclick='usePotion(\"" + p.id + "\")'"+(player.hp>=player.maxHp?" disabled":"")+">Выпить</button></div>";
  });
  html += "</div>";
  section.innerHTML = html;
}
function renderForge() {
  var matBox = document.getElementById("forgeMaterials");
  matBox.innerHTML = "🟫 Грубый материал: <b style='color:#422710'>" + player.materials.t1 + "</b> &nbsp; 🔷 Редкий материал: <b style='color:#422710'>" + player.materials.t2 + "</b> &nbsp; 💎 Легендарный остаток: <b style='color:#422710'>" + player.materials.t3 + "</b>";

  var list = document.getElementById("forgeList");
  list.innerHTML = "";
  var hasAny = false;

  SLOTS.forEach(function(s) {
    if (player.equipment[s] && isWeapon(getTemplate(player.equipment[s].id))) return;
    var inst = player.equipment[s];
    if (!inst) return;
    hasAny = true;
    var item = getTemplate(inst.id);
    if (!item) return;

    var curLv = inst.craft || 0;
    var div = document.createElement("div");
    div.className = "item"; div.dataset.slot=s;
    var html = "<div><b>" + item.name + "</b> <span style='color:#862d19;font-weight:bold'>[Крафт +" + curLv + "/3]</span>";
    html += "<div class='meta'>" + bonusText(item.bonus) + "</div>";

    if (curLv >= 3) {
      html += "<div style='color:#16604d;font-size:12px;margin-top:4px;'>✨ Максимальный крафт достигнут!</div>";
      html += "</div><div></div>";
    } else {
      var recipe = CRAFT_RECIPES[curLv];
      var okT1 = player.materials.t1 >= recipe.t1;
      var okT2 = player.materials.t2 >= recipe.t2;
      var okT3 = player.materials.t3 >= recipe.t3;
      var okMoney = player.money >= recipe.cost;
      var canCraft = okT1 && okT2 && okT3 && okMoney;

      html += "<div style='font-size:12px;margin-top:6px;'>Следующий уровень: +" + recipe.lv + " (" + (item.ranges ? "броня ×" + (1 + recipe.armorMult).toFixed(2) + ", " : "") + "бонусы ×" + (1 + recipe.mult).toFixed(2) + ")</div>";
      if(!craftStepChanges(inst,s))html += "<p class='meta'>На этой ступени характеристики пока не изменятся из-за округления.</p>";
      html += "<div style='font-size:12px;'>Нужно: ";
      if (recipe.t1 > 0) html += "🟫 <span style='color:" + (okT1 ? "#16604d" : "#983412") + "'>" + player.materials.t1 + "/" + recipe.t1 + "</span> ";
      if (recipe.t2 > 0) html += "🔷 <span style='color:" + (okT2 ? "#16604d" : "#983412") + "'>" + player.materials.t2 + "/" + recipe.t2 + "</span> ";
      if (recipe.t3 > 0) html += "💎 <span style='color:" + (okT3 ? "#16604d" : "#983412") + "'>" + player.materials.t3 + "/" + recipe.t3 + "</span> ";
      html += "💰 <span style='color:" + (okMoney ? "#16604d" : "#983412") + "'>" + player.money + "/" + recipe.cost + "</span></div>";
      html += "</div><div><button onclick='craftUpgrade(\"" + s + "\")'" + (canCraft ? "" : " disabled") + ">Улучшить</button></div>";
    }

    div.innerHTML = html;
    div.insertAdjacentHTML("afterbegin",gearImage(item));
    list.appendChild(div);
  });

  if (!hasAny) {
    list.innerHTML = "<p style='color:#725333;font-size:13px;'>Надень броню или щит, чтобы улучшать их здесь.</p>";
  }
}
function renderWorkshop() {
  var section = document.getElementById("workshopSection");
  var hasItems = false;
  var html = "";
  var totalCost = getTotalRepairCost();
  SLOTS.forEach(function(s) {
    var inst = player.equipment[s];
    if (!inst) return;
    hasItems = true;
    var d = getTemplate(inst.id);
    if (!d) return;
    var maxDur = getMaxDurability(d);
    var curDur = inst.dur !== undefined ? inst.dur : maxDur;
    var lv = inst.upg || 0;
    var cost = getRepairCost(s);
    var broken = curDur <= 0;
    html += "<div class='workshop-item" + (broken ? " broken" : "") + "'><div><span class='w-name " + (broken ? "dur-broken" : "") + "'>" + d.name + (lv > 0 ? " <span class='upg'>+" + lv + "</span>" : "") + "</span> <span class='w-dur " + durColor(curDur, maxDur) + "'>" + (broken ? "💔 СЛОМАНО" : "[" + curDur + "/" + maxDur + "]") + "</span></div><div>" + (cost > 0 ? "<button onclick='repairItem(\"" + s + "\")'>🔧 Починить " + cost + "💰</button>" : "<span style='color:#16604d;font-size:12px'>✅ Цел</span>") + "</div></div>";
  });
  if (!hasItems) html += "<p style='color:#725333;font-size:13px;'>Надень снаряжение, чтобы видеть его состояние.</p>";
  if (totalCost > 0) html += "<button class='repair-all-btn' onclick='repairAll()'" + (player.money < totalCost ? " disabled" : "") + ">🔧 Починить всё: " + totalCost + " монет</button>";
  var summary = totalCost > 0 ? "Нужен ремонт · " + totalCost + " монет" : hasItems ? "Всё исправно" : "Нет экипировки";
  section.innerHTML = "<details class='workshop-panel'" + (totalCost > 0 ? " open" : "") + "><summary>🔧 Мастерская · " + summary + "</summary>" + html + "</details>";
}
function renderHealSection() {
  var missing = player.maxHp - player.hp;
  if (missing <= 0) { document.getElementById("healSection").innerHTML = ""; return; }
  var cost = missing * 2;
  document.getElementById("healSection").innerHTML = "<div class='heal-panel'><h3>⚕️ Целитель</h3><div class='reset-info'>Мгновенное лечение: <b>" + missing + " HP</b></div><div class='reset-cost'>Стоимость: <span class='paid'>" + cost + " монет</span></div><button onclick='healAtDoctor()'" + (player.money >= cost ? "" : " disabled") + ">Вылечиться полностью</button></div>";
}
function healAtDoctor() {
  if(!guardCombatChange())return;
  var missing = player.maxHp - player.hp;
  if (missing <= 0) return;
  var cost = missing * 2;
  if (player.money < cost) { alert("Не хватает монет!"); return; }
  player.money -= cost; player.hp = player.maxHp;
  addLog("<span class='heal'>⚕️ Целитель вылечил тебя полностью (-" + cost + " монет).</span>", "heal");
  player.dailyProgress.heals = (player.dailyProgress.heals || 0) + 1;
  save(); renderHome(); renderBattleScreen();
}
function renderFatigueSection() {
  var pct = Math.floor(player.fatigue / FATIGUE_MAX * 100);
  var fl = getFatigueLevel();
  var color = fl.emoji === "🟢" ? "#16604d" : (fl.emoji === "🟡" ? "#983412" : "#a92b1c");
  var warn = fl.expMult < 1
    ? "<div class='reset-info' style='color:" + color + "'>" + fl.emoji + " <b>" + fl.name + "</b> — штрафы: опыт ×" + fl.expMult + ", монеты ×" + fl.goldMult + ", урон ×" + fl.dmgMult + "</div>"
    : "<div class='reset-info' style='color:#16604d'>🟢 Персонаж в отличной форме!</div>";
  document.getElementById("fatigueSection").innerHTML = "<div class='fatigue-panel'><h3>😴 Усталость: " + pct + "% " + fl.emoji + " " + fl.name + "</h3><div class='fatigue-bar'><div style='width:" + pct + "%;background:" + color + "'></div></div>" + warn + "<div class='reset-info'>Восстановление: −1% каждую минуту простоя.</div></div>";
}
function renderDailyReward() {
  var section = document.getElementById("dailyRewardSection");
  if (canClaimDailyReward()) {
    var reward = getDailyReward(player.level);
    section.innerHTML = "<div class='daily-reward'>🎁 <b>Ежедневная награда готова!</b> " + reward + " монет <button onclick='claimDailyReward()' style='margin-left:10px;background:#eed7a9;border-color:#16604d;color:#16604d'>Забрать</button></div>";
  } else section.innerHTML = "";
}

