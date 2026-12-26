"use strict";
// Личный дневник и разовые городские заказы. Записи хранятся вместе с героем,
// не создают новую валюту и не меняют силу героя.
const heroJournal=(()=>{
 const fish={carp:"Карась",perch:"Окунь",pike:"Щука",salmon:"Лосось"};
 const dishes={carp:"Жареный карась",perch:"Уха из окуня",pike:"Запечённая щука",salmon:"Лосось с травами"};
 const beasts={wolf:"Волк",boar:"Кабан",bear:"Медведь",lynx:"Рысь",dog:"Одичавший пёс"};
 const places={
  plaza:["Центральная площадь",0],craft:["Ремесленная улица",0],tavernDistrict:["Трактирная улица",0],residential:["Жилая улица",0],
  hall:["Ратуша",0],quests:["Замок",0],forge:["Кузница",0],shop:["Торговые ряды",0],tavern:["Таверна",0],
  arena:["Арена",0],gates:["Городские ворота",0],forest:["Лес",0],fishing:["Рыбалка",1],office:["Кабинет Директора",2],
  carpenter:["Мастерская плотника",3],lumber:["Лесозаготовки",3],mine:["Безопасная шахта",3],residence:["Домовладение",3],
  caves:["Пещеры",3],dungeon:["Заброшенная штольня",3],castle:["Замок Короля",3],graveyard:["Кладбище",6]
 };
 const categories={fish,dishes,beasts,places};
 const count=(p,k)=>Array.isArray(p?.heroJournal?.[k])?new Set(p.heroJournal[k].filter(id=>Object.hasOwn(categories[k],id))).size:0;
 const known=(p,k,id)=>Array.isArray(p?.heroJournal?.[k])&&p.heroJournal[k].includes(id);
 const positive=n=>Number.isSafeInteger(n)&&n>0;
 const orders=[
  {id:"neighbors",title:"Доброе дело для города",from:"Писарь ратуши",level:0,desc:"Помоги одному из жителей в обычном городском поручении. Писарь отметит доброе дело в дневнике.",target:1,progress:p=>typeof livingCity!=="undefined"?livingCity.points(p):0,tab:"quests",link:"Городские истории"},
  {id:"river",title:"Улов к празднику",from:"Рыбак на набережной",level:1,desc:"Покажи, что тебе знакомы два разных вида местной рыбы. Свой улов оставишь себе.",target:2,progress:p=>count(p,"fish"),tab:"fishing",link:"На рыбалку"},
  {id:"supper",title:"Горячий ужин",from:"Хозяин «У доброго очага»",level:1,desc:"Приготовь одно обычное блюдо из улова. Готовое блюдо останется у тебя.",target:1,progress:p=>count(p,"dishes"),tab:"tavern",link:"На кухню"},
  {id:"bench",title:"Образцы для мастера",from:"Плотник Мирослав",level:3,desc:"Покажи сосну и камень для будущей скамьи. Материалы не расходуются.",target:2,progress:p=>Number(positive(p.housingResources?.pine))+Number(positive(p.housingResources?.stone)),tab:"carpenter",link:"К плотнику"}
 ];
 const orderIds=new Set(orders.map(o=>o.id));
 function ensure(p=player){
  if(!p)return null;
  const old=p.heroJournal;
  if(!old||typeof old!=="object"||Array.isArray(old))p.heroJournal={};
  const j=p.heroJournal;
  for(const [k,items] of Object.entries(categories)){
   const list=Array.isArray(j[k])?j[k]:[];
   // Only catalog identifiers survive legacy/malformed save migration.
   j[k]=[...new Set(list.filter(id=>typeof id==="string"&&Object.hasOwn(items,id)))];
  }
  if(!j.orders||typeof j.orders!=="object"||Array.isArray(j.orders))j.orders={};
  j.orders=Object.fromEntries(Object.entries(j.orders).filter(([id,status])=>orderIds.has(id)&&["active","done"].includes(status)));
  // Старый сейв: засчитывать лишь сохранившиеся свидетельства, а не угадывать
  // уже израсходованные предметы и не начислять награды за прошлое задним числом.
  for(const id of Object.keys(fish)){
   if(positive(p.fishing?.fish?.[id])||positive(p.fishing?.food?.[id]))add("fish",id,p);
   if(positive(p.fishing?.food?.[id]))add("dishes",id,p);
  }
  for(const id of Object.keys(beasts)){
   if(positive(p.housingResources?.["fang_"+id])||p.homeFurniture?.["trophy_"+id]==="trophy_"+id||
      (Array.isArray(p.furnitureRecipes)&&p.furnitureRecipes.includes("trophy_"+id)))add("beasts",id,p);
  }
  for(const id of ["forest","caves","graveyard","office","castle"]){
   if(positive(p.questProgress?.locationKills?.[id]))add("places",id,p);
  }
  if(p.mineExpeditionFirst||p.mineExpedition?.version===2)add("places","dungeon",p);
  return j;
 }
 function add(k,id,p=player){
  if(!p||!Object.hasOwn(categories,k)||!Object.hasOwn(categories[k],id))return false;
  p.heroJournal??={};
  const j=p.heroJournal;
  if(!Array.isArray(j[k]))j[k]=[];
  if(j[k].includes(id))return false;
  j[k].push(id);return true;
 }
 function find(k,id,p=player){
  if(!p)return false;
  // Called within the real catch/craft/reward transaction, before its save.
  ensure(p);return add(k,id,p);
 }
 // An actual save failure blocks the session; the common Retry button writes current RAM.
 // Keep pending changes in that case, just as catch and combat rewards do.
 const pendingSave=()=> (typeof saveBlocked!=="undefined"&&saveBlocked)||(typeof saveLoading!=="undefined"&&saveLoading);
 function visit(id){
  if(!player||!saveSessionActive()||!Object.hasOwn(places,id)||player.level<places[id][1])return false;
  ensure();
  if(!add("places",id))return false;
  if(!save()&&!pendingSave()){
   player.heroJournal.places=player.heroJournal.places.filter(key=>key!==id);return false;
  }
  return true;
 }
 function visitTab(tab){
  if(tab==="fight")return visit(typeof expedition!=="undefined"&&expedition.active()?"dungeon":currentLocation==="arena"?"arena":"gates");
  if(tab==="city")return false;
  return visit(tab);
 }
 function visitDistrict(district){return visit(({plaza:"plaza",craft:"craft",tavern:"tavernDistrict",residential:"residential"})[district])}
 function win(e,duel){
  if(duel||!e)return;
  if(e.expeditionEncounter)find("places","dungeon");
  else if(["forest","caves","graveyard","office","castle"].includes(e.location))find("places",e.location);
 }
 function titles(p=player){
  return (count(p,"fish")===Object.keys(fish).length?["Знаток реки"]:[])
   .concat(count(p,"beasts")===Object.keys(beasts).length?["Лесной следопыт"]:[],
    count(p,"places")>=18?["Неутомимый путник"]:[]);
 }
 // A small decorative plaque in the existing house; no regen or combat bonus.
 const awards=[{id:"river",name:"Знаток реки",glyph:"≈",ready:p=>count(p,"fish")===4},
  {id:"forest",name:"Лесной следопыт",glyph:"♠",ready:p=>count(p,"beasts")===5},
  {id:"kitchen",name:"Книга рецептов",glyph:"✦",ready:p=>count(p,"dishes")===4},
  {id:"traveler",name:"Неутомимый путник",glyph:"✧",ready:p=>count(p,"places")>=18}];
 const plaques=(p=player)=>awards.filter(a=>a.ready(p));
 const plaque=(p=player)=>plaques(p).find(a=>a.id===p?.heroJournal?.plaque);
 function placePlaque(id){
  if(!player||currentTab!=="residence"||!ownsHouse()||!saveSessionActive()||enemy||exchanges.active||
    (typeof expedition!=="undefined"&&expedition.active())||(!id&&!plaque())||(id&&!plaques().some(a=>a.id===id)))return false;
  const j=ensure(),previous=j.plaque;j.plaque=id;
  const written=save();
  if(!written&&!pendingSave()){if(previous===undefined)delete j.plaque;else j.plaque=previous;return false;}
  renderResidence();return !!written;
 }
 function plaqueHTML(){const a=plaque();return a?'<div class="collectionPlaque" role="img" aria-label="'+a.name+'"><span aria-hidden="true">'+a.glyph+'</span><small>'+a.name+'</small></div>':"";}
 function plaqueControls(){const eligible=plaques(),active=plaque();return '<h3>Памятные знаки</h3>'+(eligible.length?'<p>Украшения за коллекции, без бонусов.</p>'+eligible.map(a=>'<div class="homeSlot"><b>'+a.name+'</b><small>'+(active?.id===a.id?'Установлено':'На хранении')+'</small>'+button(active?.id===a.id?'Убрать':'Установить',"heroJournal.placePlaque(\'"+(active?.id===a.id?'':a.id)+"\')")+'</div>').join(""):'<p>Заверши коллекции дневника, чтобы украсить дом памятным знаком.</p>')+button("Дневник героя","switchTab(\'journal\')");}
 const status=(o,p=player)=>p?.heroJournal?.orders?.[o.id]||"offer";
 const progress=(o,p=player)=>Math.min(o.target,Math.max(0,o.progress(p)||0));
 const completed=(p=player)=>orders.filter(o=>status(o,p)==="done").length;
 const orderSummary=(p=player)=>orders.filter(o=>p&&p.level>=o.level&&status(o,p)!=="done").length;
 function action(id,next){
  if(!player||currentTab!=="orders"||!saveSessionActive()||enemy||exchanges.active||arena13.waiting||
    (typeof expedition!=="undefined"&&expedition.active()))return false;
  const o=orders.find(o=>o.id===id);
  if(!o||player.level<o.level)return false;
  const j=ensure(),previous=status(o);
  if(next==="active"&&previous==="offer")j.orders[id]="active";
  else if(next==="done"&&previous==="active"&&progress(o)===o.target)j.orders[id]="done";
  else return false;
  const written=save();
  if(!written&&!pendingSave()){
   if(previous==="offer")delete j.orders[id];else j.orders[id]=previous;
   return false;
  }
  renderOrders();
  if(!written)return false;
  if(next==="done")window.questNotice?.("Городской заказ выполнен · печать доброго дела");
  return true;
 }
 function go(id){
  const o=orders.find(o=>o.id===id);
  if(!player||!o||currentTab!=="orders"||player.level<o.level||!saveSessionActive())return false;
  if(id==="supper"&&typeof openTavernKitchen==="function")openTavernKitchen();
  else switchTab(o.tab);
  if(id==="neighbors"&&currentTab==="quests"&&document.querySelector("[data-quest-tab=story]"))switchQuestTab("story");
  return true;
 }
 const button=(label,action,disabled=false)=>'<button type="button" '+(disabled?'disabled':'onclick="'+action+'"')+'>'+label+'</button>';
 function mark(name,on,extra=""){
  return '<li class="journalMark'+(on?" collected":"")+'"><span aria-hidden="true">'+(on?"✓":"·")+'</span><div><b>'+name+'</b><small>'+extra+(on?"Записано":"Ещё не найдено")+'</small></div></li>';
 }
 function collection(title,k,subtitle,reward){
  const entries=Object.entries(categories[k]),n=count(player,k);
  return '<section class="viewCard journalCollection"><h3>'+title+' <small>'+n+' / '+entries.length+'</small></h3><p>'+subtitle+'</p><progress aria-label="'+title+'" max="'+entries.length+'" value="'+n+'"></progress><ul>'+entries.map(([id,item])=>mark(Array.isArray(item)?item[0]:item,known(player,k,id),Array.isArray(item)&&item[1]>player.level?"С уровня "+item[1]+" · ":"")).join("")+'</ul><p class="journalReward">'+reward+'</p></section>';
 }
 function storyCollection(){
  if(typeof livingCity==="undefined"||typeof cityStories2==="undefined")return "";
  const old=livingCity.stories.map(s=>[s.name,livingCity.stage(s)===s.steps.length]);
  const extra=cityStories2.stories.map(s=>[s.name,cityStories2.stage(s)==="done"]);
  const list=old.concat([["Тайна погасшего фонаря",livingCity.mysteryStage()==="done"]],extra);
  const n=list.filter(x=>x[1]).length;
  return '<section class="viewCard journalCollection"><h3>Истории города <small>'+n+' / '+list.length+'</small></h3><p>Все завершённые городские истории и их развязки сохранены в квестах.</p><progress aria-label="Истории города" max="'+list.length+'" value="'+n+'"></progress><ul>'+list.map(([name,done])=>mark(name,done)).join("")+'</ul><p class="journalReward">Титул «Хранитель историй» '+(n>=10?"открыт":"за 10 разных историй")+'.</p>'+button("История поручений","switchTab(\'quests\');switchQuestTab(\'done\')")+'</section>';
 }
 function renderJournal(){
  const box=document.getElementById("journalContent");if(!box||!player)return;
  ensure();
  stableActionHTML(box,'<div class="journalSummary"><b>Записи героя</b><span>Печати за городские заказы: '+completed()+' / '+orders.length+'</span></div><div class="journalGrid">'+
   collection("Рыбы","fish","Виды уже пойманной рыбы. Приготовление и еда не стирают запись.","Титул «Знаток реки» "+(count(player,"fish")===4?"открыт.":"за все четыре вида."))+
   collection("Лесные звери","beasts","Виды зверей, с которых ты уже получил трофей.","Титул «Лесной следопыт» "+(count(player,"beasts")===5?"открыт.":"за все пять видов."))+
   collection("Книга рецептов кухни","dishes","Блюда, которые ты готовил. Запись останется после еды.",(count(player,"dishes")===4?"Памятная отметка «Полная книга рецептов» открыта.":"Памятная отметка за все четыре блюда."))+
   storyCollection()+collection("Карта открытий","places","Районы и места, которые ты посещал. Лес, пещеры, кладбище и особые противники открываются победой.","Титул «Неутомимый путник» "+(count(player,"places")>=18?"открыт.":"за 18 разных мест."))+'</div>');
 }
 function orderCard(o){
  const locked=player.level<o.level,s=status(o),n=progress(o);
  return '<article class="viewCard cityOrder"><h3>'+o.title+'</h3><small>'+o.from+' · с уровня '+o.level+'</small><p>'+o.desc+'</p><progress aria-label="'+o.title+'" max="'+o.target+'" value="'+(s==="done"?o.target:n)+'"></progress><p><b>'+(s==="done"?o.target:n)+' / '+o.target+'</b> · '+(s==="done"?"Выполнено · печать в дневнике":locked?"Откроется с уровня "+o.level:s==="active"?"В работе":"Можно принять")+'</p>'+
    (s==="done"?"":(s==="offer"?button("Принять заказ","heroJournal.action(\'"+o.id+"\',\'active\')",locked):button("Отчитаться","heroJournal.action(\'"+o.id+"\',\'done\')",locked||n<o.target))+
      button(o.link,"heroJournal.go(\'"+o.id+"\')",locked)+(o.id==="bench"?button("Лесозаготовки","switchTab(\'lumber\')",locked)+button("Шахта","switchTab(\'mine\')",locked):""))+'</article>';
 }
 function renderOrders(){
  const box=document.getElementById("cityOrdersContent");if(!box||!player)return;
  ensure();
  stableActionHTML(box,'<div class="journalSummary"><b>Печати добрых дел</b><span>'+completed()+' / '+orders.length+'</span></div><div class="journalGrid">'+orders.map(orderCard).join("")+'</div>');
 }
 function render(tab){if(tab==="journal")renderJournal();else if(tab==="orders")renderOrders()}
 return {ensure,find,visitTab,visitDistrict,win,titles,render,action,go,completed,orderSummary,plaques,plaque,placePlaque,plaqueHTML,plaqueControls};
})();

if(typeof window!=="undefined")window.addEventListener?.("DOMContentLoaded",()=>heroJournal.render(currentTab));
