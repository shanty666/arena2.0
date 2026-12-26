"use strict";
// Local preview: never present simulated residents as real player rankings.
const cityFame=(()=>{
 const day=86400000;
 const categories=[['fights','Бои','Завершённые бои'],['wins','Победы','Одержанные победы'],['xp','Боевой опыт','Полученный в боях XP']];
 const weekStart=(now=Date.now())=>Math.floor((now+3*day)/(7*day))*7*day-3*day; // Monday, UTC
 const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
 function totals(p=player,now=Date.now()){
  const week=weekStart(now),s=p?.cityFame;
  return s?.week===week?{week,fights:count(s.fights),wins:count(s.wins),xp:count(s.xp)}:{week,fights:0,wins:0,xp:0};
 }
 function record(h,p=player,now=Date.now()){
  if(!p||!h||h.cityCounted||!['win','loss','draw'].includes(h.result)||h.mode==='practice')return false;
  const s=totals(p,now);s.fights++;if(h.result==='win')s.wins++;s.xp+=count(h.xp);
  h.cityCounted=true;p.cityFame=s;return true;
 }
 let selected='fights',expanded=false;
 function render(){
  const box=document.getElementById('cityFame');if(!box||!player)return;
  const s=totals(),cat=categories.find(c=>c[0]===selected);
  const details='<h3>Герои недели · номинации</h3><div class="fameTabs" aria-label="Номинации">'+categories.map(([id,label])=>'<button type="button" aria-pressed="'+(id===selected)+'" onclick="cityFame.select(\''+id+'\')">'+label+'</button>').join('')+'</div><p class="fameSubtitle">'+cat[2]+'</p><ol class="famePodium">'+['🥇','🥈','🥉'].map((m,i)=>'<li><span aria-hidden="true">'+m+'</span><b>Место '+(i+1)+'</b><small>Нет данных</small></li>').join('')+'</ol><div class="famePersonal"><b>Личный итог: '+s[selected].toLocaleString('ru')+'</b><small>Учёт с обновления</small></div><p class="fameNote">Общий ТОП-3 появится с онлайн-сервером. Сейчас — личный итог без тренировок; неделя начинается в понедельник (UTC).</p><button onclick="switchTab(\'leaderboard\')">Рейтинг арены (тестовый)</button>';
  const compact='<div class="compactFameRow"><div class="compactFameTitle"><span aria-hidden="true">🏆</span><div><h3>Доска славы</h3><small>Герои недели · личные итоги</small></div></div>'+categories.map(([id,label])=>'<div class="compactFameMetric"><small>'+label+'</small><b>'+s[id].toLocaleString('ru')+'</b></div>').join('')+'<button type="button" id="fameExpand" aria-expanded="'+expanded+'" aria-controls="fameDetails" onclick="cityFame.toggle()">'+(expanded?'Свернуть рейтинг ▴':'Открыть рейтинг ›')+'</button></div><p class="compactFameNote">Общий ТОП-3 появится с онлайн-сервером.</p>';
  stableActionHTML(box,compact+'<section id="fameDetails"'+(expanded?'':' hidden')+'>'+details+'</section>');
 }
 function toggle(){expanded=!expanded;render();const btn=document.getElementById('fameExpand');btn?.focus({preventScroll:true});if(expanded)document.getElementById('fameDetails')?.scrollIntoView({block:'nearest'});else{const map=document.getElementById('districtMap');if(map)map.scrollTop=0;}}
 function select(id){if(!categories.some(c=>c[0]===id))return;selected=id;render();document.querySelector('#cityFame [aria-pressed=true]')?.focus({preventScroll:true});}
 return {weekStart,totals,record,render,select,toggle};
})();
function cityOpenWork(){switchTab('home');if(currentTab==='home')document.getElementById('workSection')?.scrollIntoView({block:'start'});}
function cityOpenMine(){if(player?.level<3)return;arena13.gates();expedition.open();}
function cityTodayRows(p=player,now=Date.now()){
 if(!p)return [];
 const rows=[],add=(name,status,action,label='Перейти')=>rows.push({name,status,action,label});
 const busy=fishBusy();
 const ongoingWork=p.workShift&&p.workEndTime>now;
 if(p.level>=1){
  const catches=fishRecent(p.fishing?.catches,now);
  const status=fishingActive(p,now)?'Идёт заброс · '+fishTime(p.fishing.cast.end-now):busy||gatheringActive(p,now)||ongoingWork?'Герой занят':!fishRodBonus(p)?'Получить первую удочку':!(p.fishing?.bait>0)?'Нужна наживка':catches.length>=FISH_LIMIT?'Улов через '+fishTime(Math.min(...catches)+FISH_WINDOW-now):'Можно ловить · '+(FISH_LIMIT-catches.length)+' из '+FISH_LIMIT;
  add('Рыбалка',status,"switchTab('fishing')");
 }
 if(p.level>=3){
  const quota=getWorkQuota(now);
  const work=p.workShift?(ongoingWork?'Смена идёт · '+formatWorkTime(p.workEndTime-now):'Смена завершена, награда ждёт'):busy||gatheringActive(p,now)||fishingActive(p,now)?'Герой занят':quota.remaining>=4?'Можно начать · '+quota.remaining+' ч':'Следующая смена через '+formatWorkTime(quota.nextIn);
  add('Работа',work,'cityOpenWork()');
  const active=gatheringActive(p,now),history=gatherHistory(p,now);
  const gathering=active?'Сбор идёт · '+gatherCountdown():busy||ongoingWork||fishingActive(p,now)?'Герой занят':history.length>=GATHER_LIMIT?'Следующий сбор через '+formatWorkTime(Math.min(...history)+GATHER_WINDOW-now):'Доступно '+(GATHER_LIMIT-history.length)+' из '+GATHER_LIMIT;
  add('Мирный сбор',gathering,"switchTab('lumber')",'Лес');
  rows[rows.length-1].secondary="switchTab('mine')";
  const wait=Math.max(0,(p.mineExpedition?.startedAt??-86400000)+86400000-now);
  add('Штольня',expedition.active()?'Поход продолжается':wait>0?'Новый поход через '+formatWorkTime(wait):busy||ongoingWork||active||fishingActive(p,now)?'Герой занят':'Новый поход доступен','cityOpenMine()');
 }
 const original=Number(livingCity.stories.some(s=>livingCity.stage(s,p)<s.steps.length));
 const extra=cityStories2.stories.filter(s=>{const step=cityStories2.stage(s,p);return step&&step!=='done';}).length;
 const mystery=livingCity.mysteryStage(p);
 const count=original+extra+Number(!!mystery&&mystery!=='done');
 if(count)add('Городские истории',count+' доступно или начато',"switchTab('quests');switchQuestTab('story')",'Квесты');
 if(p.level<3)add('Новые занятия',p.level===0?'Рыбалка с 1-го, ремёсла с 3-го уровня':'Работа, сбор и штольня с 3-го уровня',null);
 return rows;
}
function cityHighlights(district=document.getElementById('square')?.dataset.district){
 const box=document.getElementById('cityToday'),fame=document.getElementById('cityFame');if(!box||!fame||!player)return;
 box.hidden=fame.hidden=district!=='plaza';if(box.hidden)return;
 const html=cityTodayRows().map(r=>'<div class="todayRow"><div><b>'+esc(r.name)+'</b><small>'+esc(r.status)+'</small></div>'+(r.action?'<div class="todayActions"><button onclick="'+r.action+'">'+r.label+'</button>'+(r.secondary?'<button onclick="'+r.secondary+'">Шахта</button>':'')+'</div>':'')+'</div>').join('');
 const content=document.getElementById('cityTodayRows');if(content.dataset.markup!==html){
  const action=content.contains(document.activeElement)?document.activeElement.getAttribute('onclick'):null;
  content.dataset.markup=html;content.innerHTML=html;
  if(action)Array.from(content.querySelectorAll('button')).find(b=>b.getAttribute('onclick')===action)?.focus({preventScroll:true});
 }
 if(typeof heroJournal!=="undefined"){const n=heroJournal.orderSummary();document.getElementById('todayOrdersBtn').textContent='Доска заказов'+(n?' · '+n:'');}
 cityFame.render();
}
