"use strict";
function performMultiStrike(count, mult, icon) {
  if (!enemy || enemy.hp <= 0) return;
  for (var i = 0; i < count; i++) {
    if (enemy.hp <= 0) break;
    var dmg = Math.max(1, Math.floor(calcPlayerDmg() * mult));
    hurt(enemy,dmg,"Приём");
    addLog(icon + " Удар " + (i + 1) + ": <span class='dmg'>" + dmg + "</span> урона.");
  }
  renderBattleScreen();
}
function performShieldBash() {
  if (!enemy || enemy.hp <= 0) return;
  var dmg = Math.max(1, Math.floor(calcPlayerDmg()));
  hurt(enemy,dmg,"Приём");
  skillState.eStun = true;
  addLog("🔨 Удар щитом: <span class='dmg'>" + dmg + "</span> урона. Враг оглушён!", "sys");
  renderBattleScreen();
}

function tryEnemySkill() {
  if(arena13.mode==="fists")return;
  if (!skillState || !enemy || enemy.hp <= 0) return;
  var build = skillState.eBuild;
  var skills = SKILLS[build];
  for (var i = 0; i < 3; i++) {
    if (skillState.eCharges[i] >= skillState.eTargets[i]) {
      var useIdx = i;
      var hpPct = enemy.hp / enemy.maxHp;
      var pHpPct = player.hp / player.maxHp;
      if (hpPct < 0.3) { if (build === "tank" && i === 2) useIdx = 2; else if (build === "tank" && i === 0) useIdx = 0; }
      else if (pHpPct < 0.3) { if (build === "crit" && i === 0) useIdx = 0; else if (build === "dodge" && i === 1) useIdx = 1; }
      resetAllCharges("enemy", useIdx);
      executeEnemySkill(useIdx);
      return;
    }
  }
}
function executeEnemySkill(idx) {
  var build = skillState.eBuild;
  if (build === "crit") {
    if (idx === 0) { skillState.eFx.gCrit = true; addLog("<span class='dmg'>🤖 Бот: 💀 Смертельный удар готов!</span>", "sys"); }
    else if (idx === 1) { skillState.eFx.pierce = true; addLog("<span class='dmg'>🤖 Бот: 🗡️ Пронзание!</span>", "sys"); }
    else {
      addLog("<span class='dmg'>🤖 Бот: ⚔️ Двойной удар!</span>", "sys");
      var d1 = Math.max(1, Math.floor(calcEnemyDmg() * 0.7));
      var d2 = Math.max(1, Math.floor(calcEnemyDmg() * 0.7));
      hurt(player,d1,"Удар");hurt(player,d2,"Удар");
      addLog("<span class='dmg'>Удар 1: " + d1 + ", Удар 2: " + d2 + "</span>");
    }
  } else if (build === "dodge") {
    if (idx === 0) { skillState.eFx.rush = true; addLog("<span class='dmg'>🤖 Бот: 💨 Рывок!</span>", "sys"); }
    else if (idx === 1) { skillState.eFx.series = true; addLog("<span class='dmg'>🤖 Бот: 🌀 Серия готова!</span>", "sys"); }
    else { skillState.eFx.shadow = 2; addLog("<span class='dmg'>🤖 Бот: 👤 Тень!</span>", "sys"); }
  } else {
    if (idx === 0) { skillState.eFx.wall = true; addLog("<span class='dmg'>🤖 Бот: 🛡️ Железная стена!</span>", "sys"); }
    else if (idx === 1) {
      var d = Math.max(1, Math.floor(calcEnemyDmg()));
      hurt(player,d,"Оглушение"); skillState.pStun = true;
      addLog("<span class='dmg'>🤖 Бот: 🔨 Удар щитом! " + d + " урона. Ты оглушён!</span>");
    } else {
      var heal = Math.floor(enemy.maxHp * 0.10);
      var beforeHeal = enemy.hp;
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + heal);
      if(enemy.hp>beforeHeal) window.pulse?.(enemy,"Лечение",enemy.hp-beforeHeal);
      addLog("<span class='dmg'>🤖 Бот: 💚 Регенерация +" + heal + " HP!</span>");
    }
  }
  renderBattleScreen();
}

