"use strict";
const CITY_INTRO_REWARD=3;
const CITY_INTRO_STEPS=[
  {event:"start",name:"Замок",text:"Управляющий замком: «Добро пожаловать! Прежде чем отправляться в бой, познакомьтесь с нашим городом.»"},
  {event:"hall",name:"Ратуша",text:"Загляните в ратушу и почитайте городские вести.",target:"#council"},
  {event:"try",name:"Торговые ряды",text:"Осмотрите оружие или доспехи и примерьте любую вещь. Покупать ничего не нужно.",target:"#square .bazaar"},
  {event:"forge",name:"Кузница",text:"Посетите кузнеца. Здесь чинят снаряжение и улучшают вещи.",target:"#square .smith"},
  {event:"arena",name:"Арена",text:"Посмотрите, какие виды боёв доступны на арене. Вступать в бой необязательно.",target:"#square .arena"},
  {event:"gates",name:"Городские ворота",text:"Выйдите к воротам и осмотрите список загородных локаций. Не нужно нападать на зверей.",target:"#gates"},
  {event:"return",name:"Возвращение в замок",text:"Управляющий ждёт вашего возвращения. Зайдите в замок за наградой.",target:"#square .palace"}
];
function cityIntroStep(){
  const n=player?.cityIntroStep;
  return Number.isInteger(n)&&n>=0&&n<=CITY_INTRO_STEPS.length+1?n:0;
}
function advanceCityIntro(event){
  const step=cityIntroStep();
  if(!player||enemy||CITY_INTRO_STEPS[step]?.event!==event)return false;
  player.cityIntroStep=step+1;
  save();
  renderCityIntro();
  updateQuestBadge();
  window.questNotice?.("Новый житель · "+(step+1)+"/"+CITY_INTRO_STEPS.length);
  return true;
}
function openCityIntroTarget(){
  if(!player||enemy||currentTab!=="quests")return;
  const step=CITY_INTRO_STEPS[cityIntroStep()];
  if(!step)return;
  if(step.event==="start"){advanceCityIntro("start");return;}
  switchTab("city");
  document.querySelector(step.target)?.click();
}
function claimCityIntro(){
  if(!player||enemy||currentTab!=="quests"||cityIntroStep()!==CITY_INTRO_STEPS.length)return;
  player.cityIntroStep=CITY_INTRO_STEPS.length+1;
  player.money+=CITY_INTRO_REWARD;
  save();renderQuests();renderHome();
}
function renderCityIntroHint(){
  const hint=document.getElementById("cityIntroHint");
  if(!hint||!player)return;
  const step=cityIntroStep(),n=CITY_INTRO_STEPS.length;
  hint.hidden=step>n;
  hint.textContent="Новый житель · "+Math.min(step,n)+"/"+n+" · "+(CITY_INTRO_STEPS[step]?.name||"Награда");
}
function renderCityIntro(){
  renderCityIntroHint();
  const box=document.getElementById("cityIntroQuest");
  if(!box||!player)return;
  const step=cityIntroStep(),n=CITY_INTRO_STEPS.length,done=step===n;
  box.hidden=step>n;
  if(box.hidden){box.innerHTML="";return;}
  const next=CITY_INTRO_STEPS[step];
  box.innerHTML='<article class="quest'+(done?' done':'')+'"><div class="quest-title">Сюжет · Новый житель</div>'+
    '<p class="quest-desc">'+(done?'Управляющий замком: «Теперь вы знаете наш город. Пусть он станет вашим домом!»':next.text)+'</p>'+
    '<div class="quest-reward">Разовая награда: '+CITY_INTRO_REWARD+' серебра</div>'+
    '<div class="quest-progress-bar" role="progressbar" aria-label="Знакомство с городом" aria-valuemin="0" aria-valuemax="'+n+'" aria-valuenow="'+step+'"><div class="'+(done?'full':'')+'" style="width:'+Math.floor(step/n*100)+'%"></div></div>'+
    '<div class="quest-progress-text">'+step+' / '+n+(done?' · Завершено':' · Далее: '+next.name)+'</div>'+
    '<button id="cityIntroAction" onclick="'+(done?'claimCityIntro()':'openCityIntroTarget()')+'">'+
      (done?'Забрать награду':step===0?'Начать знакомство':'Перейти: '+next.name)+'</button>'+
    '<details><summary>Маршрут</summary><ol>'+CITY_INTRO_STEPS.map((s,i)=>'<li>'+(i<step?'✓ ':'')+s.name+'</li>').join('')+'</ol></details></article>';
}

function getQuestProgress(q) {
  switch (q.type) {
    case "kills": return player.wins || 0;
    case "level": return player.level || 0;
    case "buys": return (player.questProgress && player.questProgress.buys) || 0;
    case "equipped": var c = 0; if (player.equipment) SLOTS.forEach(function(s) { if (player.equipment[s]) c++; }); return c;
    case "locationKills": return (player.questProgress && player.questProgress.locationKills && player.questProgress.locationKills[q.location]) || 0;
    default: return 0;
  }
}
function getDailyQuestProgress(q) {
  if(q.key) {
    const value = player.dailyProgress[q.key];
    return Array.isArray(value)?value.length:(value||0);
  }
  switch (q.id) {
    case "d_kill10": case "d_kill25": case "d_kill50": return player.dailyProgress.kills || 0;
    case "d_noLose10": return player.dailyProgress.streak || 0;
    case "d_block20": return player.dailyProgress.blocks || 0;
    case "d_dodge15": return player.dailyProgress.dodges || 0;
    case "d_duel3": return player.dailyProgress.duelWins || 0;
    case "d_upgrade1": return player.dailyProgress.upgrades || 0;
    case "d_work1": return player.dailyProgress.workShifts || 0;
    case "d_buy1": return player.dailyProgress.purchases || 0;
    case "d_crit10": return player.dailyProgress.crits || 0;
    case "d_heal3": return player.dailyProgress.heals || 0;
    default: return 0;
  }
}
function updateQuestBadge() {
  var count = cityIntroStep()===CITY_INTRO_STEPS.length?1:0;
  QUEST_TABLE.forEach(function(q) { if (player.questsClaimed.indexOf(q.id) < 0 && getQuestProgress(q) >= q.target) count++; });
  if (player.dailyQuests) player.dailyQuests.forEach(function(qid) {
    var q = dailyQuest(qid);
    if (q && player.dailyClaimed.indexOf(qid) < 0 && getDailyQuestProgress(q) >= q.target) count++;
  });
  var badge = document.getElementById("questBadge");
  if (count > 0) { badge.textContent = count; badge.classList.remove("hidden"); } else badge.classList.add("hidden");
}
function renderQuests() {
  ensureFields();
  checkDailyReset();
  renderCityIntro();

  document.getElementById("dailyResetTime").textContent = timeTillMidnight();

  var dList = document.getElementById("dailyQuestList");
  dList.innerHTML = "";

  var dailyActive = [];
  player.dailyQuests.forEach(function(qid) {
    var q = dailyQuest(qid);
    if (!q) return;
    var p = getDailyQuestProgress(q);
    if (player.dailyClaimed.indexOf(q.id) < 0) dailyActive.push({ q: q, p: p, done: p >= q.target });
  });

  dailyActive.sort(function(a, b) {
    if (a.done && !b.done) return -1;
    if (!a.done && b.done) return 1;
    return (b.p / b.q.target) - (a.p / a.q.target);
  });

  if (dailyActive.length === 0) {
    dList.innerHTML = "<p style='color:#725333;font-size:13px;'>Все ежедневные квесты выполнены! 🎉</p>";
  }

  dailyActive.forEach(function(dq) {
    var q = dq.q;
    var c = Math.min(dq.p, q.target);
    var pct = Math.floor(c / q.target * 100);
    var div = document.createElement("div");
    div.className = "quest daily" + (dq.done ? " done" : "");
    var h = "<div class='quest-title'>" + q.name + "</div><div class='quest-desc'>" + q.desc + "</div><div class='quest-reward'>Награда: " + q.rewardMoney + " монет" + (q.rewardPct > 0 ? ", " + q.rewardPct + "% опыта уровня" : "") + "</div><div class='quest-progress-bar'><div class='" + (dq.done ? "full" : "") + "' style='width:" + pct + "%'></div></div><div class='quest-progress-text'>" + c + " / " + q.target + "</div>";
    if (!dq.done && !player.dailyReplaced && q.key) h += "<button onclick='replaceDailyQuest(\""+q.id+"\")'>Заменить (1 раз в день)</button>";
    if (dq.done) h += "<button onclick='claimDailyQuest(\"" + q.id + "\")' style='margin-top:6px;background:#eed7a9;border-color:#16604d;color:#16604d;'>Забрать награду</button>";
    div.innerHTML = h;
    dList.appendChild(div);
  });

  function sortQuestItems(a, b) {
    var ad = a.p >= a.q.target;
    var bd = b.p >= b.q.target;
    if (ad && !bd) return -1;
    if (!ad && bd) return 1;
    return (b.p / b.q.target) - (a.p / a.q.target);
  }

  function renderQuestList(arr, listId, emptyText) {
    var list = document.getElementById(listId);
    if (!list) return;
    list.innerHTML = "";

    if (arr.length === 0) {
      list.innerHTML = "<p style='color:#725333;font-size:13px;'>" + emptyText + "</p>";
      return;
    }

    arr.forEach(function(aq) {
      var q = aq.q;
      var c = Math.min(aq.p, q.target);
      var pct = Math.floor(c / q.target * 100);
      var done = aq.p >= q.target;
      var div = document.createElement("div");
      div.className = "quest" + (done ? " done" : "");
      var h = "<div class='quest-title'>" + q.name + "</div><div class='quest-desc'>" + q.desc + "</div><div class='quest-reward'>Награда: " + q.rewardMoney + " монет" + (q.rewardPct > 0 ? ", " + q.rewardPct + "% опыта уровня" : "") + "</div><div class='quest-progress-bar'><div class='" + (done ? "full" : "") + "' style='width:" + pct + "%'></div></div><div class='quest-progress-text'>" + c.toLocaleString() + " / " + q.target.toLocaleString() + "</div>";
      if (done) h += "<button onclick='claimQuest(\"" + q.id + "\")' style='margin-top:6px;background:#eed7a9;border-color:#16604d;color:#16604d;'>Забрать награду</button>";
      div.innerHTML = h;
      list.appendChild(div);
    });
  }

  var mainActive = [];
  var locationActive = [];
  var completed = [];
  if(cityIntroStep()>CITY_INTRO_STEPS.length)completed.push({name:"Новый житель",rewardMoney:CITY_INTRO_REWARD,rewardPct:0});

  QUEST_TABLE.forEach(function(q) {
    if (player.questsClaimed.indexOf(q.id) >= 0) {
      completed.push(q);
    } else {
      var item = { q: q, p: getQuestProgress(q) };
      if (q.type === "locationKills") locationActive.push(item);
      else mainActive.push(item);
    }
  });

  mainActive.sort(sortQuestItems);
  locationActive.sort(sortQuestItems);

  renderQuestList(mainActive, "questActiveList", "Все основные квесты выполнены! 🏆");
  renderQuestList(locationActive, "locationQuestList", "Локационных квестов пока нет.");

  var cList = document.getElementById("questCompletedList");
  cList.innerHTML = "";

  if (completed.length === 0) {
    cList.innerHTML = "<p style='color:#725333;font-size:13px;'>Пока нет выполненных основных квестов.</p>";
  } else {
    completed.forEach(function(q) {
      var div = document.createElement("div");
      div.className = "quest claimed";
      div.innerHTML = "<div class='quest-title'>✔ " + q.name + "</div><div class='quest-claimed-info'>Получено: " + q.rewardMoney + " монет" + (q.rewardPct > 0 ? ", " + q.rewardPct + "% опыта уровня" : "") + "</div>";
      cList.appendChild(div);
    });
  }

  switchQuestTab(currentQuestTab);
}
function claimQuest(qid) {
  ensureFields();
  var q = QUEST_TABLE.find(function(x) { return x.id === qid; });
  if (!q || player.questsClaimed.indexOf(qid) >= 0 || getQuestProgress(q) < q.target) return;
  player.questsClaimed.push(qid);
  player.money += q.rewardMoney;
  var exp = questExp(q);
  if (exp > 0 && player.level < MAX_LEVEL) { player.exp += exp; checkProgress(); }
  save(); renderQuests(); renderHome();
}
function replaceDailyQuest(qid) {
  ensureFields(); checkDailyReset();
  const q=dailyQuest(qid);
  if(!q?.key || player.dailyReplaced || !player.dailyQuests.includes(qid) ||
     player.dailyClaimed.includes(qid) || getDailyQuestProgress(q)>=q.target) return;
  const pool=dailyCandidates(player.level, [...(player.dailyYesterday||[]), ...player.dailyQuests])
    .filter(x=>!x.rare && x.rewardMoney<=q.rewardMoney);
  if(!pool.length) { alert("Нет другого доступного задания с такой наградой."); return; }
  const next=dailyPick(pool);
  player.dailyQuests=player.dailyQuests.map(id=>id===qid?next.id:id);
  player.dailyReplaced=true;
  save(); renderQuests();
}
function claimDailyQuest(qid) {
  ensureFields(); checkDailyReset();
  var q = dailyQuest(qid);
  if (!q || !player.dailyQuests.includes(qid) || player.dailyClaimed.indexOf(qid) >= 0 || getDailyQuestProgress(q) < q.target) return;
  player.dailyClaimed.push(qid);
  player.money += q.rewardMoney;
  var exp = questExp(q);
  if (exp > 0 && player.level < MAX_LEVEL) { player.exp += exp; checkProgress(); }
  save(); renderQuests(); renderHome();
}

var currentShopTab = "weapons";
var currentShopLevel = 1;
var SHOP_CATEGORIES = {
  weapons:{title:"Оружейная лавка",desc:"Одноручное оружие можно взять в любую руку. Двуручное занимает обе.",filter:function(t){return t.slot==="weapon";}},
  potions: { title: "🧪 Зелья лечения", desc: "Восстанавливают HP. Используются ТОЛЬКО вне боя.", isPotions: true },
  knives: { title: "🗡 Ножи и кастеты", desc: "Быстрое оружие для ловких бойцов.", filter: function(d) { return d.slot === "weapon" && d.type === "knives"; } },
  swords: { title: "⚔ Мечи", desc: "Классическое оружие воина.", filter: function(d) { return d.slot === "weapon" && d.type === "swords"; } },
  axes: { title: "🪓 Топоры и секиры", desc: "Мощное оружие для силы.", filter: function(d) { return d.slot === "weapon" && d.type === "axes"; } },
  clubs: { title: "🔨 Дубины и булавы", desc: "Тяжёлое дробящее оружие.", filter: function(d) { return d.slot === "weapon" && d.type === "clubs"; } },
  helmet: { title: "🪖 Шлемы", desc: "Защита головы.", filter: function(d) { return d.slot === "head"; } },
  shield: { title: "🛡 Щиты", desc: "Броня всех пяти зон. Третий блок даёт «Глухая оборона».", filter: function(d) { return d.slot === "shield"; } },
  wrists: { title: "🥊 Рукавицы", desc: "Защита и бонусы для кистей рук.", filter: function(d) { return d.slot === "wrists"; } },
  bracers: { title: "🥊 Наручи", desc: "Дополнительные бонусы для рук.", filter: function(d) { return d.slot === "bracers"; } },
  chest: { title: "🛡 Нагрудники", desc: "Основная защита корпуса.", filter: function(d) { return d.slot === "chest"; } },
  belt: { title: "🪢 Пояса", desc: "Дополнительная защита и бонусы.", filter: function(d) { return d.slot === "belt"; } },
  legs: { title: "👢 Обувь", desc: "Защита ног и бонусы уворота.", filter: function(d) { return d.slot === "legs"; } },
  greaves: { title: "🦿 Поножи", desc: "Защита ног и коленей.", filter: function(d) { return d.slot === "greaves"; } },
  earrings: { title: "👂 Серьги", desc: "Украшения для ушей. Дают бонусы к криту, увороту, МФ.", filter: function(d) { return d.slot === "earring"; } },
  amulets: { title: "📿 Амулеты", desc: "Нательные украшения. Дают бонусы к защите и характеристикам.", filter: function(d) { return d.slot === "amulet"; } },
  rings: { title: "💍 Кольца", desc: "Можно носить два кольца одновременно.", filter: function(d) { return d.slot === "ring1" || d.slot === "ring2"; } },
  scrolls: { title: "📜 Свитки заточки", desc: "Для улучшения экипировки.", isScrolls: true }
};
