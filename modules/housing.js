"use strict";
// Ресурсы домовладения независимы от материалов кузницы и боевой экипировки.
const HOUSE_PRICE=250, GATHER_LEVEL=3, GATHER_DURATION=5*60000, GATHER_WINDOW=24*3600000, GATHER_LIMIT=2;
const housingResources={
 pine:"Сосна",birch:"Берёза",oak:"Дуб",ore:"Руда",stone:"Камень",hide:"Шкуры",
 fang_wolf:"Клыки волка",fang_boar:"Клыки кабана",fang_bear:"Клыки медведя",fang_lynx:"Клыки рыси",fang_dog:"Клыки пса"
};
const gatherZones={
 lumber:{title:"Лесозаготовки",art:"lumber.webp",resources:["pine","birch","oak"],desc:"Мирная лесная поляна. Лесоруб покажет, где заготовить древесину."},
 mine:{title:"Безопасная шахта",art:"mine.webp",resources:["ore","stone"],desc:"Охраняемая выработка у входа в пещеры. Здесь добывают руду и камень без боя. Камень пригодится для будущих строительных рецептов."}
};
function housingAmount(id,p=player){
 const amount=p?.housingResources?.[id];
 return Object.hasOwn(housingResources,id)&&Number.isSafeInteger(amount)&&amount>0?amount:0;
}
function addHousingResource(id,n=1,p=player){
 if(!p||!Object.hasOwn(housingResources,id))return;
 p.housingResources={...p.housingResources,[id]:housingAmount(id,p)+n};
}
function gatherHistory(p=player,now=Date.now()){
 return Array.isArray(p?.gatherHistory)?p.gatherHistory.filter(t=>Number.isFinite(t)&&t<=now&&now-t<GATHER_WINDOW):[];
}
function gatheringActive(p=player,now=Date.now()){
 return !!p?.gathering&&p.gathering.finishAt>now;
}
function gatheringBlock(){
 if(!player)return "Нет героя";
 if(player.level<GATHER_LEVEL)return "С уровня 3";
 if(gatheringActive())return "Идёт сбор ресурсов";
 if(typeof fishingActive==="function"&&fishingActive())return "Герой ловит рыбу";
 if(enemy!==null||exchanges.active||arena13.waiting||document.getElementById("pvpSearchOverlay")?.classList.contains("hidden")===false)return "Сначала закончи бой или отмени заявку";
 if(player.workShift&&player.workEndTime>Date.now())return "Герой на работе";
 const starts=gatherHistory();
 if(starts.length>=GATHER_LIMIT){
  const minutes=Math.ceil(Math.max(0,Math.min(...starts)+GATHER_WINDOW-Date.now())/60000);
  return "Следующий сбор через "+Math.floor(minutes/60)+" ч "+minutes%60+" мин";
 }
 return "";
}
function finishGathering(){
 if(!player||!player.gathering||gatheringActive())return false;
 const task=player.gathering;
 player.gathering=null;
 if(Object.values(gatherZones).some(z=>z.resources.includes(task.resource)))addHousingResource(task.resource);
 save();
 if(typeof heroJournal!=="undefined")heroJournal.render(currentTab);
 window.questNotice?.("Сбор завершён: "+(housingResources[task.resource]||"ресурсы")+" ×1");
 return true;
}
function startGathering(resource){
 const zone=gatherZones[currentTab];
 if(!zone?.resources.includes(resource))return false;
 finishGathering();
 if(gatheringBlock())return false;
 const now=Date.now();
 player.gatherHistory=[...gatherHistory(player,now),now];
 player.gathering={resource,finishAt:now+GATHER_DURATION};
 save();renderGathering();return true;
}
const isGatheringTab=()=>Object.hasOwn(gatherZones,currentTab);
function gatherCountdown(){
 const t=player?.gathering;
 if(!t)return "";
 const seconds=Math.max(0,Math.ceil((t.finishAt-Date.now())/1000));
 return housingResources[t.resource]+" · "+Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
}
function guardGathering(){
 if(typeof fishingActive==="function"&&fishingActive()){alert("Герой ловит рыбу. Дождись окончания заброса.");return false;}
 finishGathering();
 if(!gatheringActive())return true;
 alert("Герой собирает ресурсы. Осталось: "+gatherCountdown());
 return false;
}
function renderHousingResources(){
 const box=document.getElementById("housingResourceList");
 if(!box||!player)return;
 box.innerHTML=Object.entries(housingResources).map(([id,name])=>'<span>'+name+' <b>'+housingAmount(id)+'</b></span>').join("");
}
function housingResourceChips(){
 return Object.entries(housingResources).filter(([id])=>!id.startsWith("fang_")).map(([id,name])=>'<span>'+name+' <b>'+housingAmount(id)+'</b></span>').join("");
}
function renderGathering(){
 const zone=gatherZones[currentTab];
 if(!zone||!player)return;
 finishGathering();
 const active=gatheringActive(),blocked=gatheringBlock(),used=gatherHistory().length;
 document.getElementById(currentTab+"Actions").innerHTML=
  '<h3>'+zone.title+'</h3><p>'+zone.desc+'</p><p><b>Доступно сборов: '+Math.max(0,GATHER_LIMIT-used)+' / '+GATHER_LIMIT+'</b> за 24 часа. Один сбор — 5 минут, один ресурс. Наград серебром и XP нет.</p>'+
  '<p id="gatherTimer" aria-live="polite">'+(active?gatherCountdown():blocked||"Можно начинать сбор.")+'</p>'+
  zone.resources.map(id=>'<button type="button" class="gatherChoice" data-resource="'+id+'" onclick="startGathering(\''+id+'\')" '+(blocked?'disabled':'')+'>'+housingResources[id]+' <small>В рюкзаке '+housingAmount(id)+'</small></button>').join("")+
  '<p>Сбор продолжается офлайн. Пока герой занят, нельзя начинать бой или рабочую смену.</p><button onclick="openChat()">Чат</button> <button onclick="arena13.gates()">К городским воротам</button>';
}
function tickHousing(){
 if(!player)return;
 if(finishGathering()){
  if(isGatheringTab())renderGathering();
  if(currentTab==="bag")renderHousingResources();
  if(currentTab==="carpenter")renderCarpenter();
  if(typeof cityStories2!=="undefined")cityStories2.render(currentTab);
 }else if(isGatheringTab()){
  const timer=document.getElementById("gatherTimer");
  if(!timer)return;
  if(gatheringActive())timer.textContent=gatherCountdown();
  else if(timer.textContent!==(gatheringBlock()||"Можно начинать сбор."))renderGathering();
 }
}
// Охотничьи трофеи только за победы над настоящими лесными зверями, не за арену.
const trophySpecies={wolf:"волка",boar:"кабана",bear:"медведя",lynx:"рыси",dog:"пса"};
function forestBeast(e){
 if(!e||e.location!=="forest")return "";
 if(/волк|вожак стаи/i.test(e.name))return "wolf";
 if(/кабан/i.test(e.name))return "boar";
 if(/медвед/i.test(e.name))return "bear";
 if(/рыс/i.test(e.name))return "lynx";
 if(/п[её]с/i.test(e.name))return "dog";
 return "";
}
function awardHousingLoot(e,duel){
 const species=!duel&&forestBeast(e);
 if(!species)return;
 addHousingResource("hide");
 addHousingResource("fang_"+species);
 if(typeof heroJournal!=="undefined")heroJournal.find("beasts",species);
 addLog("<span class='heal'>Трофеи: шкура ×1, клык "+trophySpecies[species]+" ×1.</span>","heal");
}
function ownsHouse(p=player){return p?.ownsHouse===true;}
function buyHouse(){
 if(!player||currentTab!=="residence"||enemy!==null||exchanges.active||player.level<GATHER_LEVEL||ownsHouse()||player.money<HOUSE_PRICE)return false;
 if(!confirm("Купить личный дом за "+HOUSE_PRICE+" серебра?"))return false;
 player.money-=HOUSE_PRICE;
 player.ownsHouse=true;
 save();renderResidence();return true;
}
function currentFurniture(slot,p=player){
 const r=allFurnitureRecipes().find(x=>x.id===p?.homeFurniture?.[slot]&&x.slot===slot);
 return r||null;
}
function placedFurniture(slot,p=player){
 return ownsHouse(p)&&p?.homePlaced?.[slot]===true?currentFurniture(slot,p):null;
}
function homeRegenBonus(p=player){
 if(!ownsHouse(p))return 0;
 return Math.min(20,(placedFurniture("bed",p)?.bonus||0)+(placedFurniture("chair",p)?.bonus||0));
}
function resetHousingRegen(){
 tickHpRegen();player.lastHpRegen=Date.now();
}
function placeFurniture(slot,placed){
 if(!player||currentTab!=="residence"||enemy!==null||exchanges.active||!ownsHouse()||!currentFurniture(slot)||typeof placed!=="boolean")return false;
 if(!!placedFurniture(slot)===placed)return false;
 resetHousingRegen();
 player.homePlaced={...player.homePlaced,[slot]:placed};
 save();renderResidence();return true;
}
function furnitureSlots(){
 return ["bed","table","chair","chest","rug",...Object.keys(trophySpecies).map(s=>"trophy_"+s)];
}
const slotNames={bed:"Кровать",table:"Стол",chair:"Кресло",chest:"Сундук",rug:"Ковёр"};
function furnitureArt(slot){return slot;}
function renderResidence(){
 const info=document.getElementById("residenceInfo"),room=document.getElementById("residenceRoom");
 const owned=ownsHouse();
 document.getElementById("residenceTitle").textContent=owned?"Дом героя "+player.name:"Свободный дом";
 room.hidden=!owned;
 document.getElementById("residenceExterior").hidden=owned;
 if(!owned){
  const reason=player.level<3?"С уровня 3":player.money<HOUSE_PRICE?"Не хватает серебра":"";
  info.innerHTML='<h3>Свой уголок в городе</h3><p>Здесь будет твой личный дом. После покупки он пуст, постепенно обставь его мебелью и трофеями.</p><p><b>Цена: '+HOUSE_PRICE+' серебра</b> · У тебя '+player.money+'</p><p>Плата за содержание не взимается.</p><button id="buyHouse" onclick="buyHouse()" '+(reason?'disabled':'')+'>'+(reason||"Купить дом")+'</button><button onclick="enterDistrict(\'residential\')">На Жилую улицу</button>';
  return;
 }
 const slots=furnitureSlots(),furnished=slots.filter(s=>placedFurniture(s));
 document.getElementById("roomFurniture").innerHTML=furnished.map(s=>{
  const r=placedFurniture(s);
  return '<div class="roomItem room-'+s+'" title="'+r.name+'" aria-label="'+r.name+'"><img src="assets/housing/'+furnitureArt(s)+'.webp" alt="'+r.name+'"></div>';
 }).join("")+(typeof heroJournal!=="undefined"?heroJournal.plaqueHTML():"");
 const bonus=homeRegenBonus();
 info.innerHTML='<h3>Обстановка дома</h3><p>Установлено '+furnished.length+' предметов. Восстановление HP: <b>−'+bonus+'% времени</b> вне боя (макс. 20%).</p>'+
  slots.map(s=>{const r=currentFurniture(s);return '<div class="homeSlot"><b>'+(r?r.name:slotNames[s]||"Трофей "+trophySpecies[s.slice(7)])+'</b><small>'+(r?(placedFurniture(s)?"Установлено":"На хранении"):"Нет предмета")+'</small>'+(r?'<button data-slot="'+s+'" onclick="placeFurniture(\''+s+'\','+(!placedFurniture(s))+')">'+(placedFurniture(s)?"Убрать":"Установить")+'</button>':"")+'</div>';}).join("")+
  (typeof heroJournal!=="undefined"?heroJournal.plaqueControls():"")+'<button onclick="switchTab(\'carpenter\')">К плотнику</button> <button onclick="enterDistrict(\'residential\')">На улицу</button> <button onclick="openChat()">Чат</button>';
}
