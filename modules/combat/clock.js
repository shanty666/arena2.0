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
  combatState.punishNextHit=PVP_PUNISH_MULT;
  battleMutating=true;
  try{resolveMoves(null,botAction(enemy,player));}finally{battleMutating=false;}
  combatState.punishNextHit=1;
  if(finishIfDead())return;
  if(arena13.advance())return;
  renderBattleScreen();
  resetTurnDeadline();
  save();
}

setInterval(function() {
  if (!player||!saveSessionActive()) return;
  if(checkDailyReset() && currentTab==="quests")renderQuests();
  tickHousing();
  if(typeof tickFishing==="function")tickFishing();
  tickHpRegen();
  tickFatigue();
  if (currentTab === "home") renderHome();
  if (currentTab === "city" && typeof cityHighlights==="function")cityHighlights();
}, 5000);

setInterval(function() {
  if (!player || !saveSessionActive() || currentTab !== "fight" || !enemy) return;
  updateTurnTimer();
  if (!exchanges.active && Date.now() >= turnDeadline) timeoutSkip();
}, 1000);

