"use strict";
function startBattleLog() {
  combatState.damage=[0,0];combatState.firstCoins=player.money;
  combatState.xp=new Map();combatState.xpPower=battlePower(player);
  document.getElementById("log").innerHTML = "";
  battleEvents = [];
  battleRounds = 0;
  battleRecording = true;
}
function noOpponentFound() {
  cancelPvpSearchForce();
  arena13.end();
  renderBattleScreen();
  alert("Подходящего соперника пока нет. Попробуй другую заявку.");
}
function startLocationBattle(storyTarget=null,expeditionToken=null) {
  if(!saveSessionActive())return false;
  if(expeditionToken===null&&typeof expedition!=="undefined"&&expedition.active())return false;
  if(expeditionToken!==null){
    if(typeof expedition==="undefined"||!expedition.canFight(expeditionToken,storyTarget))return false;
  }else if(storyTarget&&(typeof cityStories2==="undefined"||!cityStories2.canHunt(storyTarget,currentLocation)))return false;
  if(enemy||!document.getElementById("pvpSearchOverlay").classList.contains("hidden"))return;
  if (!player || !guardGathering()) return;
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
    renderBattleScreen();save();
    return;
  }

  if (player.hp <= 0) { player.hp = Math.max(1, Math.floor(player.maxHp * 0.3)); save(); }
  enemy = arena13.prepare(storyTarget);
  if(!enemy) return noOpponentFound();
  if(expeditionToken!==null&&!expedition.mark(expeditionToken,enemy)){enemy=null;arena13.end();return false;}
  isDuel = false; combatState = { dodgeBoost: 0 };
  initSkillState(); skillState.selectedSkill = null;
  startBattleLog();
  arena13.teams();
  battleMutating=true;
  try{arena13.startPairs();}finally{battleMutating=false;}
  resetTurnDeadline();

  addLog((enemy.isElite ? "⭐ <span class='rare'>ЭЛИТА! </span>" : "") + "На арену выходит " + fighterName(enemy) + " (билд: " + styleName(enemy) + ").", "sys");
  attackZones = []; blockZones = [];
  renderBattleScreen();save();return true;
}
document.getElementById("newEnemyBtn").onclick = ()=>startLocationBattle();
document.getElementById("duelBtn").onclick = function() {
  if (!player || !saveSessionActive() || (typeof expedition!=="undefined"&&expedition.active()) || !guardGathering()) return;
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
    if (!saveSessionActive()||document.getElementById("pvpSearchOverlay").classList.contains("hidden")) return; // отменили
    if(typeof expedition!=="undefined"&&expedition.active()){document.getElementById("pvpSearchOverlay").classList.add("hidden");return;}

    enemy = makePvPEnemy();
    if(!enemy) return noOpponentFound();
    document.getElementById("pvpSearchStatus").textContent = "Найден соперник: " + enemy.name;
    setTimeout(function(){if(!document.getElementById("pvpSearchOverlay").classList.contains("hidden"))startPvPFight()}, 500);
  }, searchTime);
};

function startPvPFight() {
  document.getElementById("pvpSearchOverlay").classList.add("hidden");
  if(typeof expedition!=="undefined"&&expedition.active()){
    if(!battleRecording&&!enemy?.expeditionEncounter)enemy=null;
    return false;
  }
  if (!enemy||!saveSessionActive()) return;
  arena13.duel();
  isDuel = true;
  combatState = { dodgeBoost: 0, punishNextHit: 1 };
  initSkillState(); skillState.selectedSkill = null;
  startBattleLog();
  resetTurnDeadline();
  addLog("<span class='duel-log'>⚔ PVP! " + fighterName(enemy) + " (уровень " + enemy.level + "). Серебро ×" + PVP_REWARD_MULT + "; опыт за личный урон.</span>", "sys");
  attackZones = []; blockZones = [];
  renderBattleScreen();save();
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
  if(!saveSessionActive())return;
  if(exchanges.active)return exchanges.submit();
  if (!enemy || enemy.hp <= 0 || player.hp <= 0) return;
  if(Date.now()>=turnDeadline){timeoutSkip();return;}
  battleRounds++;
  battleMutating=true;
  try{resolveMoves({hits:attackZones,blocks:blockZones,skill:skillState.selectedSkill},
    botAction(enemy,player));}finally{battleMutating=false;}
  if(finishIfDead())return;
  if(arena13.advance())return;
  attackZones = []; blockZones = [];
  resetTurnDeadline();
  renderBattleScreen();
  save();
};
