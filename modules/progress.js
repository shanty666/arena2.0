"use strict";
function buyScroll(id) {
  var s = SCROLLS.find(function(x) { return x.id === id; });
  if (!s || player.money < s.price) return;
  if (!confirm("Купить «" + s.name + "» за " + s.price + " монет?")) return;
  player.money -= s.price;
  if (!player.scrolls) player.scrolls = {};
  player.scrolls[id] = (player.scrolls[id] || 0) + 1;
  player.dailyProgress.purchases = (player.dailyProgress.purchases || 0) + 1;
  alert("✅ «" + s.name + "» куплен!");
  save(); renderShop(); renderHome();
}

function ensureFields() {
  if(typeof heroJournal!=="undefined")heroJournal.ensure(player);
  player.inventory ??= []; player.equipment ??= {};
  if (!player.questProgress) player.questProgress = { kills: 0, buys: 0 };
  if (player.questProgress.kills === undefined) player.questProgress.kills = 0;
  if (player.questProgress.buys === undefined) player.questProgress.buys = 0;
  if (!player.questProgress.locationKills) player.questProgress.locationKills = {};
  if (!player.questsClaimed) player.questsClaimed = [];
  if (!player.age) player.age = 25;
  if (!player.gender) player.gender = "М";
  if (player.resetCount === undefined) player.resetCount = 0;
  if (!player.potions) player.potions = {};
  if (!player.scrolls) player.scrolls = {};
  if (!player.durability) player.durability = {};
  if (!player.upgrades) player.upgrades = {};
if (!player.materials) player.materials = { t1: 0, t2: 0, t3: 0 };
if (!player.craftLevel) player.craftLevel = {};
if (!player.craftMods) player.craftMods = {};
  if (!Number.isFinite(player.lastHpRegen)) player.lastHpRegen = Date.now();
  if (!Number.isInteger(player.hpRegenRemainder) || player.hpRegenRemainder < 0 || player.hpRegenRemainder >= 100) player.hpRegenRemainder = 0;
  if (player.fatigue === undefined) player.fatigue = 0;
  if (player.lastFatigueTick === undefined) player.lastFatigueTick = Date.now();
  if (!player.lastDailyReward) player.lastDailyReward = 0;
  if (!player.dailyProgress) player.dailyProgress = { kills: 0, blocks: 0, dodges: 0, streak: 0, duelWins: 0, upgrades: 0, workShifts: 0, purchases: 0, crits: 0, heals: 0 };
if (player.dailyProgress.duelWins === undefined) player.dailyProgress.duelWins = 0;
if (player.dailyProgress.upgrades === undefined) player.dailyProgress.upgrades = 0;
if (player.dailyProgress.workShifts === undefined) player.dailyProgress.workShifts = 0;
if (player.dailyProgress.purchases === undefined) player.dailyProgress.purchases = 0;
if (player.dailyProgress.crits === undefined) player.dailyProgress.crits = 0;
if (player.dailyProgress.heals === undefined) player.dailyProgress.heals = 0;
  if (!player.dailyClaimed) player.dailyClaimed = [];
  if (!player.lastDailyReset) player.lastDailyReset = todayKey();
  if (!player.dailyQuests) player.dailyQuests = pickDailyQuests();
  else if (player.level < WORK_MIN_LEVEL && !player.workShift && !player.dailyProgress.workShifts &&
      player.dailyQuests.includes("d_work1") && !player.dailyClaimed.includes("d_work1")) {
    // Не оставляем недоступное задание в старом сохранении, сохраняя уже выполненное.
    const replacement = dailyCandidates(player.level).find(q => q.rewardMoney === 1 && !player.dailyQuests.includes(q.id) && !player.dailyClaimed.includes(q.id));
    if (replacement) player.dailyQuests = player.dailyQuests.map(id => id === "d_work1" ? replacement.id : id);
  }
  if (!player.equipment) player.equipment = {};
  if (player.ap === undefined) player.ap = 0;
  if (player.freePoints === undefined) player.freePoints = 0;
  if (player.totalEarned === undefined) player.totalEarned = calcTotalEarned(player.level, player.ap);
  if (player.exp === undefined) player.exp = 0;
  if (!player.battleHistory) player.battleHistory = [];
  if (!player.workShift) player.workShift = null;
  if (!player.bossCooldowns) player.bossCooldowns = {};
  if (player.pvpWins === undefined) player.pvpWins = 0;
  if (player.pvpLosses === undefined) player.pvpLosses = 0;
  if (player.pvpRating === undefined) player.pvpRating = 0;
  if (player.pvpLastFight === undefined) player.pvpLastFight = 0;
  /* Миграция со старого формата: переносим общий кулдаун на замок */
  if (player.bossCooldownUntil !== undefined && player.bossCooldownUntil > 0) {
    if (player.bossCooldowns.castle === undefined || player.bossCooldowns.castle < player.bossCooldownUntil) {
      player.bossCooldowns.castle = player.bossCooldownUntil;
    }
    delete player.bossCooldownUntil;
  }
  if (!player.workEndTime) player.workEndTime = 0;
  recentWork();
  delete player.workDayCount;
  delete player.workResetTime;
  if (player.level > MAX_LEVEL) { player.level = MAX_LEVEL; player.ap = 0; }
  if (player.level < 0) player.level = 0;
    /* === МИГРАЦИЯ СТАРЫХ СЕЙВОВ НА ЭКЗЕМПЛЯРЫ === */
  if (player.inventory && player.inventory.some(x => typeof x === "string")) {
    player.inventory = player.inventory.map(function(iid) {
      if (typeof iid !== "string") return iid;
      var t = getTemplate(iid);
      if (!t) return null;
      return { id: iid, dur: getMaxDurability(t), upg: 0, craft: 0 };
    }).filter(function(x) { return x !== null; });
  }
  /* Переносим старые наручи из wrists в bracers */
  if (player.equipment && player.equipment.wrists) {
    var oldWrists = player.equipment.wrists;
    var oldId = (typeof oldWrists === "string") ? oldWrists : oldWrists.id;
    if (oldId && oldId.indexOf("naruchi") >= 0 && !player.equipment.bracers) {
      player.equipment.bracers = player.equipment.wrists;
      delete player.equipment.wrists;
    }
  }

  if (player.equipment) {
    SLOTS.forEach(function(s) {
      var v = player.equipment[s];
      if (!v) return;
      if (typeof v === "string") {
        var t = getTemplate(v);
        if (!t) { delete player.equipment[s]; return; }
        var dur = (player.durability && player.durability[s] !== undefined)
          ? player.durability[s] : getMaxDurability(t);
        var upg = (player.upgrades && player.upgrades[s]) || 0;
        var craft = (player.craftLevel && player.craftLevel[v]) || 0;
        player.equipment[s] = { id: v, dur: dur, upg: upg, craft: craft };
      } else {
        var t2 = getTemplate(v.id);
        if (!t2) { delete player.equipment[s]; return; }
        if (v.dur === undefined) v.dur = getMaxDurability(t2);
        if (v.upg === undefined) v.upg = 0;
        if (v.craft === undefined) v.craft = 0;
      }
    });
  }
  delete player.durability;
  delete player.upgrades;
  delete player.craftLevel;
  delete player.craftMods;
  syncEndurance();
  validateLoadout();
  recalcMaxHp();
  if (!player.maxHp || player.maxHp <= 0) player.maxHp = 50 + player.end * 6;
  if (player.hp === undefined || player.hp <= 0) player.hp = Math.max(1, Math.floor(player.maxHp * 0.3));
  if (player.hp > player.maxHp) player.hp = player.maxHp;
}

function todayKey() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
function dailyCandidates(level, previous = []) {
  return DAILY_QUESTS_POOL.filter(q=>level >= (q.minLevel||0) && !previous.includes(q.id) &&
    (!q.requiresSkill || (player?.level===level && moveDeck(player).length>0)));
}
function dailyPick(pool) { return pool[Math.floor(Math.random()*pool.length)]; }
function pickDailyQuests(level = player?.level ?? 0, previous = []) {
  const pool = dailyCandidates(level, previous);
  const easy = dailyPick(pool.filter(q=>q.easy));
  const result = [easy.id];
  const elite = pool.find(q=>q.rare);
  if(elite && Math.random()<.1) result.push(elite.id);
  while(result.length<3) result.push(dailyPick(pool.filter(q=>!q.rare&&!result.includes(q.id))).id);
  return result;
}
function checkDailyReset() {
  var today = todayKey();
  if (player.lastDailyReset !== today) {
    player.lastDailyReset = today;
    player.dailyProgress = { kills: 0, blocks: 0, dodges: 0, streak: 0, duelWins: 0, upgrades: 0, workShifts: 0, purchases: 0, crits: 0, heals: 0 };
    player.dailyClaimed = [];
    player.dailyYesterday = player.dailyQuests || [];
    player.dailyReplaced = false;
    player.dailyQuests = pickDailyQuests(player.level, player.dailyYesterday);
    addLog("<span class='heal'>📅 Новый день! Ежедневные квесты обновлены.</span>", "sys");
    save();
    return true;
  }
}
function timeTillMidnight() {
  var now = new Date();
  var m = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
  var diff = m - now;
  return Math.floor(diff / 3600000) + "ч " + Math.floor((diff % 3600000) / 60000) + "м";
}
function tickHpRegen() {
  if (!player || enemy !== null || (typeof expedition!=="undefined"&&expedition.active())) return;
  const now = Date.now();
  if (player.hp >= player.maxHp) {
    player.hpRegenRemainder = 0;
    player.lastHpRegen = now;
    return;
  }
  const interval = hpRegenInterval(player.level)*(100-homeRegenBonus())/100;
  const ticks = Math.floor((now - player.lastHpRegen) / interval);
  if (ticks < 1) return;
  // Целые сотые HP: без потери дробного лечения и с тем же результатом офлайн.
  let health = player.hp * 100 + (player.hpRegenRemainder || 0);
  const max = player.maxHp * 100;
  for (let i = 0; i < ticks && health < max; i++) {
    const rate = health < player.maxHp * 30 ? 3 : health < player.maxHp * 70 ? 2 : 1;
    health = Math.min(max, health + player.maxHp * rate);
  }
  player.hp = Math.floor(health / 100);
  player.hpRegenRemainder = health % 100;
  player.lastHpRegen = health >= max ? now : player.lastHpRegen + ticks * interval;
  save();
}
function tickFatigue() {
  if (!player || player.fatigue <= 0) return;
  var now = Date.now();
  var elapsed = now - player.lastFatigueTick;
  if (elapsed < FATIGUE_RECOVER_INTERVAL) return;
  var ticks = Math.floor(elapsed / FATIGUE_RECOVER_INTERVAL);
  player.fatigue = Math.max(0, player.fatigue - ticks);
  player.lastFatigueTick = now;
  save();
}
function canClaimDailyReward() { return Date.now() - player.lastDailyReward >= 22 * 3600 * 1000; }
function claimDailyReward() {
  if (!canClaimDailyReward()) return;
  var reward = getDailyReward(player.level);
  player.money += reward;
  player.lastDailyReward = Date.now();
  addLog("<span class='heal'>🎁 Ежедневная награда: +" + reward + " монет!</span>", "heal");
  save(); renderHome();
}

var WORK_REWARDS = { short: [5, 10], medium: [13, 20], long: [25, 25] };
const WORK_HOURS = { short: 4, medium: 6, long: 8 };
const WORK_WINDOW_MS = 24 * 3600000;
const WORK_LIMIT_HOURS = 8;
const WORK_MIN_LEVEL = 3;
function recentWork(now = Date.now()) {
  if (!Array.isArray(player.workHistory)) {
    const hours = WORK_HOURS[player.workShift];
    // Сохраняем лимит уже начатой смены и в старом сохранении.
    player.workHistory = hours && player.workEndTime
      ? [{startedAt: player.workEndTime - hours * 3600000, hours}]
      : [];
  }
  player.workHistory = player.workHistory.filter(s =>
    s && Number.isFinite(s.startedAt) && [4,6,8].includes(s.hours) &&
    now - s.startedAt < WORK_WINDOW_MS);
  return player.workHistory;
}
function getWorkQuota(now = Date.now()) {
  const entries = recentWork(now);
  const remaining = Math.max(0, WORK_LIMIT_HOURS - entries.reduce((sum,s)=>sum+s.hours,0));
  const nextIn = remaining < 4 && entries.length
    ? Math.max(0, Math.min(...entries.map(s=>s.startedAt + WORK_WINDOW_MS - now)))
    : 0;
  return {remaining, nextIn};
}

function workRewardText(type) {
  const [min,max] = WORK_REWARDS[type];
  return min === max ? String(min) : min + "–" + max;
}
function startWork(type) {
  if (!guardGathering()) return;
  if (player.workShift) { alert("У тебя уже активна смена! Дождись её окончания."); return; }
  if (player.level < WORK_MIN_LEVEL) { alert("Работа доступна с " + WORK_MIN_LEVEL + "-го уровня."); return; }
  const hours = WORK_HOURS[type];
  if (!Number.isFinite(hours)) return;
  const now = Date.now();
  if (hours > getWorkQuota(now).remaining) {
    alert("Лимит работы — 8 часов за 24 часа. Выбери доступную смену позже.");
    return;
  }
  player.workHistory.push({startedAt: now, hours});
  player.workShift = type;
  player.workEndTime = now + hours * 3600000;
  addLog("💼 <span class='heal'>Ты отправился на работу! Смена: " + hours + " часов.</span>", "heal");
  save(); renderHome();
}
function collectWork() {
  if (!player.workShift) return;
  if (Date.now() < player.workEndTime) { alert("Смена ещё не закончилась! Подожди."); return; }
  recentWork();
  var range = WORK_REWARDS[player.workShift];
  var reward = range[0] + Math.floor(Math.random() * (range[1] - range[0] + 1));
  player.money += reward;
  addLog("💰 <span class='heal'>Смена завершена! Получено: " + reward + " монет.</span>", "heal");
  player.workShift = null;
  player.workEndTime = 0;
  player.dailyProgress.workShifts = (player.dailyProgress.workShifts || 0) + 1;
  save(); renderHome();
}
function getWorkTimeLeft() {
  if (!player.workShift || !player.workEndTime) return 0;
  return Math.max(0, player.workEndTime - Date.now());
}
function formatWorkTime(ms) {
  var hours = Math.floor(ms / 3600000);
  var minutes = Math.floor((ms % 3600000) / 60000);
  return hours + "ч " + minutes + "м";
}

/* Таймер хода */
