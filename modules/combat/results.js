"use strict";
function battleXpFactor(f) {
 const diff=player.level-(f.level??player.level);
 const ratio=battlePower(f)/Math.max(1,combatState.xpPower);
 const strength=ratio<.6?.2:ratio<.9?.5:ratio>1.1?1.25:1;
 if(diff>=2)return 0;
 if(diff===1)return Math.min(.2,strength);
 return f.isElite||f.isBoss?Math.min(ELITE_XP_MULT,strength*1.2):strength;
}
function dailyCombatProgress(key, amount=1) {
 if(arena13.mode==="practice" || exchanges.background || !player.dailyProgress || !combatState.xp)return;
 player.dailyProgress[key]=(player.dailyProgress[key]||0)+amount;
}
function finishDailyBattle(result, materialCount=0) {
 if(!combatState.questActed || !player.dailyProgress || arena13.mode==="practice")return;
 const p=player.dailyProgress;
 const inc=key=>p[key]=(p[key]||0)+1;
 inc("fights");
 if(p.lastLoss)inc("returned");
 p.lastLoss=result==="loss";
 if(["group","chaos"].includes(arena13.mode))inc("team");
 if(arena13.mode==="chaos")inc("chaos");
 if(result!=="win")return;
 inc("wins");
 if(materialCount>0)p.materials=(p.materials||0)+materialCount;
 if(!enemy||enemy.level!==player.level||enemy.isBoss)return;
 if(enemy.location==="forest"){
  inc("forest");
  p.forestKinds??=[];
  if(!p.forestKinds.includes(enemy.name))p.forestKinds.push(enemy.name);
 }
 if(enemy.location==="caves")inc("caves");
 if(enemy.isElite)inc("elite");
}
function recordBattleDamage(f,dealt) {
 let r=combatState.xp.get(f);
 if(!r){
  r={hp:f.maxHp,damage:0,factor:battleXpFactor(f)};
  combatState.xp.set(f,r);
 }
 const before=r.damage;
 r.damage=Math.min(r.hp,r.damage+dealt);
 if(r.factor>=1 && (f.level??player.level)>=player.level && before<r.hp/2 && r.damage>=r.hp/2)
  dailyCombatProgress("dignified");
}
function awardBattleXp(result) {
 if(!combatState.xp||player.level>=MAX_LEVEL||arena13.mode==="practice")return 0;
 const base=getXpForBot(player.level);
 let total=0;
 for(const r of combatState.xp.values())if(r.hp>0)total+=base*r.damage/r.hp*r.factor;
 const gain=Math.max(0,Math.min(XP_TABLE[MAX_LEVEL][0]-player.exp,Math.round(total*result*getFatigueLevel().expMult)));
 combatState.xp.clear();
 player.exp+=gain;
 if(gain>0)checkProgress();
 return gain;
}
function showTotals(xp){
 var h=player.battleHistory[0];
 h.xp=xp||0;h.gold=player.money-(combatState.firstCoins??player.money);
 if(typeof cityFame!=="undefined")cityFame.record(h);
 if(window.results)window.results(h)
}
function victory() {
  if(arena13.advance()||arena13.training(true))return;
  pushHistory("win");
  battleRecording = false;
  var duelPrefix = isDuel ? "<span class='duel-log'>⚔ ДУЭЛЬ: </span>" : "";
  addLog(duelPrefix + "<span class='heal'>" + fighterName(enemy) + " повержен!</span>");
  player.wins++;
  player.dailyProgress.kills = (player.dailyProgress.kills || 0) + 1;
  player.dailyProgress.streak = (player.dailyProgress.streak || 0) + 1;
  if (!isDuel && enemy && enemy.location) {
  player.questProgress.locationKills[enemy.location] = (player.questProgress.locationKills[enemy.location] || 0) + 1;
  }
  if (isDuel) {
    player.dailyProgress.duelWins = (player.dailyProgress.duelWins || 0) + 1;
    player.pvpWins = (player.pvpWins || 0) + 1;
    var ratingDelta = (enemy && enemy.isHigherLevel) ? PVP_RATING_WIN_HIGHER : PVP_RATING_WIN_EQUAL;
    player.pvpRating = (player.pvpRating || 0) + ratingDelta;
    player.pvpLastFight = Date.now();
    addLog("<span class='epic'>🏆 PvP: победа! Рейтинг +" + ratingDelta + " (всего: " + player.pvpRating + ")</span>", "heal");
  }
  const inExpedition=!!enemy?.expeditionEncounter;
  const materialBefore = player.materials.t1 + player.materials.t2 + player.materials.t3;
  var dropLocations = ["forest", "caves", "graveyard"];
  if (!inExpedition && !isDuel && enemy && enemy.location && dropLocations.indexOf(enemy.location) >= 0) {
    if (enemy.isElite) {
      player.materials.t1++;
      addLog("<span class='rare'>🟫 Элита: гарантированный грубый материал! (всего: " + player.materials.t1 + ")</span>", "heal");
      if (locationAllowsT2(enemy.location) && Math.random() < ELITE_T2_CHANCE) {
        player.materials.t2++;
        addLog("<span class='rare'>🔷 Элита: редкий материал! (всего: " + player.materials.t2 + ")</span>", "heal");
      }
    } else {
      if (Math.random() < T1_DROP_CHANCE) {
        player.materials.t1++;
        addLog("<span class='heal'>🟫 Найден грубый материал! (всего: " + player.materials.t1 + ")</span>", "sys");
      }
      if (locationAllowsT2(enemy.location) && Math.random() < T2_DROP_CHANCE) {
        player.materials.t2++;
        addLog("<span class='heal'>🔷 Найден редкий материал! (всего: " + player.materials.t2 + ")</span>", "sys");
      }
    }
  }
  player.fatigue = Math.min(FATIGUE_MAX, player.fatigue + FATIGUE_PER_FIGHT);
  player.lastFatigueTick = Date.now();
    var gold = getBattleGold();
  if (isDuel) gold = Math.floor(gold * PVP_REWARD_MULT);
  if (enemy && enemy.isElite) gold = Math.floor(gold * ELITE_GOLD_MULT);
  var fl = getFatigueLevel();
  const bonus = player.level === 0 || player.level > 5 ? 0 : player.level <= 2 ? 2 : 3;
  gold = Math.max(1, Math.floor((gold + bonus) * fl.goldMult));
  if(inExpedition)gold=0;
  player.money += gold;
  
  /* === НАГРАДА ЗА БОССА === */
  if (!inExpedition && enemy && enemy.isBoss) {
    var bossCfg = getBossConfig(enemy.location);
    if (bossCfg) {
      if (!player.bossCooldowns) player.bossCooldowns = {};
      player.bossCooldowns[enemy.location] = Date.now() + bossCfg.cooldownMs;
      player.money += bossCfg.rewardMoney;
      addLog("<span class='legendary'>👑 " + bossCfg.name + " повержен! +" + bossCfg.rewardMoney + " монет.</span>", "heal");
      if (Math.random() < bossCfg.t3DropChance) {
        player.materials.t3++;
        addLog("<span class='legendary'>💎 Выпал легендарный остаток! (всего: " + player.materials.t3 + ")</span>", "heal");
      } else {
        addLog("<span class='sys'>" + bossCfg.name + " не оставил легендарных остатков...</span>", "sys");
      }
      addLog("<span class='sys'>Следующий вызов через 4 часа.</span>", "sys");
    }
  }
  const monsterLoot = enemy && (enemy.isBoss || dropLocations.includes(enemy.location));
  // У босса фиксированный уровень: слишком слабый босс не даёт экипировку героя.
  const eligibleLoot = !monsterLoot || (player.level > 0 && enemy.level >= player.level - (enemy.isBoss ? 1 : 0));
  const dropChance = monsterLoot ? (enemy.isElite ? ELITE_ITEM_DROP : MONSTER_ITEM_DROP) : 0.05;
  if (!inExpedition && !isDuel && eligibleLoot && Math.random() < dropChance) {
    var loc = LOCATIONS.find(function(l) { return l.id === currentLocation; }) || LOCATIONS[0];
    var locMinLevel = (loc.minLevel || 0) + 1;
    var targetLevel = Math.min(player.level, 5);
    var dropLevel = monsterLoot ? player.level : Math.max(locMinLevel, targetLevel - 1 + Math.floor(Math.random() * 2));
    var DROP_CATEGORIES = [
      { name: "weapon", weight: 3, filter: function(x) { return x.slot === "weapon"; } },
      { name: "armor",  weight: 2, filter: function(x) { return ["head","chest","belt","legs","greaves","shield","wrists","bracers"].indexOf(x.slot) >= 0; } },
      { name: "jewel",  weight: 1, filter: function(x) { return ["earring","amulet","ring1"].indexOf(x.slot) >= 0; } }
    ];
    var totalWeight = 0;
    DROP_CATEGORIES.forEach(function(c) { totalWeight += c.weight; });
    var r = Math.random() * totalWeight;
    var chosen = null;
    for (var i = 0; i < DROP_CATEGORIES.length; i++) {
      r -= DROP_CATEGORIES[i].weight;
      if (r <= 0) { chosen = DROP_CATEGORIES[i]; break; }
    }
    if (chosen) {
      var pool = SHOP_TABLE.filter(function(x) {
        return chosen.filter(x) && x.minLvl === dropLevel;
      });
      if (pool.length > 0) {
        var drop = pool[Math.floor(Math.random() * pool.length)];
        var dropInst = makeItemInstance(drop.id);
        if (dropInst) {
          player.inventory.push(dropInst);
          addLog("<span class='rare'>🎁 Добыча: " + drop.name + "!</span>", "heal");
        }
      }
    }
  }
  if(!inExpedition)awardHousingLoot(enemy,isDuel);
  if(typeof heroJournal!=="undefined")heroJournal.win(enemy,isDuel);
  if(!inExpedition&&typeof livingCity!=="undefined")livingCity.mysteryVictory(enemy,isDuel);
  if(typeof cityStories2!=="undefined"&&!enemy.expeditionEncounter)cityStories2.victory(enemy,isDuel);
  finishDailyBattle("win",player.materials.t1+player.materials.t2+player.materials.t3-materialBefore);
  const gain=awardBattleXp(1);
  addLog("+" + gain + " xp, +" + gold + " монет" + (fl.expMult < 1 ? " " + fl.emoji + " (" + fl.name + ")" : "") + ".", "heal");
  if(typeof expedition!=="undefined")expedition.result(enemy,true);
  arena13.end();
  showTotals(gain);
  enemy = null; isDuel = false; skillState = null; combatState = { dodgeBoost: 0 };
  player.lastHpRegen = Date.now(); player.hpRegenRemainder = 0;
  renderBattleScreen(); save(); renderHome();
}
function defeat() {
  if(arena13.advance()||arena13.training(false))return;
  pushHistory("loss");
  battleRecording = false;
  addLog("<span class='dmg'>Ты пал в бою...</span>");
  player.losses++;
  player.dailyProgress.streak = 0;
  player.hp = Math.max(1, Math.floor(player.maxHp * 0.3));

  if (isDuel) {
    player.pvpLosses = (player.pvpLosses || 0) + 1;
    player.pvpRating = Math.max(0, (player.pvpRating || 0) + PVP_RATING_LOSS);
    player.pvpLastFight = Date.now();
    addLog("<span class='epic'>🏆 PvP: поражение. Рейтинг " + PVP_RATING_LOSS + " (всего: " + player.pvpRating + ")</span>", "sys");
  }

  finishDailyBattle("loss");
  const gain=awardBattleXp(.2);
  if(gain)addLog("+"+gain+" xp за личный вклад.", "heal");
  if(typeof expedition!=="undefined")expedition.result(enemy,false);
  arena13.end();
  showTotals(gain);
  enemy = null; isDuel = false; skillState = null; combatState = { dodgeBoost: 0 };
  player.lastHpRegen = Date.now(); player.hpRegenRemainder = 0;
  renderBattleScreen(); save(); renderHome();
}

function addLog(html, cls) {
  var d = new Date();
  var ts = "<span class='log-time'>[" + two(d.getHours()) + ":" + two(d.getMinutes()) + ":" + two(d.getSeconds()) + "]</span>";
  html = ts + " " + html;
  if (battleRecording) battleEvents.push(html);
  var log = document.getElementById("log");
  var div = document.createElement("div");
  if (cls) div.className = cls;
  div.innerHTML = html;
  if(!cls) div.className=/блок/i.test(div.textContent)?"guarded":/увернул|уклон|уворот/i.test(div.textContent)?"dodged":/побед|получено/i.test(div.textContent)?"won":"";
  exchanges.log(div);log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

var FAKE_PVP_LEADERS = [
  { name: "Хальдор Железнобокий", level: 13, pvpWins: 842, pvpLosses: 156, pvpRating: 4230 },
  { name: "Элара Клинковая", level: 12, pvpWins: 715, pvpLosses: 189, pvpRating: 3810 },
  { name: "Мороз Беспощадный", level: 12, pvpWins: 634, pvpLosses: 210, pvpRating: 3540 },
  { name: "Валькирия Шторм", level: 11, pvpWins: 521, pvpLosses: 187, pvpRating: 3120 },
  { name: "Торн Кровавый", level: 10, pvpWins: 448, pvpLosses: 165, pvpRating: 2780 },
  { name: "Лира Теневая", level: 9, pvpWins: 362, pvpLosses: 142, pvpRating: 2410 },
  { name: "Гром Камнерукий", level: 8, pvpWins: 287, pvpLosses: 118, pvpRating: 2050 },
  { name: "Сайрус Молниеносный", level: 7, pvpWins: 214, pvpLosses: 96, pvpRating: 1720 },
  { name: "Нара Ядовитая", level: 6, pvpWins: 156, pvpLosses: 74, pvpRating: 1340 },
  { name: "Клинок_Ночи", level: 5, pvpWins: 98, pvpLosses: 61, pvpRating: 980 },
  { name: "Серый_Волк", level: 4, pvpWins: 62, pvpLosses: 40, pvpRating: 640 },
  { name: "Молодой_Лев", level: 3, pvpWins: 31, pvpLosses: 22, pvpRating: 380 }
];


