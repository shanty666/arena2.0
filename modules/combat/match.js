"use strict";
function startBattleLog() {
  combatState.damage=[0,0];combatState.firstCoins=player.money;
  document.getElementById("log").innerHTML = "";
  battleEvents = [];
  battleRounds = 0;
  battleRecording = true;
}
document.getElementById("newEnemyBtn").onclick = function() {
  if(enemy||!document.getElementById("pvpSearchOverlay").classList.contains("hidden"))return;
  if (!player) return;
  var loc = LOCATIONS.find(function(l) { return l.id === currentLocation; });

  if (loc && loc.isBoss) {
    var cfg = getBossConfig(loc.id);
    if (!cfg) return;
    var cdUntil = (player.bossCooldowns && player.bossCooldowns[loc.id]) || 0;
    var left = cdUntil - Date.now();
    if (left > 0) {
      var h = Math.floor(left / 3600000), m = Math.floor((left % 3600000) / 60000);
      alert(cfg.name + " ещё восстанавливает силы! Осталось: " + h + "ч " + m + "м");
      return;
    }
    if (player.hp <= 0) { player.hp = Math.max(1, Math.floor(player.maxHp * 0.3)); save(); }
    enemy = makeBossEnemy();
    if (!enemy) return;
    isDuel = false;
    combatState = { dodgeBoost: 0 };
    initSkillState(); skillState.selectedSkill = null;
    startBattleLog();
    resetTurnDeadline();
    addLog("<span class='legendary'>👑 " + cfg.name + " выходит на бой! (архетип: " + enemy.archetype + ")</span>", "sys");
    attackZones = []; blockZones = [];
    renderBattleScreen();
    return;
  }

  if (player.hp <= 0) { player.hp = Math.max(1, Math.floor(player.maxHp * 0.3)); save(); }
  arena13.prepare();
  enemy = makeEnemy(); isDuel = false; combatState = { dodgeBoost: 0 };
  initSkillState(); skillState.selectedSkill = null;
  startBattleLog();
  arena13.teams();
  arena13.startPairs();
  resetTurnDeadline();
  var bn = { crit: "Крит", dodge: "Ловкач", tank: "Танк" };
  addLog((enemy.isElite ? "⭐ <span class='rare'>ЭЛИТА! </span>" : "") + "На арену выходит " + fighterName(enemy) + " (билд: " + bn[skillState.eBuild] + ").", "sys");
  attackZones = []; blockZones = [];
  renderBattleScreen();
};
document.getElementById("duelBtn").onclick = function() {
  if (!player) return;
  if (enemy) return;
  if (player.hp <= 0) { player.hp = Math.max(1, Math.floor(player.maxHp * 0.3)); save(); }

  // кулдаун
  var cd = (player.pvpLastFight || 0) + PVP_COOLDOWN_MS - Date.now();
  if (cd > 0) {
    var sec = Math.ceil(cd / 1000);
    alert("Кулдаун PvP: ещё " + sec + " сек.");
    return;
  }

  // показать оверлей поиска
  document.getElementById("pvpSearchOverlay").classList.remove("hidden");
  document.getElementById("pvpSearchStatus").textContent = "Сканируем арену...";

  // через 2-5 сек — нашли соперника
  var searchTime = PVP_SEARCH_MIN_MS + Math.random() * (PVP_SEARCH_MAX_MS - PVP_SEARCH_MIN_MS);
  setTimeout(function() {
    if (document.getElementById("pvpSearchOverlay").classList.contains("hidden")) return; // отменили

    enemy = makePvPEnemy();
    var status = document.getElementById("pvpSearchStatus");

    if (enemy.isHigherLevel) {
      status.innerHTML = "Соперник <b>" + esc(enemy.name) + "</b> получил запрос на бой.<br>" +
        "<span style='color:#205678'>Ждём ответа: <b id='pvpWaitSeconds'>20</b> сек.</span>";
      var waitLeft = 20;
      var tickTimer = setInterval(function() {
        waitLeft--;
        var el = document.getElementById("pvpWaitSeconds");
        if (el) el.textContent = waitLeft;
        if (waitLeft <= 0) clearInterval(tickTimer);
      }, 1000);

      // Соперник отвечает через 3-15 секунд
      var respondTime = 3000 + Math.random() * 12000;
      setTimeout(function() {
        clearInterval(tickTimer);
        if (document.getElementById("pvpSearchOverlay").classList.contains("hidden")) return;
        var roll = Math.random();
        if (roll < 0.70) {
          status.innerHTML = "<span style='color:#16604d'>Соперник принял бой!</span>";
          setTimeout(function(){if(!document.getElementById("pvpSearchOverlay").classList.contains("hidden"))startPvPFight()}, 700);
        } else if (roll < 0.90) {
          status.innerHTML = "<span style='color:#205678'>Соперник отказался от боя.</span><br>" +
            "<span style='color:#725333;font-size:12px'>Можно искать нового</span>";
          setTimeout(function() {
            if (document.getElementById("pvpSearchOverlay").classList.contains("hidden")) return;
            cancelPvpSearchForce();
            setTimeout(function() { alert("Соперник отказался. Нажми PvP, чтобы найти нового."); }, 200);
          }, 1500);
        } else {
          status.innerHTML = "<span style='color:#205678'>Соперник не ответил (таймаут).</span><br>" +
            "<span style='color:#725333;font-size:12px'>Можно искать нового</span>";
          setTimeout(function() {
            if (document.getElementById("pvpSearchOverlay").classList.contains("hidden")) return;
            cancelPvpSearchForce();
            setTimeout(function() { alert("Соперник не ответил. Нажми PvP, чтобы найти нового."); }, 200);
          }, 1500);
        }
      }, respondTime);
    } else {
      // равный уровень — сразу в бой
      status.textContent = "Найден соперник: " + enemy.name;
      setTimeout(function(){if(!document.getElementById("pvpSearchOverlay").classList.contains("hidden"))startPvPFight()}, 500);
    }
  }, searchTime);
};

function startPvPFight() {
  document.getElementById("pvpSearchOverlay").classList.add("hidden");
  if (!enemy) return;
  arena13.duel();
  isDuel = true;
  combatState = { dodgeBoost: 0, punishNextHit: 1 };
  initSkillState(); skillState.selectedSkill = null;
  startBattleLog();
  resetTurnDeadline();
  addLog("<span class='duel-log'>⚔ PVP! " + fighterName(enemy) + " (уровень " + enemy.level + "). Награда ×" + PVP_REWARD_MULT + "!</span>", "sys");
  attackZones = []; blockZones = [];
  renderBattleScreen();
}

function cancelPvpSearch(e) {
  if (e && e.target !== document.getElementById("pvpSearchOverlay")) return;
  cancelPvpSearchForce();
}
function cancelPvpSearchForce() {
  document.getElementById("pvpSearchOverlay").classList.add("hidden");
  enemy = null;
}
document.getElementById("fightBtn").onclick = function() {
  if(exchanges.active)return exchanges.submit();
  if (!enemy || enemy.hp <= 0 || player.hp <= 0) return;
  battleRounds++;
  var skillType = "none";
  if (skillState && skillState.selectedSkill !== null) {
    skillType = applySelectedSkill();
    renderBattleScreen();
    if (enemy === null) return;
    if (enemy.hp <= 0) { victory(); return; }
    if (player.hp <= 0) { defeat(); return; }
  }
  if (skillType !== "instant") {
    if (skillState && skillState.pStun) { skillState.pStun = false; addLog("😵 <span class='dmg'>Ты оглушён! Пропускаешь ход!</span>", "dmg"); }
    else {
      playerAttack();
      if (finishIfDead()) return;
      renderBattleScreen();
    }
  }
  if (skillState && skillState.eStun) { skillState.eStun = false; addLog("😵 <span class='heal'>Враг оглушён! Пропускает ход!</span>", "heal"); }
  else {
    tryEnemySkill();
    if (finishIfDead()) return;

    enemyAttack(blockZones);
    if (finishIfDead()) return;
    renderBattleScreen();

  }
  if (skillState) {
    if (skillState.pFx.shadow > 0) skillState.pFx.shadow--;
    if (skillState.eFx.shadow > 0) skillState.eFx.shadow--;
    skillState.pFx.rush = false;
    skillState.pFx.series = false;
    skillState.eFx.rush = false;
    skillState.eFx.series = false;
  }
  if(arena13.advance())return;
  attackZones = []; blockZones = [];
  resetTurnDeadline();
  renderBattleScreen();
  save();
};
