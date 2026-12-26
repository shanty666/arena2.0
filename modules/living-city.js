"use strict";
// Local city stories and recreation. Real shared events will need a server.
const livingCity=(()=>{
 const $=id=>document.getElementById(id);
 const districts={plaza:"Центральная площадь",craft:"Ремесленная улица",tavern:"Трактирная улица",residential:"Жилая улица"};
 const place={hall:"Ратуша",forge:"Кузница",shop:"Торговые ряды",tavern:"Таверна"};
 const stories=[
  {id:"lantern",name:"Фонарь у восточных ворот",steps:[
   ["hall","Смотритель просит передать кузнецу: старая защёлка фонаря снова заедает.","Взять поручение"],
   ["forge","Борислав: «Понял. К вечеру управимся — не впервой нам держать огонь в мороз».","Передать просьбу"],
   ["hall","Фонарь снова горит. Смотритель передаёт спасибо за помощь.","Завершить поручение"]]},
  {id:"letter",name:"Письмо за стойкой",steps:[
   ["tavern","Хозяин нашёл письмо без адреса, но с печатью ратуши.","Забрать письмо"],
   ["hall","Писарь узнал печать. Это потерянное распоряжение о городском празднике.","Передать письмо"],
   ["tavern","Хозяин рад: письмо нашло адресата.","Рассказать хозяину"]]},
  {id:"order",name:"Дело ремесленника",steps:[
   ["forge","Кузнец ждёт ответ, когда торговец привезёт новую партию кожи.","Взять поручение"],
   ["shop","Торговец: «Обоз уже в пути, к утру всё будет».","Узнать о поставке"],
   ["forge","Борислав благодарит за добрую весть.","Передать ответ"]]},
  {id:"bell",name:"Старый городской колокол",steps:[
   ["hall","Смотритель предлагает узнать, откуда взялся старый колокол.","Принять поручение"],
   ["tavern","Хозяин рассказывает легенду о мастере, отлившем колокол во время долгой зимы.","Выслушать историю"],
   ["hall","Писарь запишет легенду в городскую хронику.","Поделиться историей"]]},
  {id:"merchant",name:"Доброе соседство",steps:[
   ["shop","Мастер просит передать приглашение кузнецу на городский праздник.","Взять приглашение"],
   ["forge","Борислав обещает прийти, когда закончится работа.","Передать приглашение"],
   ["shop","Торговец благодарит. В городе появился ещё один добрый сосед.","Вернуться к торговцу"]]}
 ];
 const notes=[
  ["Слух","Лесник говорит, что звери подошли близко к городской стене."],
  ["Слух","Трактирщик утверждает, что знает человека, который ни разу не проигрывал в кости. Никто ему не верит."],
  ["Слух","Писарь ратуши собирает старые городские легенды."],
  ["Слух","Говорят, по ночам кузнец слышит шум реки сквозь каменные стены."],
  ["История","Первый камень арены заложили ветераны, вернувшиеся из дальнего похода."],
  ["История","Старый городской колокол звонит уже больше ста лет."],
  ["История","По традиции кузнецы не гасят огонь в последнюю ночь зимы."],
  ["История","Первый трактир на набережной держала семья лодочника."],
  ["История","Горожане считают мост над рекой символом гостеприимства."],
  ["История","Весной жители приносят первые цветы к городскому фонтану."],
  ["Совет","Не спеши менять всю экипировку после повышения уровня. Старые вещи ещё послужат."],
  ["Совет","С третьего уровня доступны работа и пещеры."],
  ["Совет","После поражения дай герою восстановиться. А пока загляни в таверну."],
  ["Совет","Примерка в торговых рядах бесплатна и не меняет снаряжение."],
  ["Совет","Заглядывай в кузницу, пока вещи не сломались окончательно."],
  ["Совет","Выполняй ежедневные задания в удобном темпе, а не только ради награды."],
  ["Совет","Выбирай оружие и защиту с учётом характеристик своего героя."],
  ["Совет","Новые локации доступны по мере роста уровня. Список есть за воротами."],
  ["История","На ремесленной улице каждый мастер знает соседей по имени."],
  ["Слух","Горожане спорят, кто первым увидит весенних ласточек над рекой."]
 ];
 let district="plaza",noteOffset=0,tracked=null,diceText="",board=null,selected=-1,forced=-1,quietTurns=0,checkersStatus="",checkersDone=false;
 const clean=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max?n:0;
 const stage=(story,p=player)=>clean(p?.cityStories?.[story.id],story.steps.length);
 const points=(p=player)=>stories.filter(s=>stage(s,p)===s.steps.length).length;
 const titles=(p=player)=>[[1,"Добрый сосед"],[3,"Уважаемый горожанин"],[5,"Почётный житель"]].filter(([n])=>points(p)>=n).map(x=>x[1]).concat((p?.tavernGames||0)>=10?["Завсегдатай таверны"]:[],storyCount(p)>=storyGoal?[storyTitle]:[]);
 const active=()=>stories.find(s=>stage(s)<s.steps.length);
 // A separate optional sequel; original five reputation stories keep their old rules.
 const mysteryName="Тайна погасшего фонаря",storyGoal=10,storyTitle="Хранитель историй";
 const mysterySteps={
  offer:["hall",1,"Смотритель: «Путник, помнишь наш фонарь? Кузнец исправил его на совесть, но третью ночь подряд он гаснет. А человек, доставляющий масло, не пришёл…»",[["inspect","Взяться за расследование"]]],
  inspect:["gates",1,"У восточных ворот пустая маслёнка. На камне остался обрывок дорожной ткани. Ворота закрывали вовремя; стоит расспросить хозяина таверны.",[["tavern","Осмотреть фонарь и забрать улику"]]],
  tavern:["tavern",2,"Хозяин: «Помню посыльного. Он хотел сократить путь через лес. Вчера у ворот его видели испуганным, без дорожной сумки». Теперь можно идти по следу или поговорить со стражником.",[["choose","Выслушать хозяина"]]],
  choose:["tavern",3,"Как поступишь? Мирный путь через стражника или поиски в лесу. Оба приведут к разгадке и одной награде.",[["peaceGuard","Расспросить стражника"],["hunt","Отправиться в лес"]]],
  peaceGuard:["gates",3,"Стражник: «Видел его у стены. Он прятался от зверя, а сумку обронил там, где тропа выходит к воротам. Проверь под старой повозкой».",[["peaceTrail","Проследовать по указанию"],["hunt","Выбрать поиски в лесу"]]],
  peaceTrail:["gates",3,"Под старой повозкой лежит сумка с целой флягой масла. Рядом посыльный, стыдливо прячущий глаза. Никакого боя не понадобилось.",[["forge","Взять сумку и помочь посыльному"]]],
  hunt:["gates",3,"Сумка осталась на лесной тропе. Победи одного лесного зверя: в карточке «Лес» нажми «Найти противника». Обычная охота, без особых наград за бой. Если передумаешь, можно вернуться к мирному пути.",[["peaceGuard","Перейти к мирному пути"]]],
  forge:["forge",4,"Борислав осматривает найденную флягу: «Масло цело. Вот и вся загадка: посыльный потерял сумку, спасаясь от зверя, и боялся признаться смотрителю». Нужно рассказать об этом в ратуше.",[["finish","Узнать правду у кузнеца"]]],
  finish:["hall",5,"Смотритель слушает рассказ. Посыльный виноват лишь в том, что испугался и не пришёл вовремя. Как закончишь историю?",[["forgive","Заступиться за посыльного"],["confess","Предложить ему самому рассказать правду"]]]
 };
 const mysteryObjectives={offer:"Смотритель ждёт твоей помощи.",inspect:"Осмотри фонарь у ворот.",tavern:"Поговори с хозяином таверны.",choose:"Выбери дальнейший путь.",peaceGuard:"Найди стражника у ворот.",peaceTrail:"Проверь место, указанное стражником.",hunt:"Победи лесного зверя и отыщи сумку.",forge:"Покажи найденную сумку кузнецу.",finish:"Расскажи смотрителю, что произошло."};
 function mysteryStage(p=player){
  if(stage(stories[0],p)!==3)return null;
  const s=p?.lanternMystery;
  return s==="done"||Object.hasOwn(mysterySteps,s)?s:"offer";
 }
 const mysteryDone=p=>mysteryStage(p)==="done";
 // Count completed story IDs, not repeated actions, ordinary quests or reputation points.
 const storyCount=(p=player)=>new Set([...stories.filter(s=>stage(s,p)===s.steps.length).map(s=>s.id),...(mysteryDone(p)?["lanternMystery"]:[]),...(typeof cityStories2!=="undefined"?cityStories2.completed(p):[])]).size;
 const storyProgress=p=>Math.min(storyCount(p),storyGoal)+" / "+storyGoal;
 const mysteryEnding=p=>p?.lanternMysteryEnding==="confess"?"Посыльный сам признался в случившемся; смотритель простил его.":"Герой заступился за посыльного; смотритель не стал его наказывать.";
 const card=(title,body)=>'<h3>'+title+'</h3>'+body;
 const button=(label,action)=>'<button type="button" onclick="'+action+'">'+label+'</button>';
 function track(){
  if(player===tracked)return;
  tracked=player;district="plaza";noteOffset=0;if($("tavernGame")){$("tavernGame").hidden=true;$("tavernGame").replaceChildren()}diceText="";board=null;selected=forced=-1;checkersStatus="";checkersDone=false;quietTurns=0;
 }
 function enter(next){
  if(!player||enemy||exchanges.active||!Object.hasOwn(districts,next))return;
  track(); district=next; noteOffset=0;
  if(currentTab!=="city")switchTab("city");else{render();renderMentorGuide();}
 }
 function districtFor(target){
  if(["#square .bazaar","#square .smith"].includes(target))return "craft";
  return "plaza";
 }
 function reputation(p=player){
  const n=points(p),name=n>=5?"Почётный житель":n>=3?"Уважаемый горожанин":n>=1?"Добрый сосед":"Гость города";
  return card("Репутация города",'<p><b>'+name+'</b> · '+n+' / '+stories.length+'</p><progress aria-label="Репутация" value="'+n+'" max="'+stories.length+'"></progress><small>За сюжетные поручения. Без серебра и XP.</small><p class="storyMilestone"><b>Сюжетные истории: '+storyProgress(p)+'</b><br><small>Титул «'+storyTitle+'» '+(storyCount(p)>=storyGoal?'открыт':'за 10 разных историй')+'.</small></p>');
 }
 function chronicle(delta=0){
  if(!player)return;
  const entry=active(),list=notes.slice();
  if(entry?.id==="lantern"&&stage(entry)<3)list.push(["Поручение","У восточных ворот погас фонарь. Смотритель ждёт помощи."]);
  if(stage(stories[0])===3)list.push(["Ваше событие","Фонарь у восточных ворот вновь горит. Смотритель благодарит героя."]);
  if(mysteryStage()==="offer")list.push(["Поручение","Фонарь вновь гаснет по ночам. Смотритель ждёт героя в ратуше."]);
  if(mysteryDone(player))list.push(["Ваше событие","Тайна фонаря раскрыта. "+mysteryEnding(player)+" Фонарь вновь горит."]);
  if(typeof cityStories2!=="undefined")list.push(...cityStories2.events());
  if(player.mineExpeditionFirst)list.push(["Ваше событие","Вы нашли выход из заброшенной штольни."+(player.mineExpeditionFirstRoute==="safe"?" Пройден тихий обход.":player.mineExpeditionFirstRoute==="side"?" Исследовано подземное озеро.":"")]);
  if(player.level>0)list.push(["Ваше достижение","Ваш герой достиг "+player.level+" уровня."]);
  if(player.wins>=100)list.push(["Ваше достижение","Вы одержали не менее ста побед на арене."]);
  if(points()>0)list.push(["Ваше событие","Выполнено городских поручений: "+points()+" из "+stories.length+"."]);
  const day=Math.floor(Date.now()/86400000);
  noteOffset+=delta;
  const index=((day+noteOffset)%list.length+list.length)%list.length,[kind,text]=list[index];
  $("chronicleText").innerHTML="<small>"+kind+"</small><p>"+esc(text)+"</p>";
  $("chronicleCount").textContent=(index+1)+" / "+list.length;
 }
 function storyHTML(){
  const s=active();
  if(!s)return card("Поручения","<p>Все прежние городские поручения завершены. Спасибо за помощь!</p>"+button("История поручений","switchTab('quests');switchQuestTab('done')"));
  const [target,text]=s.steps[stage(s)];
  return card("Поручения",'<b>'+s.name+'</b><p>'+text+'</p><small>'+stage(s)+' / '+s.steps.length+' · +1 репутация после завершения</small><p>'+button("Перейти: "+place[target],"switchTab('"+target+"')")+'</p>');
 }
 function render(){
  if(!player)return;track();
  $("square").dataset.district=district;
  $("districtName").textContent=districts[district];
  $("residentialLabel").textContent=ownsHouse()?"Мой дом":"Свободный дом";
  document.querySelectorAll("#districtMap [data-district]:not(#square)").forEach(el=>{el.hidden=el.dataset.district!==district});
  document.querySelectorAll("#districtNav [data-go]").forEach(el=>el.setAttribute("aria-current",String(el.dataset.go===district)));
  const worn=Object.values(player.equipment||{}).filter(Boolean);
  const damaged=worn.filter(inst=>{const t=getTemplate(inst.id);return t&&inst.dur<getMaxDurability(t)}).length;
  $("districtContext").hidden=district==="plaza";
  $("districtContext").innerHTML=district==="plaza"?"":
   district==="craft"?card("У ремесленников","<p>Вещей на герое: "+worn.length+" · изношено: "+damaged+"</p>"+button("Кузница","switchTab('forge')")+" "+button("Магазин","switchTab('shop')")+" "+button("Плотник","switchTab('carpenter')")):
    district==="residential"?card("Уютный квартал","<p>"+(ownsHouse()?"Твой личный дом. Обустрой его по своему вкусу.":"Свободный дом · с уровня 3 · 250 серебра")+"</p>"+button(ownsHouse()?"В мой дом":"Осмотреть дом","switchTab('residence')")):
    card("У доброго очага","<p>Отдохните, сыграйте партию или порыбачьте на набережной. Рыбалка с 1-го уровня. Простую удочку выдаст рыбак за поручение «Первый заброс».</p>"+button("В таверну","switchTab('tavern')")+" "+button("Рыбалка","switchTab('fishing')"));
  $("districtStory").innerHTML=storyHTML();
  renderMysteryBox("city",true);
  if(typeof cityStories2!=="undefined")cityStories2.render("city");
  $("cityReputation").innerHTML=reputation();
  chronicle();
  if(typeof heroJournal!=="undefined")heroJournal.visitDistrict(district);
  if(typeof cityHighlights==="function")cityHighlights(district);
 }
 function renderAt(tab){
  if(!player)return;track();
  if(tab==="city"){render();return;}
  if(tab==="tavern"){renderTavern();if(!exchanges.active&&typeof CHAT_ACTIVE_TAB!=="undefined"&&CHAT_ACTIVE_TAB==="general")switchChatTab("tavern");}
  renderMysteryBox(tab,tab==="quests");
  if(typeof cityStories2!=="undefined")cityStories2.render(tab);
  const target=$(tab+"Story");
  if(!target)return;
  const story=active(),step=story?.steps[stage(story)];
  target.hidden=step?.[0]!==tab;
  if(target.hidden){target.replaceChildren();return;}
  target.innerHTML=card(story.name,"<p>"+step[1]+"</p>"+button(step[2],"advanceCityStory()"));
 }
 function advance(){
  const story=active();
  if(!player||enemy||!story||story.steps[stage(story)]?.[0]!==currentTab)return;
  const n=stage(story)+1;
  player.cityStories={...player.cityStories,[story.id]:n};
  save();renderAt(currentTab);render();
  window.questNotice?.(n===story.steps.length?"Поручение завершено · +1 репутация":"Поручение обновлено");
 }
 function history(){
  return stories.filter(s=>stage(s)===s.steps.length).map(s=>'<article class="quest claimed"><div class="quest-title">✓ '+s.name+'</div><p>Получено: 1 репутация города</p></article>').join("")+
    (mysteryDone(player)?'<article class="quest claimed"><div class="quest-title">✓ '+mysteryName+'</div><p>'+mysteryEnding(player)+'</p><p>История зачтена в общее достижение за 10 сюжетов.</p></article>':"")+
    (typeof cityStories2!=="undefined"?cityStories2.history():"");
 }
 function mysteryCard(summary=false){
  const state=mysteryStage(),step=mysterySteps[state];
  if(!step)return "";
  const [target,chapter,text,actions]=step;
  const targetLabel=target==="gates"?"Городские ворота":place[target];
  const content='<small class="storyChapter">Сюжет · Глава '+chapter+' из 5</small><h3>'+mysteryName+'</h3><p>'+(summary?mysteryObjectives[state]:text)+'</p>';
  const buttons=summary?button("Перейти: "+targetLabel,"goLanternMystery()"):actions.map(([next,label])=>button(label,"advanceLanternMystery('"+next+"')")).join(" ");
  return content+'<div class="storyChoices">'+buttons+'</div><small>Вклад в титул «'+storyTitle+'» за 10 историй · '+storyProgress(player)+' · без серебра и XP.</small>';
 }
 function renderMysteryBox(tab,summary=false){
  const box=$(tab+"Mystery");if(!box)return;
  const state=mysteryStage(),step=mysterySteps[state];
  const here=step?.[0]===tab;
  const html=step&&(summary||here||state!=="offer")?mysteryCard(!here):"";
  box.hidden=!html;box.innerHTML=html;
 }
 function mysteryGate(){
  if(enemy)return "";
  const state=mysteryStage(),step=mysterySteps[state];
  return step&&state!=="offer"?'<section id="gateMystery" class="cityStoryAt lanternMystery">'+mysteryCard(step[0]!=="gates")+'</section>':"";
 }
 function goMystery(){
  if(!player||enemy||arena13.waiting||!saveSessionActive())return;
  const target=mysterySteps[mysteryStage()]?.[0];
  if(target==="gates")arena13.gates();else if(target)switchTab(target);
 }
 function advanceMystery(next){
  if(!player||enemy||arena13.waiting||!saveSessionActive())return false;
  const step=mysterySteps[mysteryStage()];
  if(!step||!step[3].some(a=>a[0]===next)||
    (step[0]==="gates"?currentTab!=="fight"||currentLocation==="arena":currentTab!==step[0]))return false;
  const completed=next==="forgive"||next==="confess";
  player.lanternMystery=completed?"done":next;
  if(completed)player.lanternMysteryEnding=next;
  save();
  if(currentTab==="fight")renderLocationTabs();else renderAt(currentTab);
  render();
  window.questNotice?.(completed?"Фонарь снова горит · сюжетные истории: "+storyProgress(player)+(storyCount(player)>=storyGoal?" · открыт титул «"+storyTitle+"»":""):"Сюжет обновлён");
  return true;
 }
 // Called before the ordinary battle reward is saved, so the clue and result commit together.
 function mysteryVictory(e,duel){
  if(mysteryStage()!=="hunt"||duel||!forestBeast(e))return false;
  player.lanternMystery="forge";
  addLog("<span class='heal'>На лесной тропе найдена потерянная сумка с маслом. Покажи её кузнецу.</span>","heal");
  return true;
 }
 const tavernCount=(p=player)=>Math.max(0,Number(p?.tavernGames)||0);
 const tavernWins=(p=player)=>Math.max(0,Number(p?.tavernWins)||0);
 function tavernRecord(won){player.tavernGames=tavernCount()+1;player.tavernWins=tavernWins()+Number(won);save();renderTavern();}
 function renderTavern(){
  $("tavernStats").textContent="Партий сыграно: "+tavernCount()+" · побед: "+tavernWins()+" · титул за 10 партий";
  raffle();
 }
 function dice(){
  if(currentTab!=="tavern"||!player||enemy)return;
  board=null;selected=forced=-1;
  const roll=()=>1+Math.floor(Math.random()*6), own=[roll(),roll()],npc=[roll(),roll()];
  const diff=own[0]+own[1]-npc[0]-npc[1];
  diceText="Вы: "+own.join(" + ")+" · Хозяин: "+npc.join(" + ")+" · "+(diff===0?"Ничья":diff>0?"Победа":"Поражение");
  tavernRecord(diff>0);$("tavernGame").hidden=false;
  $("tavernGame").innerHTML=card("Кости",'<p class="diceResult">'+diceText+'</p>'+button("Бросить ещё раз","tavernDice()"));
 }
 // A free practice draw: exactly one ticket per character per 72-hour UTC cycle.
 // ponytail: local simulated participants and no payout; authoritative tickets/prizes require server.
 const cycle=()=>Math.floor(Date.now()/259200000);
 function raffle(){
  let entry=player.cityRaffle;
  if(entry&&Number.isInteger(entry.cycle)&&entry.cycle<cycle()&&!entry.result){
   // Settles once, even after reload. Only the local player's entry is stored.
   entry.result=Math.random()<1/10?"Ваш билет выиграл в демонстрации.":"Победил один из 9 тестовых участников.";
   save();
  }
  const enrolled=entry?.cycle===cycle();
  const end=new Date((cycle()+1)*259200000).toLocaleString("ru",{day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"});
  $("raffleCard").innerHTML=card("Городской розыгрыш","<p>Раз в три дня, один бесплатный билет, один победитель.</p><small>Демо · без выплаты серебра. Общий розыгрыш и призы после запуска сервера.</small><p>Следующий: "+end+"</p>"+(enrolled?"<b>Билет получен</b>":button("Получить билет","tavernTicket()"))+(entry?.result?"<p>"+esc(entry.result)+"</p>":""));
 }
 function ticket(){
  if(!player||enemy||currentTab!=="tavern"||player.cityRaffle?.cycle===cycle())return;
  player.cityRaffle={cycle:cycle(),result:null};save();raffle();
 }
 // Short practice checkers: mandatory captures, forward quiet moves, both-direction captures,
 // short kings; chain captures and promotion, no stakes. 40 quiet turns => draw.
 function moves(b,side,only=-1){
  const captures=[],plain=[];
  for(let i=0;i<64;i++){
   const p=b[i];if(Math.sign(p)!==side||(only>=0&&i!==only))continue;
   const row=i>>3,col=i%8;
   for(const dr of [-1,1])for(const dc of [-1,1]){
    const nr=row+dr,nc=col+dc;if(nr<0||nr>7||nc<0||nc>7)continue;
    const j=nr*8+nc;
    if(!b[j]&&only<0&&(Math.abs(p)===2||dr===-side))plain.push({i,j,k:-1});
    const rr=row+2*dr,cc=col+2*dc;
    if(Math.sign(b[j])===-side&&rr>=0&&rr<8&&cc>=0&&cc<8&&!b[rr*8+cc])captures.push({i,j:rr*8+cc,k:j});
   }
  }
  return captures.length?captures:only>=0?[]:plain;
 }
 function apply(b,m){
  const p=b[m.i];b[m.i]=0;b[m.j]=p;if(m.k>=0)b[m.k]=0;
  if(p===1&&m.j<8)b[m.j]=2;
  if(p===-1&&m.j>=56)b[m.j]=-2;
 }
 function startCheckers(){
  if(!player||enemy||currentTab!=="tavern")return;
  board=Array.from({length:64},(_,i)=>(i%8+(i>>3))%2?(i<24?-1:i>=40?1:0):0);
  selected=forced=-1;quietTurns=0;checkersDone=false;checkersStatus="Ваш ход. Белые шашки.";renderBoard();
 }
 function endBoard(winner){
  if(checkersDone)return;checkersDone=true;selected=forced=-1;
  checkersStatus=winner===0?"Ничья":winner===1?"Победа!":"Хозяин выиграл.";
  tavernRecord(winner===1);
 }
 function botTurn(){
  let next=moves(board,-1),captured=false;
  if(!next.length){endBoard(1);return;}
  do{
   const m=next[Math.floor(Math.random()*next.length)];apply(board,m);
   if(m.k>=0){captured=true;next=moves(board,-1,m.j);}else next=[];
  }while(next.length);
  quietTurns=captured?0:quietTurns+1;
  if(!moves(board,1).length)endBoard(-1);
  else if(quietTurns>=40)endBoard(0);
  else checkersStatus="Ваш ход. Белые шашки.";
 }
 function checkersClick(i){
  if(!board||checkersDone||currentTab!=="tavern"||!Number.isInteger(i)||i<0||i>63)return;
  const all=moves(board,1,forced);
  if(all.some(m=>m.i===i)){selected=i;renderBoard();return;}
  const m=all.find(m=>m.i===selected&&m.j===i);if(!m)return;
  apply(board,m);quietTurns=m.k>=0?0:quietTurns+1;
  if(m.k>=0&&moves(board,1,m.j).length){forced=selected=m.j;checkersStatus="Продолжите взятие этой шашкой.";renderBoard();return;}
  selected=forced=-1;botTurn();renderBoard();
 }
 function renderBoard(){
  const all=checkersDone?[]:moves(board,1,forced),legal=all.filter(m=>m.i===selected).map(m=>m.j);
  $("tavernGame").hidden=false;
  $("tavernGame").innerHTML=card("Шашки",'<p>'+checkersStatus+'</p><div id="checkersBoard" aria-label="Шашечная доска">'+board.map((p,i)=>'<button type="button" aria-label="'+String.fromCharCode(97+i%8)+(8-(i>>3))+(p?" "+(p>0?"белая":"чёрная")+(Math.abs(p)===2?" дамка":" шашка"):"")+'" class="'+((i%8+(i>>3))%2?"dark ":"")+(p<0?"black ":"")+(selected===i?"selected ":"")+(legal.includes(i)?"legal":"")+'" onclick="tavernCheckersClick('+i+')">'+(p?(Math.abs(p)===2?"⛃":"●"):"")+'</button>').join("")+'</div><p><small>Тренировочные шашки: короткие дамки; взятие обязательно, цепочки продолжайте той же шашкой. Без ставок.</small></p>'+button("Новая партия","tavernCheckers()"));
 }
 return {enter,renderAt,render,districtFor,chronicle,advance,points,titles,reputation,history,storyCount,mysteryStage,mysteryGate,goMystery,advanceMystery,mysteryVictory,dice,startCheckers,checkersClick,ticket,renderTavern,moves,apply,stage,stories};
})();
window.enterDistrict=livingCity.enter;
window.cityChronicle=livingCity.chronicle;
window.advanceCityStory=livingCity.advance;
window.goLanternMystery=livingCity.goMystery;
window.advanceLanternMystery=livingCity.advanceMystery;
window.tavernDice=livingCity.dice;
window.tavernCheckers=livingCity.startCheckers;
window.tavernCheckersClick=livingCity.checkersClick;
window.tavernTicket=livingCity.ticket;
if(player)livingCity.renderAt(currentTab);
