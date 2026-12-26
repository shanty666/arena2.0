"use strict";
// Five independent local adventures. Each finished ID contributes exactly once to the title.
const cityStories2=(()=>{
 const places={tavern:"Таверна",hall:"Ратуша",forge:"Кузница",gates:"Городские ворота",carpenter:"Плотник",lumber:"Лесозаготовки",mine:"Безопасная шахта"};
 const stories=[
  {id:"boar",name:"Кабан у огорода",level:0,total:4,hunt:{location:"forest",names:["Кабан-секач"],species:"boar",next:"return"},steps:{
   offer:["tavern",1,"Хозяин: «Неурожай нынче ни при чём: кто-то каждую ночь топчет огород. Если так пойдёт, к ярмарке без запасов останемся».",[["tracks","Выслушать трактирщика"]]],
   tracks:["gates",2,"Стражник показывает вывороченные корни и тяжёлые следы кабана, уходящие к лесу. Тропа ведёт к зверю.",[["hunt","Осмотреть следы"]]],
   hunt:["gates",3,"Кабан-секач вышел из леса к городским огородам. Найди его по следам и победи. Это обычный лесной бой, без дополнительных выплат.",[]],
   return:["tavern",4,"Трактирщик: «Теперь можно спокойно собирать урожай. Остатки запасов я сохраню. Подскажи, кого поддержать первым?»",[["pantry","Восполнить кладовую таверны"],["neighbors","Поделиться с нуждающимися соседями"]]]
  },endings:{pantry:"Трактирщик пополнил кладовую и обещал горячий ужин путникам.",neighbors:"Соседи получили помощь с запасами; огороды вновь под защитой."}},
  {id:"lynx",name:"Следы рыси",level:1,total:4,hunt:{location:"forest",names:["Рысь"],species:"lynx",next:"report"},steps:{
   offer:["tavern",1,"Посетители спорят: рысь якобы подбирается к воротам. Лесник считает, что зверь напуган чем-то в лесу. Кто прав?",[["marks","Расспросить лесника"]]],
   marks:["forge",2,"Борислав осматривает обрывок металлической петли: «Старая охотничья ловушка. Зверь рванулся от неё к городу».",[["choose","Узнать происхождение следов"]]],
   choose:["gates",3,"Стражник видел рысь у кромки леса. Можно убрать опасную петлю и дать зверю уйти или выйти на охоту, если считаешь его угрозой.",[["peace","Осмотреть старую ловушку"],["hunt","Выследить рысь"]]],
   peace:["gates",3,"Лесник снимает пустую петлю. Свежие следы уходят прочь от города: рысь больше не ищет пути к стене.",[["report","Помочь леснику снять петлю"],["hunt","Всё же пойти на охоту"]]],
   hunt:["gates",3,"Следы ведут к лесной рыси. Победи зверя или вернись к мирному решению.",[["peace","Вернуться к ловушке"]]],
   report:["hall",4,"Писарь выслушивает рассказ. Стало ясно, почему рысь подходила к воротам: её напугала старая ловушка.",[["record","Записать правдивую историю"]]]
  },endings:{record:"В хронике записали правду о рыси и старой ловушке."}},
  {id:"shield",name:"Щит старого стражника",level:2,total:5,hunt:{location:"forest",names:["Лесной медведь"],species:"bear",next:"crest"},steps:{
   offer:["hall",1,"Старый стражник: «В молодости я там потерял щит, когда прикрывал раненого товарища от медведя. Помню лишь клеймо мастера. Не могу вернуться на ту тропу сам».",[["smith","Выслушать ветерана"]]],
   smith:["forge",2,"Борислав узнаёт старое клеймо: «Этот щит ковали до моего рождения. Герб должен был уцелеть среди корней».",[["hunt","Узнать, где искать герб"]]],
   hunt:["gates",3,"На заброшенной тропе по-прежнему бродит лесной медведь. Победи его и разыщи старое клеймо.",[]],
   crest:["forge",4,"Кузнец берёт найденный заржавевший обломок: «Смотри, герб уцелел! Вот настоящее свидетельство той истории».",[["return","Показать находку кузнецу"]]],
   return:["hall",5,"Ветеран узнаёт герб и тихо благодарит. «Выбери: пусть он останется у меня или висит в ратуше на память о тех, кто стоял на страже».",[["veteran","Вернуть герб ветерану"],["memory","Оставить герб в ратуше"]]]
  },endings:{veteran:"Старому стражнику вернули память о его службе.",memory:"В ратуше сохранили старый герб в память о городских стражниках."}},
  {id:"echo",name:"Эхо под камнем",level:3,total:4,hunt:{location:"caves",names:["Пещерный паук","Летучая мышь-вампир"],next:"report"},steps:{
   offer:["mine",1,"Шахтёр: «За стеной слышатся странные голоса. Рабочие боятся спускаться, но я уверен, что есть объяснение. Спроси старого проходчика в трактире».",[["talk","Выслушать шахтёра"]]],
   talk:["tavern",2,"Старый проходчик вспоминает трещину у подземной реки: вода и ветер там звучат почти как человеческая речь. Пещерные звери мешают добраться до неё.",[["choose","Запомнить рассказ проходчика"]]],
   choose:["gates",3,"Можно проверить безопасную верхнюю выработку либо войти в пещеры, победить местного зверя и осмотреть трещину.",[["peace","Проверить безопасную шахту"],["hunt","Пойти в пещеры"]]],
   peace:["mine",3,"В безопасной выработке слышно то же эхо. Шахтёр показывает узкую щель, в которой свистит ветер; голоса оказались природным звуком.",[["report","Записать наблюдение"],["hunt","Проверить нижнюю пещеру"]]],
   hunt:["gates",3,"Выследи в пещерах паука или летучую мышь. После победы можно рассмотреть трещину над подземной рекой. Или вернись на безопасный маршрут.",[["peace","Вернуться к безопасному пути"]]],
   report:["hall",4,"У ратуши прочли заметки шахтёров. Голоса оказались эхом воды и ветра. Трудящиеся теперь знают, какой участок выработки обходит опасная тропа.",[["record","Рассказать о разгадке"]]]
  },endings:{record:"Ратуша записала разгадку подземного эха; шахтёры вздохнули спокойнее."}},
  {id:"bench",name:"Первый заказ Мирослава",level:3,total:4,steps:{
   offer:["carpenter",1,"Мирослав: «Хочу поставить у фонтана добрую скамью для уставших путников. Для чертежа покажи мне сосну или подходящий камень. Своё добро я у тебя не заберу».",[["pine","Выбрать сосну"],["stone","Выбрать камень"]]],
   pine:["lumber",2,"Лесоруб показывает сосну. Если она уже есть у тебя, покажи образец; иначе собери одну обычным способом. Ресурс останется в рюкзаке.",[["design","Показать сосну","pine"],["stone","Выбрать вместо неё камень"]]],
   stone:["mine",2,"Шахтёр показывает крепкий камень для основания скамьи. Если камень есть, покажи его; иначе собери один. Ресурс не расходуется.",[["design","Показать камень","stone"],["pine","Выбрать вместо него сосну"]]],
   design:["carpenter",3,"Мирослав сверяет образец с чертежом: «Вот теперь понимаю, как сделать скамью крепкой. Осталось решить, кому посвятим её».",[["dedicate","Обсудить чертёж"]]],
   dedicate:["carpenter",4,"Мастер предлагает вырезать короткую надпись. Для путников, которые приходят в город, или для старых жителей, построивших его?",[["travelers","Всем путникам"],["elders","Старым жителям города"]]]
  },endings:{travelers:"Мирослав решил посвятить будущую скамью всем путникам.",elders:"Мирослав решил посвятить будущую скамью старым жителям."}}
 ];
 const get=id=>stories.find(s=>s.id===id);
 const entry=(s,p=player)=>p?.extraCityStories?.[s.id];
 function stage(s,p=player){
  if(!s||!p)return null;
  const rec=entry(s,p);
  if(rec?.step==="done"&&Object.hasOwn(s.endings,rec.ending))return "done";
  if(rec&&Object.hasOwn(s.steps,rec.step)&&rec.step!=="offer")return rec.step;
  return p.level>=s.level?"offer":null;
 }
 const completed=(p=player)=>stories.filter(s=>stage(s,p)==="done").map(s=>s.id);
 function endingText(s,p=player){
  const rec=entry(s,p),base=s.endings[rec.ending];
  if(s.id==="lynx")return (rec.path==="hunt"?"Герой одолел рысь и обнаружил старую ловушку. ":"Герой помог снять петлю, не вступая в бой. ")+base;
  if(s.id==="echo")return (rec.path==="hunt"?"Герой исследовал пещеру после боя. ":"Герой нашёл объяснение в безопасной выработке. ")+base;
  if(s.id==="bench")return (rec.path==="stone"?"Для чертежа показан камень. ":"Для чертежа показана сосна. ")+base;
  return base;
 }
 const events=(p=player)=>stories.filter(s=>stage(s,p)==="done").map(s=>["Ваше событие",s.name+": "+endingText(s,p)]);
 const history=(p=player)=>stories.filter(s=>stage(s,p)==="done").map(s=>'<article class="quest claimed"><div class="quest-title">✓ '+esc(s.name)+'</div><p>'+esc(endingText(s,p))+'</p><p>История зачтена в общую коллекцию.</p></article>').join("");
 const step=(s,p=player)=>s?.steps[stage(s,p)];
 const ready=()=>!!player&&!enemy&&!arena13.waiting&&saveSessionActive();
 const here=at=>at==="gates"?currentTab==="fight"&&currentLocation!=="arena":currentTab===at;
 const resourceOK=r=>!r||housingAmount(r)>0;
 let last=null,owner=null;
 function syncOwner(){if(owner!==player){owner=player;last=null;}}
 function set(s,next,ending){
  const path=["hunt","peace","pine","stone"].includes(next)?next:entry(s)?.path;
  player.extraCityStories={...player.extraCityStories,[s.id]:{step:next,...(path?{path}:{}),...(ending?{ending}:{})}};
 }
 function button(id,next,label,disabled=false){return '<button type="button" data-action="'+next+'" '+(disabled?'disabled':'onclick="cityStoryAction(\''+id+'\',\''+next+'\')"')+'>'+esc(label)+'</button>';}
 function link(s,target){return '<button type="button" data-story-go="'+s.id+'" onclick="goCityStory(\''+s.id+'\')">Перейти: '+places[target]+'</button>';}
 function summaryCard(s){
  const st=stage(s),a=step(s);
  if(st==="done")return '<div class="storyListRow"><b>✓ '+esc(s.name)+'</b><small>Завершено</small></div>';
  if(!a)return '<div class="storyListRow"><b>'+esc(s.name)+'</b><small>С уровня '+s.level+'</small></div>';
  return '<div class="storyListRow" data-story="'+s.id+'"><b>'+esc(s.name)+'</b><small>'+(st==="offer"?'Доступно · с ур. '+s.level:'Глава '+a[1]+' / '+s.total)+'</small>'+link(s,a[0])+'</div>';
 }
 function card(s,summary=false){
  const st=stage(s),a=step(s);if(!a)return "";
  const [at,chapter,text,choices]=a;
  const actions=summary?link(s,at):choices.map(([next,label,r])=>button(s.id,next,label,!resourceOK(r))).join("");
  const hunt=!summary&&st==="hunt"?'<button type="button" data-story-hunt="'+s.id+'" onclick="startCityStoryHunt(\''+s.id+'\')">'+(s.hunt.location==="caves"?'Найти противника в пещере':'Идти по следу: '+esc(s.hunt.names[0]))+'</button>':"";
  const hint=!summary&&choices.some(c=>c[2]&&!resourceOK(c[2]))?'<p><small>Пока нет нужного ресурса. Используй обычный сбор или выбери другой материал.</small></p>':"";
  return '<article class="cityStoryAt extraStory" data-story="'+s.id+'"><small class="storyChapter">Сюжет · Глава '+chapter+' / '+s.total+'</small><h3>'+esc(s.name)+'</h3><p>'+(summary?'Следующий шаг: '+places[at]:esc(text))+'</p>'+hint+'<div class="storyChoices">'+hunt+actions+'</div><small>Без отдельной награды серебром или XP. Вклад в титул за 10 историй.</small></article>';
 }
 function venueHTML(at){
  if(enemy)return "";syncOwner();
  return stories.filter(s=>step(s)?.[0]===at||(last?.id===s.id&&last?.at===at&&step(s))).map(s=>card(s,step(s)[0]!==at)).join("");
 }
 function render(tab){
  if(!player)return;syncOwner();const box=document.getElementById(tab+"Stories2");if(!box)return;
  // The city and quest book have compact lists, individual dialogue lives at its location.
  const list=tab==="city"?stories.filter(s=>step(s)):stories;
  let html=venueHTML(tab);
  if(tab==="quests"){
   const ongoing=stories.filter(s=>step(s)&&stage(s)!=="offer");
   const available=stories.filter(s=>stage(s)==="offer");
   const locked=stories.filter(s=>stage(s)===null);
   const group=(title,items)=>items.length?'<h4>'+title+' · '+items.length+'</h4>'+items.map(summaryCard).join(""):"";
   const opened=box.querySelector("details")?.open;
   html='<h3>Городские приключения</h3>'+group("В пути",ongoing)+group("Доступны",available)+
    (!ongoing.length&&!available.length?'<p>Сейчас нет новых приключений.</p>':"")+
    (locked.length?'<details '+(opened?"open":"")+'><summary>Откроются позже · '+locked.length+'</summary>'+locked.map(summaryCard).join("")+'</details>':"")+
    (completed().length?'<p><button onclick="switchQuestTab(\'done\')">Завершённые истории · '+completed().length+'</button></p>':"");
  }
  if(tab==="city"){
   const ongoing=list.filter(s=>stage(s)!=="offer").length;
   const opened=box.querySelector("details")?.open??(ongoing>0);
   html='<details '+(opened?'open':'')+'><summary><b>Городские приключения</b> · '+(stories.length-completed().length===0?"завершены":"доступно "+(list.length-ongoing)+", в пути "+ongoing)+'</summary><div class="cityAdventureList">'+list.map(summaryCard).join("")+'<small>Остальные истории и уровни доступа — в замке.</small></div></details>';
  }
  box.innerHTML=html;box.hidden=!html;
 }
 function gates(){const html=venueHTML("gates");return html?'<section id="gateStories2" class="extraStories">'+html+'</section>':"";}
 function go(id){if(!ready())return false;const a=step(get(id));if(!a)return false;if(a[0]==="gates")arena13.gates();else switchTab(a[0]);return true;}
 function action(id,next){
  if(!ready())return false;syncOwner();const s=get(id),a=step(s),choice=a?.[3].find(c=>c[0]===next);
  if(!choice||!here(a[0])||!resourceOK(choice[2]))return false;
  const ended=Object.hasOwn(s.endings,next);
  if(!ended&&!Object.hasOwn(s.steps,next))return false;
  last={id,at:a[0]};set(s,ended?"done":next,ended?next:null);save();
  if(currentTab==="fight")renderLocationTabs();else render(currentTab);
  const total=ended?livingCity.storyCount():0;
  window.questNotice?.(ended?"История завершена · сюжеты: "+Math.min(total,10)+" / 10"+(total===10?" · открыт титул «Хранитель историй»":""):"Сюжет обновлён");
  return true;
 }
 // A targeted encounter is one ordinary non-elite creature, never an extra reward.
 function canHunt(name,location){
  return stories.some(s=>stage(s)==="hunt"&&s.hunt?.location===location&&s.hunt.names.includes(name));
 }
 function startHunt(id){
  const s=get(id);if(!ready()||!here("gates")||stage(s)!=="hunt"||!s.hunt)return false;
  if(currentLocation!==s.hunt.location)switchLocation(s.hunt.location);
  if(currentLocation!==s.hunt.location)return false;
  startLocationBattle(s.hunt.names[0]);return !!enemy;
 }
 // Called before normal victory saves: no independent write, no XP, money or items added.
 function victory(e,duel){
  if(!player||duel||!e)return false;let changed=false;
  for(const s of stories){const h=s.hunt;
    if(stage(s)!=="hunt"||!h||e.location!==h.location||e.isBoss||!(h.species?forestBeast(e)===h.species:h.names.includes(e.name)))continue;
    set(s,h.next);syncOwner();last={id:s.id,at:"gates"};changed=true;
    addLog("<span class='heal'>Сюжет «"+esc(s.name)+"»: найдена улика. Вернись к собеседнику.</span>","heal");
  }
  return changed;
 }
 return {stories,stage,completed,history,events,render,gates,go,action,canHunt,startHunt,victory};
})();
window.goCityStory=cityStories2.go;
window.cityStoryAction=cityStories2.action;
window.startCityStoryHunt=cityStories2.startHunt;
