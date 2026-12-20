"use strict";
function rollTarget(skill) { return skill.minC + Math.floor(Math.random() * (skill.maxC - skill.minC + 1)); }
function initSkillState() {
  var build = getPlayerBuild();
  var skills = SKILLS[build];
  skillState = {
    build: build,
    charges: [0, 0, 0],
    targets: [rollTarget(skills[0]), rollTarget(skills[1]), rollTarget(skills[2])],
    eCharges: [0, 0, 0],
    eTargets: [rollTarget(skills[0]), rollTarget(skills[1]), rollTarget(skills[2])],
    eBuild: build,
    pFx: { wall: false, shadow: 0, rush: false, series: false, pierce: false, gCrit: false },
    eFx: { wall: false, shadow: 0, rush: false, series: false, pierce: false, gCrit: false },
    pStun: false, eStun: false, usedThisTurn: false, selectedSkill: null
  };
}
function addCharge(who, amt) {
  if (!skillState) return;
  var arr = who === "player" ? skillState.charges : skillState.eCharges;
  var tgt = who === "player" ? skillState.targets : skillState.eTargets;
  for (var i = 0; i < 3; i++) arr[i] = Math.min(arr[i] + amt, tgt[i]);
}
function canUseSkill(idx) { return skillState && skillState.charges[idx] >= skillState.targets[idx]; }
function resetAllCharges(who, usedIdx) {
  if (!skillState) return;
  var isPlayer = (who === "player");
  var arr = isPlayer ? skillState.charges : skillState.eCharges;
  var tgt = isPlayer ? skillState.targets : skillState.eTargets;
  var build = isPlayer ? skillState.build : skillState.eBuild;
  var skills = SKILLS[build];
  for (var i = 0; i < 3; i++) {
    arr[i] = 0;
    if (i === usedIdx) tgt[i] = rollTarget(skills[i]);
  }
}
function usePlayerSkill(idx) {
  if (!skillState || !canUseSkill(idx)) return;
  if (skillState.selectedSkill === idx) {
    skillState.selectedSkill = null;
    addLog("↩️ Навык отменён.", "sys");
  } else if (skillState.selectedSkill === null) {
    skillState.selectedSkill = idx;
    var sk = SKILLS[skillState.build][idx];
    var isInstant = (skillState.build === "crit" && idx === 2) || (skillState.build === "tank" && (idx === 1 || idx === 2));
    addLog("✨ <span class='epic'>Выбран: " + sk.icon + " " + sk.name + (isInstant ? " (ВМЕСТО удара)" : " (усилит удар)") + "</span>", "sys");
  }
  save(); renderBattleScreen();
}
function applySelectedSkill() {
  if (!skillState || skillState.selectedSkill === null) return "none";
  var idx = skillState.selectedSkill;
  var build = skillState.build;
  var sk = SKILLS[build][idx];
  resetAllCharges("player", idx);
  skillState.selectedSkill = null;
  skillState.usedThisTurn = true;
  addLog("⚡ <span class='sys'>Все заряды навыков сброшены!</span>", "sys");
  if (build === "crit") {
    if (idx === 0) { skillState.pFx.gCrit = true; addLog("💀 <span class='epic'>Смертельный удар активирован!</span>", "sys"); return "buff"; }
    if (idx === 1) { skillState.pFx.pierce = true; addLog("🗡️ <span class='epic'>Пронзание активировано!</span>", "sys"); return "buff"; }
    addLog("⚔️ <span class='epic'>Двойной удар!</span>", "sys"); performMultiStrike(2, 0.7, "⚔️"); return "instant";
  }
  if (build === "dodge") {
    if (idx === 0) { skillState.pFx.rush = true; addLog("💨 <span class='epic'>Рывок активирован!</span>", "sys"); return "buff"; }
    if (idx === 1) { skillState.pFx.series = true; addLog("🌀 <span class='epic'>Серия готова! Следующий удар +30% урона!</span>", "sys"); return "buff"; }
    skillState.pFx.shadow = 2; addLog("👤 <span class='epic'>Тень активирована! +10% уворота на 2 хода!</span>", "sys"); return "buff";
  }
  if (idx === 0) { skillState.pFx.wall = true; addLog("🛡️ <span class='epic'>Железная стена активирована!</span>", "sys"); return "buff"; }
  if (idx === 1) { addLog("🔨 <span class='epic'>Удар щитом!</span>", "sys"); performShieldBash(); return "instant"; }
  var heal = Math.floor(player.maxHp * 0.10);
  var beforeHeal = player.hp;
  player.hp = Math.min(player.maxHp, player.hp + heal);
  if(enemy && player.hp>beforeHeal) window.pulse?.(player,"Лечение",player.hp-beforeHeal);
  addLog("💚 <span class='epic'>Регенерация! +" + heal + " HP!</span>", "heal");
  var pc = document.getElementById("pSide");
  pc.classList.add("heal-pulse");
  setTimeout(function() { pc.classList.remove("heal-pulse"); }, 500);
  return "instant";
}

// The saved shield slot represents the left hand. Old shields need no migration.
