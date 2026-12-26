"use strict";
const CITY_INTRO_REWARD=3;
const LEGACY_CITY_INTRO_STEPS=[
  {event:"start",name:"Замок",text:"Управляющий замком: «Добро пожаловать! Прежде чем отправляться в бой, познакомьтесь с нашим городом.»"},
  {event:"hall",name:"Ратуша",text:"Загляните в ратушу и почитайте городские вести.",target:"#council"},
  {event:"try",name:"Торговые ряды",text:"Осмотрите оружие или доспехи и примерьте любую вещь. Покупать ничего не нужно.",target:"#square .bazaar"},
  {event:"forge",name:"Кузница",text:"Посетите кузнеца. Здесь чинят снаряжение и улучшают вещи.",target:"#square .smith"},
  {event:"arena",name:"Арена",text:"Посмотрите, какие виды боёв доступны на арене. Вступать в бой необязательно.",target:"#square .arena"},
  {event:"gates",name:"Городские ворота",text:"Выйдите к воротам и осмотрите список загородных локаций. Не нужно нападать на зверей.",target:"#gates"},
  {event:"return",name:"Возвращение в замок",text:"Управляющий ждёт вашего возвращения. Зайдите в замок за наградой.",target:"#square .palace"}
];

// Новые герои знакомятся также с паспортом, рюкзаком и квестами.
// Незавершённый старый маршрут остаётся неизменным, а полученная награда не повторяется.
const CITY_INTRO_STEPS=[
  {event:"start",name:"Встреча со старцем",text:"Здравствуй, путник! Позволь мне показать тебе наш город."},
  {event:"home",name:"Персонаж",text:"Начнём с самого главного. Открой паспорт персонажа. Здесь ты увидишь здоровье, опыт и характеристики своего героя. Набирай опыт в боях, распределяй полученные очки, а после ранений дай герою восстановиться.",tab:"home",target:'button[data-tab="home"]'},
  {event:"bag",name:"Рюкзак",text:"Загляни в рюкзак. Здесь лежат вещи и припасы, а рядом — надетая экипировка. Надеть или снять вещь можно здесь. Пока покупать ничего не нужно.",tab:"bag",target:'button[data-tab="bag"]'},
  {event:"hall",name:"Ратуша",text:"В ратуше вывешивают городские вести. Загляни туда — там узнаешь, что происходит в городе.",target:"#council"},
  {event:"castle",name:"Замок и квесты",text:"В замке найдёшь поручения: ежедневные, основные и задания локаций. Выполняй их в своё удовольствие, затем забирай награду.",target:"#square .palace"},
  {event:"try",name:"Торговые ряды",text:"Торговцы покажут тебе оружие, доспехи и цены. Выбери любую вещь и нажми «Примерить» — это бесплатно и не меняет снаряжение.",target:"#square .bazaar"},
  {event:"forge",name:"Кузница",text:"У кузнеца чинят изношенные вещи за серебро, затачивают оружие и укрепляют броню. Посмотри, как устроена мастерская. Тратить монеты не нужно.",target:"#square .smith"},
  {event:"arena",name:"Арена",text:"На арене пять видов боёв: тренировочные без потерь и наград, физические на кулаках, дуэли один на один, групповые 2×2 и 3×3, хаотичные со случайными командами. Посмотри заявки, но не вступай в бой ради поручения.",target:"#square .arena"},
  {event:"gates",name:"Городские ворота",text:"За воротами — лес с нулевого уровня, пещеры с третьего и кладбище с шестого. Есть и боссы: Директор со второго, Король с третьего. Взгляни на список локаций, не рискуя здоровьем.",target:"#gates"},
  {event:"return",name:"Возвращение в замок",text:"Вот и всё, путник. Теперь ты знаешь наш город. Вернись в замок — я приготовил тебе маленькую награду.",target:"#square .palace"}
];
function cityIntroRoute(){
  return player?.cityIntroStep>0&&player.cityIntroVersion!==2?LEGACY_CITY_INTRO_STEPS:CITY_INTRO_STEPS;
}
function cityIntroStep(){
  const n=player?.cityIntroStep;
  return Number.isInteger(n)&&n>=0&&n<=cityIntroRoute().length+1?n:0;
}
function advanceCityIntro(event){
  const step=cityIntroStep(),route=cityIntroRoute();
  if(!player||enemy||route[step]?.event!==event)return false;
  if(step===0){player.cityIntroVersion=2;player.mentorCollapsed=false;}
  player.cityIntroStep=step+1;
  save();
  renderCityIntro();
  updateQuestBadge();
  window.questNotice?.("Новый житель · "+(step+1)+"/"+route.length);
  return true;
}
function mentorAvailable(){
  if(!player||enemy)return false;
  if(currentTab==="fight"&&arena13.waiting){alert("Сначала заверши сбор участников или выйди из заявки.");return false;}
  return true;
}
function openCityIntroTarget(){
  if(!mentorAvailable())return;
  const step=cityIntroRoute()[cityIntroStep()];
  if(!step)return;
  if(step.event==="start"){openMentor();return;}
  if(step.tab){switchTab(step.tab);return;}
  if(typeof livingCity!=="undefined")livingCity.enter(livingCity.districtFor(step.target));else switchTab("city");
  document.querySelector(step.target)?.click();
}
function claimCityIntro(){
  const n=cityIntroRoute().length;
  if(!player||enemy||currentTab!=="quests"||cityIntroStep()!==n)return;
  player.cityIntroStep=n+1;
  player.money+=CITY_INTRO_REWARD;
  save();renderQuests();renderHome();
}
function mentorAction(){
  if(!mentorAvailable())return;
  const step=cityIntroStep(),n=cityIntroRoute().length;
  document.getElementById("mentorDialog")?.close?.();
  if(step===0){advanceCityIntro("start");return;}
  if(step===n){if(currentTab!=="quests")switchTab("quests");claimCityIntro();return;}
  openCityIntroTarget();
}
function pauseMentor(){
  if(!player)return;
  document.getElementById("mentorDialog")?.close?.();
  player.mentorCollapsed=true;save();renderCityIntroHint();renderMentorGuide();
}
function mentorText(route,step){
  return step===route.length?"Теперь ты знаешь наш город. Пусть он станет твоим домом!":route[step].text;
}
function openMentor(){
  if(!mentorAvailable())return;
  const route=cityIntroRoute(),step=cityIntroStep(),n=route.length;
  if(step>n)return;
  if(player.mentorCollapsed&&step>0){player.mentorCollapsed=false;save();renderCityIntroHint();renderMentorGuide();}
  const dialog=document.getElementById("mentorDialog");
  if(!dialog)return;
  const greeting=step===0;
  dialog.innerHTML='<header class="mentorRibbon">❧ '+(greeting?'Встреча со старцем':'Старый странник')+' ☙</header><div class="mentorBody"><div class="mentorLeft"><img src="mentor.webp" alt="Седой старец с посохом"><strong>Старый странник</strong><small>Хранитель городских историй</small></div><article>'+
    '<h2>'+(greeting?'Здравствуй, путник!':step===n?'Поздравляю!':route[step].name)+'</h2>'+
    '<p>'+(greeting?'Вижу, ты впервые в нашем городе. Не спеши хвататься за меч. Позволь мне показать тебе улицы, ремесленников и арену.':mentorText(route,step))+'</p>'+
    '<div class="mentorQuest"><b>Новый житель</b><p>'+(greeting?'Познакомься с персонажем, рюкзаком, городом и миром за его воротами.':step+' / '+n+' шагов')+'</p><small>Награда: 3 серебра · без покупок и боёв</small></div>'+
    '<div class="mentorActions"><button id="mentorAccept" onclick="mentorAction()">'+(greeting?'Принять поручение':step===n?'Забрать награду':'Перейти: '+route[step].name)+'</button><button id="mentorLater" onclick="pauseMentor()">Позже</button></div><small class="mentorNote">Ты можешь продолжить знакомство в любое время.</small></article></div>';
  if(!dialog.open)dialog.showModal?.();
}
function greetNewHero(){
  if(!player||player.mentorWelcomeSeen)return;
  player.mentorWelcomeSeen=true;
  save();openMentor();
}
function renderCityIntroHint(){
  const hint=document.getElementById("cityIntroHint");
  if(!hint||!player)return;
  const route=cityIntroRoute(),step=cityIntroStep(),n=route.length;
  const strip=document.getElementById("cityJourney"),collapsed=!!player.mentorCollapsed;
  hint.hidden=step>n;strip.hidden=step>n;strip.classList[collapsed?"add":"remove"]("collapsed");
  hint.textContent="Старый странник · Новый житель "+Math.min(step,n)+"/"+n;
  document.getElementById("cityJourneyNext").textContent=step===n?"Награда готова":"Следующая остановка: "+(route[step]?.name||"");
  document.getElementById("cityJourneyGo").textContent=step===0?"Знакомство":step===n?"Забрать награду":"Продолжить";
  // A new player must see the greeting instead of accepting through the short bar.
  document.getElementById("cityJourneyGo").onclick=step===0||collapsed?openMentor:mentorAction;
  document.getElementById("cityJourneyPause").hidden=collapsed;
}
function renderMentorGuide(){
  if(!player)return;
  const route=cityIntroRoute(),step=cityIntroStep(),n=route.length,active=step>0&&step<=n,paused=!!player.mentorCollapsed;
  const guide=document.getElementById("mentorGuide"),mobile=document.getElementById("mentorMobile");
  if(!guide||!mobile)return;
  mobile.hidden=step>n||currentTab==="city";
  mobile.textContent="Наставник · "+(route[step]?.name||"Награда");
  guide.hidden=!active||currentTab==="city";
  guide.innerHTML=!active?"":paused?'<button class="mentorResume" onclick="openMentor()">Продолжить знакомство</button>':
    '<header class="mentorRibbon">❧ Старый странник ☙</header><div class="guideIntro"><img src="mentor.webp" alt=""><div><b>Новый житель</b><small>'+step+' / '+n+' · '+(route[step]?.name||"Награда")+'</small></div></div><p>'+mentorText(route,step)+'</p><button class="guideGo" onclick="mentorAction()">'+(step===n?'Забрать награду':'Перейти: '+route[step].name)+'</button><button class="mentorPause" onclick="pauseMentor()">Свернуть подсказку</button>';
  document.querySelectorAll(".mentorHighlight").forEach(el=>el.classList.remove("mentorHighlight"));
  if(!active||paused||enemy||step===n)return;
  const next=route[step];
  const districtLink=!next.tab&&currentTab==="city"&&typeof livingCity!=="undefined"&&document.querySelector("#square")?.dataset.district!==livingCity.districtFor(next.target)?'button[data-go="'+livingCity.districtFor(next.target)+'"]':null;
  const target=districtLink||(next.tab||currentTab==="city"?next.target:'button[data-tab="city"]');
  document.querySelector(target)?.classList.add("mentorHighlight");
}
function renderCityIntro(){
  renderCityIntroHint();renderMentorGuide();
  const box=document.getElementById("cityIntroQuest");
  if(!box||!player)return;
  const route=cityIntroRoute(),step=cityIntroStep(),n=route.length,done=step===n;
  box.hidden=step>n;
  if(box.hidden){box.innerHTML="";return;}
  const next=route[step];
  box.innerHTML='<article class="quest'+(done?' done':'')+'"><img class="questMentorArt" src="mentor.webp" alt=""><div class="quest-title">Сюжет · Новый житель</div>'+
    '<p class="quest-desc">'+mentorText(route,step)+'</p>'+
    '<div class="quest-reward">Разовая награда: '+CITY_INTRO_REWARD+' серебра</div>'+
    '<div class="quest-progress-bar" role="progressbar" aria-label="Знакомство с городом" aria-valuemin="0" aria-valuemax="'+n+'" aria-valuenow="'+step+'"><div class="'+(done?'full':'')+'" style="width:'+Math.floor(step/n*100)+'%"></div></div>'+
    '<div class="quest-progress-text">'+step+' / '+n+(done?' · Завершено':' · Далее: '+next.name)+'</div>'+
    '<button id="cityIntroAction" onclick="'+(done?'claimCityIntro()':'openCityIntroTarget()')+'">'+
      (done?'Забрать награду':step===0?'Начать знакомство':'Перейти: '+next.name)+'</button>'+
    '<details><summary>Маршрут</summary><ol>'+route.map((s,i)=>'<li>'+(i<step?'✓ ':'')+s.name+'</li>').join('')+'</ol></details></article>';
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
  var count = cityIntroStep()===cityIntroRoute().length?1:0;
  QUEST_TABLE.forEach(function(q) { if (player.questsClaimed.indexOf(q.id) < 0 && getQuestProgress(q) >= q.target) count++; });
  if (player.dailyQuests) player.dailyQuests.forEach(function(qid) {
    var q = dailyQuest(qid);
    if (q && player.dailyClaimed.indexOf(qid) < 0 && getDailyQuestProgress(q) >= q.target) count++;
  });
  var badge = document.getElementById("questBadge");
  if (count > 0) { badge.textContent = count; badge.classList.remove("hidden"); } else badge.classList.add("hidden");
}
// Navigation only: never join a fight, buy, collect or claim anything automatically.
function questDestination(q) {
  const special={
    d_team1:"group",d_chaos1:"chaos",d_duel3:"duel",
    d_forest2:"forest",d_forest3:"forest",d_material1:"forest",d_elite1:"forest",d_caves2:"caves",
    d_work1:"work",d_heal3:"heal",d_buy1:"shop",d_upgrade1:"forge"
  };
  const id=q.type==="locationKills"?q.location:q.type==="buys"?"shop":q.type==="equipped"?"bag":special[q.id]||"fight";
  const label={fight:"Арена",group:"Групповые бои",chaos:"Хаотичные бои",duel:"Дуэли",forest:"Лес",caves:"Пещеры",graveyard:"Кладбище",work:"Работа",heal:"Целитель",shop:"Торговые ряды",forge:"Кузница",bag:"Рюкзак"}[id];
  const loc=LOCATIONS.find(l=>l.id===id);
  return {id,label,location:!!loc,minLevel:Math.max(q.minLevel||0,loc?.minLevel||0,id==="work"?WORK_MIN_LEVEL:id==="duel"?DUEL_MIN_LEVEL:0)};
}
function questGoButton(q) {
  const dest=questDestination(q);
  if(!dest.label)return "";
  const locked=player.level<dest.minLevel;
  return "<button type='button' class='questGo' "+(locked?"disabled":"onclick='goQuest(\""+q.id+"\")'")+" >"+(locked?"С "+dest.minLevel+" ур.: "+dest.label:dest.id==="fight"?"Перейти на арену":"Перейти: "+dest.label)+"</button>";
}
function goQuest(id) {
  if(!player||enemy||arena13.waiting)return;
  const daily=dailyQuest(id),q=daily||QUEST_TABLE.find(x=>x.id===id);
  if(!q)return;
  if(daily?(!player.dailyQuests.includes(id)||player.dailyClaimed.includes(id)||getDailyQuestProgress(q)>=q.target):
    (player.questsClaimed.includes(id)||getQuestProgress(q)>=q.target))return;
  const d=questDestination(q);
  if(!d.label||player.level<d.minLevel)return;
  if(d.location){arena13.gates();if(d.id!=="forest")switchLocation(d.id);return;}
  if(["group","duel","chaos"].includes(d.id)){
    switchTab("fight");document.querySelector('[data-mode="'+d.id+'"]')?.click();return;
  }
  if(d.id==="work"||d.id==="heal"){
    switchTab("home");document.getElementById(d.id+"Section")?.scrollIntoView({block:"start"});return;
  }
  switchTab(d.id);
}

function renderQuests() {
  ensureFields();
  if(typeof renderFishQuest==="function")renderFishQuest();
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
    h += "<div class='questActions'>";
    if (!dq.done) h += questGoButton(q);
    if (!dq.done && !player.dailyReplaced && q.key) h += "<button onclick='replaceDailyQuest(\""+q.id+"\")'>Заменить (1 раз в день)</button>";
    if (dq.done) h += "<button onclick='claimDailyQuest(\"" + q.id + "\")' style='margin-top:6px;background:#eed7a9;border-color:#16604d;color:#16604d;'>Забрать награду</button>";
    h += "</div>";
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
      h += "<div class='questActions'>";
      if (!done) h += questGoButton(q);
      if (done) h += "<button onclick='claimQuest(\"" + q.id + "\")' style='margin-top:6px;background:#eed7a9;border-color:#16604d;color:#16604d;'>Забрать награду</button>";
      h += "</div>";
      div.innerHTML = h;
      list.appendChild(div);
    });
  }

  var mainActive = [];
  var locationActive = [];
  var completed = [];
  if(cityIntroStep()>cityIntroRoute().length)completed.push({name:"Новый житель",rewardMoney:CITY_INTRO_REWARD,rewardPct:0});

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
    if(typeof fishQuestStage!=="function"||fishQuestStage()!==2)cList.innerHTML = "<p style='color:#725333;font-size:13px;'>Пока нет выполненных основных квестов.</p>";
  } else {
    completed.forEach(function(q) {
      var div = document.createElement("div");
      div.className = "quest claimed";
      div.innerHTML = "<div class='quest-title'>✔ " + q.name + "</div><div class='quest-claimed-info'>Получено: " + q.rewardMoney + " монет" + (q.rewardPct > 0 ? ", " + q.rewardPct + "% опыта уровня" : "") + "</div>";
      cList.appendChild(div);
    });
  }

  if(typeof livingCity!=="undefined"&&livingCity.history()){if(!completed.length)cList.innerHTML="";cList.insertAdjacentHTML("beforeend",livingCity.history());}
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
  fishingSupplies: {title:"Рыбалка",desc:"Снасти и наживка",isFishing:true},
  scrolls: { title: "📜 Свитки заточки", desc: "Для улучшения экипировки.", isScrolls: true }
};
