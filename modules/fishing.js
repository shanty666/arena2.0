"use strict";
const FISH_DURATION=180000,FISH_WINDOW=3600000,FISH_LIMIT=5,MEAL_LIMIT=3;
const FISH_GOODS=[
 {id:"rod",name:"Улучшенная удочка",price:50,minLvl:1,desc:"Шанс улова 80% вместо 70% с простой удочкой. Покупается один раз.",icon:"🎣"},
 {id:"bait",name:"Наживка",price:3,minLvl:1,desc:"Одна наживка на каждый заброс, даже если рыба сорвётся.",icon:"🪱"}
];
const FISH_RECIPES=[
 {id:"carp",name:"Карась",dish:"Жареный карась",share:500,heal:15,cost:2},
 {id:"perch",name:"Окунь",dish:"Уха из окуня",share:300,heal:25,cost:3},
 {id:"pike",name:"Щука",dish:"Запечённая щука",share:170,heal:35,cost:4},
 {id:"salmon",name:"Лосось",dish:"Лосось с травами",share:30,heal:45,cost:5}
];
function fishState(p=player){
 return p.fishing??={rod:0,bait:0,fish:{},food:{},catches:[],meals:[],cast:null,last:""};
}
function fishRecent(list,now=Date.now()){
 return Array.isArray(list)?list.filter(t=>Number.isFinite(t)&&t<=now&&now-t<FISH_WINDOW):[];
}
function fishingActive(p=player,now=Date.now()){return !!p?.fishing?.cast&&p.fishing.cast.end>now}
function fishBusy(){
 return !!enemy||exchanges.active||arena13.waiting||document.getElementById("pvpSearchOverlay")?.classList.contains("hidden")===false||
  (typeof expedition!=="undefined"&&expedition.active());
}
function fishAllowed(){return !!player&&player.level>=1&&saveSessionActive()&&!fishBusy()}
// Удочка из первой preview (rod:1) уже оплачена: сохраняем улучшенный вариант.
function fishRodBonus(p=player){const rod=p?.fishing?.rod;return rod===15||rod===1?15:rod===5?5:0}
function fishChance(p=player){return 65+fishRodBonus(p)}
function fishRodName(p=player){return fishRodBonus(p)===15?"Улучшенная":fishRodBonus(p)===5?"Простая":"Нет"}
function fishRoll(random=Math.random(),chance=fishChance()){
 let n=Math.floor(random*10000);
 for(const r of FISH_RECIPES){const weight=r.share*chance/10;if(n<weight)return r.id;n-=weight;}
 return null;
}
function fishStock(id,p=player){return id==="rod"?Number(fishRodBonus(p)===15):Number(p?.fishing?.[id])||0}
function fishQuestStage(p=player){return p?.fishing?.intro===2?2:p?.fishing?.intro===1?1:0}
function fishQuestBegin(){
 if(!["quests","fishing"].includes(currentTab)||!fishAllowed()||fishQuestStage()!==0)return false;
 fishState().intro=1;
 if(!save())return false;
 if(currentTab==="quests")switchTab("fishing");else renderFishing();
 return true;
}
function fishQuestReward(){
 if(currentTab!=="fishing"||!fishAllowed()||fishQuestStage()!==1)return false;
 const s=fishState();s.intro=2;
 if(!fishRodBonus())s.rod=5;
 if(!save())return false;
 renderFishing();return true;
}
function fishQuestHTML(atRiver=false){
 if(!player)return "";
 const step=fishQuestStage();
 if(step===2)return "";
 const locked=player.level<1;
 return '<div class="quest fishIntro"><div class="quest-title">🎣 Первый заброс</div>'+
 '<p>'+(locked?"Откроется с 1-го уровня.":step===0?"На набережной рыбак хочет познакомить тебя с новым занятием.":"Рыбак: «На один заброс нужна наживка. Подожди три минуты, и если повезёт, рыбу можно приготовить в таверне»." )+'</p>'+
 '<small>Награда: простая удочка · шанс улова 70%</small><p>'+ (step===0?fishButton(atRiver?"Познакомиться с рыбаком":"Перейти к рыбаку","fishQuestBegin()",locked):
 atRiver?fishButton("Получить простую удочку","fishQuestReward()",locked):fishButton("На набережную","switchTab(\'fishing\')",locked))+'</p></div>';
}
function renderFishQuest(){
 const box=document.getElementById("fishIntroQuest"),done=document.getElementById("fishIntroDone");
 if(!box||!player)return;
 box.innerHTML=fishQuestHTML();box.hidden=!box.innerHTML;
 if(done){done.hidden=fishQuestStage()!==2;done.innerHTML=done.hidden?"":'<div class="quest claimed"><div class="quest-title">✔ Первый заброс</div><div>Первая удочка · рыбалка открыта</div></div>';}
}
function buyFishSupply(id){
 const g=FISH_GOODS.find(x=>x.id===id);
 if(!g||currentTab!=="shop"||!fishAllowed()||player.money<g.price||(id==="rod"&&fishStock(id)))return false;
 if(!confirm("Купить «"+g.name+"» за "+g.price+" серебра?"))return false;
 const s=fishState();player.money-=g.price;if(id==="rod")s.rod=15;else s.bait=(s.bait||0)+1;
 player.dailyProgress.purchases=(player.dailyProgress.purchases||0)+1;
 save();renderShop();return true;
}
function fishBlock(now=Date.now()){
 if(!player||player.level<1)return "Рыбалка доступна с 1-го уровня.";
 if(fishBusy())return "Сначала закончи бой, поиск или поход.";
 if(fishingActive(player,now))return "Удочка заброшена.";
 if(gatheringActive())return "Сначала закончи добычу ресурсов.";
 if(player.workShift&&player.workEndTime>now)return "Герой на работе.";
 const s=fishState();
 if(!fishRodBonus())return "Познакомься с рыбаком и получи удочку или купи улучшенную в магазине.";
 if(!s.bait)return "Нужна наживка.";
 const catches=fishRecent(s.catches,now);
 if(catches.length>=FISH_LIMIT)return "Следующий улов доступен через "+fishTime(Math.min(...catches)+FISH_WINDOW-now)+".";
 return "";
}
function fishTime(ms){const sec=Math.max(0,Math.ceil(ms/1000));return Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0")}
function finishFishing(now=Date.now()){
 if(!player||!saveSessionActive())return false;
 const s=player.fishing,c=s?.cast;
 if(!c||c.end>now)return false;
 const r=FISH_RECIPES.find(x=>x.id===c.result);
 s.cast=null;s.catches=fishRecent(s.catches,now);
 if(r){s.fish[r.id]=(s.fish[r.id]||0)+1;if(typeof heroJournal!=="undefined")heroJournal.find("fish",r.id);if(now-c.end<FISH_WINDOW)s.catches.push(c.end);s.last="Поймана рыба: "+r.name+"!";}
 else s.last="Рыба сорвалась. Наживка израсходована.";
 save();if(typeof heroJournal!=="undefined")heroJournal.render(currentTab);window.questNotice?.(s.last,!!r);return true;
}
function startFishing(){
 if(currentTab!=="fishing"||!fishAllowed())return false;
 finishFishing();
 if(!saveSessionActive()||fishBlock())return false;
 const s=fishState(),now=Date.now();
 s.bait--;s.cast={end:now+FISH_DURATION,result:fishRoll()};s.last="";
 save();renderFishing();return true;
}
function cookFish(id){
 if(currentTab!=="tavern"||!fishAllowed()||fishingActive())return false;
 const r=FISH_RECIPES.find(x=>x.id===id),s=fishState();
 if(!r||!(s.fish[id]>0)||player.money<r.cost)return false;
 s.fish[id]--;s.food[id]=(s.food[id]||0)+1;player.money-=r.cost;
 if(typeof heroJournal!=="undefined")heroJournal.find("dishes",id);
 save();renderFishKitchen();return true;
}
function mealBlocked(now=Date.now()){
 if(!fishAllowed()||fishingActive())return "Еда доступна вне боя, штольни и заброса.";
 if(player.hp>=player.maxHp)return "Здоровье уже полное.";
 const used=fishRecent(fishState().meals,now);
 return used.length>=MEAL_LIMIT?"Следующая порция через "+fishTime(Math.min(...used)+FISH_WINDOW-now)+".":"";
}
function eatFish(id){
 if(!["bag","tavern"].includes(currentTab)||!fishAllowed())return false;
 const r=FISH_RECIPES.find(x=>x.id===id),s=fishState();
 if(!r||!(s.food[id]>0)||mealBlocked())return false;
 tickHpRegen();
 if(!saveSessionActive()||mealBlocked())return false;
 const hp=Math.min(player.maxHp-player.hp,r.heal);
 s.food[id]--;s.meals=[...fishRecent(s.meals),Date.now()];player.hp+=hp;
 if(player.hp>=player.maxHp)player.hpRegenRemainder=0;
 save();window.questNotice?.("Восстановлено "+hp+" HP");renderFishUI(currentTab);return true;
}
function fishShopLink(){switchTab("shop");switchShopTab("fishingSupplies")}
function fishButton(label,action,disabled=false){return '<button type="button" onclick="'+action+'"'+(disabled?' disabled':'')+'>'+label+'</button>'}
// Не сбрасывать DOM-фокус и не прерывать нажатия при периодическом обновлении.
const fishMarkupCache=new WeakMap();
function fishSetHTML(box,html){
 if(fishMarkupCache.get(box)===html)return;
 const focused=document.activeElement,action=box.contains(focused)?focused.getAttribute("onclick"):null;
 fishMarkupCache.set(box,html);box.innerHTML=html;
 if(action)[...box.querySelectorAll("button:not(:disabled)")].find(b=>b.getAttribute("onclick")===action)?.focus({preventScroll:true});
}
function renderFishing(){
 const box=document.getElementById("fishingActions");if(!box||!player)return;
 finishFishing();
 const s=fishState(),used=fishRecent(s.catches).length,active=fishingActive(),blocked=fishBlock();
 const season=document.getElementById("square")?.dataset.season;
 document.getElementById("fishArt").dataset.season=season||"summer";
 fishSetHTML(box,'<h3>На берегу реки</h3><p>Рыбалка с 1-го уровня. Один заброс — 3 минуты.</p>'+fishQuestHTML(true)+
 '<div class="fishStock"><span>Удочка <b>'+fishRodName()+'</b></span><span>Наживка <b>'+s.bait+'</b></span><span>Улов за час <b>'+used+' / 5</b></span></div>'+
 '<p>Шанс улова: <b>'+(fishRodBonus()?fishChance()+'%':'нужна удочка')+'</b></p><progress max="5" value="'+used+'"></progress><p id="fishTimer" role="status">'+(active?'До поклёвки: '+fishTime(s.cast.end-Date.now()):blocked||"Вода спокойна. Можно закинуть удочку.")+'</p>'+
 '<p class="fishResult" aria-live="polite">'+esc(s.last||"")+'</p>'+
 fishButton("Закинуть удочку","startFishing()",!!blocked)+
 fishButton("В магазин за снастями","fishShopLink()")+
 '<h3>Улов в рюкзаке</h3><div class="fishStock fishCatch">'+FISH_RECIPES.map(r=>'<span>'+r.name+' <b>'+(s.fish[r.id]||0)+'</b></span>').join("")+'</div>'+
 '<p>Заброс продолжается после закрытия игры. Пока ловишь рыбу, нельзя начать бой, работу или добычу.</p>'+
 fishButton("Приготовить улов в таверне","openTavernKitchen()")+fishButton("На Трактирную улицу","enterDistrict(\'tavern\')"));
}
function fishMealsHTML(){
 const s=fishState(),blocked=mealBlocked(),used=fishRecent(s.meals).length;
 return '<p>Порций за час: <b>'+used+' / 3</b>. '+(blocked||"Только вне боя и штольни.")+'</p>'+
 FISH_RECIPES.map(r=>'<div class="fishRow"><div><b>'+r.dish+'</b><br><small>+'+r.heal+' HP · есть '+(s.food[r.id]||0)+'</small></div>'+fishButton("Съесть","eatFish(\'"+r.id+"\')",!!blocked||!s.food[r.id])+'</div>').join("");
}
function renderFishKitchen(){
 const box=document.getElementById("fishKitchen");if(!box||!player)return;
 const s=fishState(),blocked=!fishAllowed()||fishingActive();
 fishSetHTML(box,'<h3>Кухня у очага</h3><p>С 1-го уровня · один улов на порцию. Рецепты доступны сразу, стоимость за приготовление.</p>'+
 FISH_RECIPES.map(r=>'<div class="fishRow"><div><b>'+r.dish+'</b><br><small>+'+r.heal+' HP · '+r.cost+' серебра · рыба: '+(s.fish[r.id]||0)+'</small></div>'+fishButton("Готовить","cookFish(\'"+r.id+"\')",blocked||!s.fish[r.id]||player.money<r.cost)+'</div>').join("")+
 '<h3>Готовая еда</h3>'+fishMealsHTML()+fishButton("На рыбалку","switchTab(\'fishing\')"));
}
function renderFishBag(){
 const box=document.getElementById("fishBag");if(!box||!player)return;
 const s=fishState();
 const stock='<p>Удочка: '+fishRodName()+' · наживка: '+s.bait+'</p>'+
 '<div class="fishStock">'+FISH_RECIPES.map(r=>'<span>'+r.name+' <b>'+(s.fish[r.id]||0)+'</b></span>').join("")+'</div>';
 const resources=document.getElementById("fishResourceBag");
 if(resources)fishSetHTML(resources,stock+fishButton("На рыбалку","switchTab(\'fishing\')"));
 fishSetHTML(box,(resources?"":stock)+fishMealsHTML()+fishButton("Готовить в таверне","openTavernKitchen()"));
}
function renderFishUI(tab){
 if(!player)return;
 if(tab==="fishing")renderFishing();
 if(tab==="tavern")renderFishKitchen();
 if(tab==="bag")renderFishBag();
}
function tickFishing(){
 if(!player||!saveSessionActive())return;
 const done=finishFishing();
 if(currentTab==="fishing"){
  const timer=document.getElementById("fishTimer");
  if(done||!timer||!fishingActive())renderFishing();
  else timer.textContent="До поклёвки: "+fishTime(fishState().cast.end-Date.now());
 }else if(done||currentTab==="tavern"||currentTab==="bag")renderFishUI(currentTab);
}
