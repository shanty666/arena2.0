"use strict";
function resetTurnDeadline() { turnDeadline = Date.now() + (arena13.seconds*1000||TURN_TIMEOUT); }
function updateTurnTimer() {
  var el = document.getElementById("turnTimer");
  if (!el) return;
  if (!enemy) { el.textContent = ""; return; }
  var rem = Math.max(0, turnDeadline - Date.now());
  var m = Math.floor(rem / 60000), s = Math.floor((rem % 60000) / 1000);
  el.textContent = two(m) + ":" + two(s);
  el.className = "turn-timer" + (rem < 30000 ? " warn" : "");
}
function timeoutSkip() {
  if (!enemy || player.hp <= 0) return;
  battleRounds++;
  addLog("⏳ <span class='dmg'>Время вышло! " + fighterName(player) + " пропускает ход (без атаки и блока).</span>", "sys");
  attackZones = []; blockZones = [];
  if (skillState && skillState.eStun) {
    skillState.eStun = false;
    addLog("😵 <span class='heal'>Враг оглушён! Он тоже пропускает ход!</span>", "heal");
  } else {
    tryEnemySkill();
    if (finishIfDead()) return;
    if (enemy && enemy.hp > 0) {
      combatState.punishNextHit = PVP_PUNISH_MULT;
      enemyAttack([]);
      combatState.punishNextHit = 1;
      if (finishIfDead()) return;
    }
  }

  if(arena13.advance())return;
  renderBattleScreen();
  resetTurnDeadline();
  save();
}

setInterval(function() {
  if (!player) return;
  checkDailyReset();
  tickHpRegen();
  tickFatigue();
  if (currentTab === "home") renderHome();
}, 5000);

setInterval(function() {
  if (!player || currentTab !== "fight" || !enemy) return;
  updateTurnTimer();
  if (!exchanges.active && Date.now() >= turnDeadline) timeoutSkip();
}, 1000);

