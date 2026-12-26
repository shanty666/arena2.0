"use strict";
let forgeSlot;
const forgeNode=id=>document.getElementById(id);
const smallForge=matchMedia('(max-width: 899px)');
smallForge.addEventListener('change',()=>{if(player&&currentTab==='forge')renderForge()});

function renderForge(){
 if(typeof renderDungeonRecipes==="function")renderDungeonRecipes();
 const list=forgeNode('forgeList'),bench=forgeNode('forgeBench'),all=forgeNode('forgeRepairAll');
 const slots=SLOTS.filter(s=>getTemplate(player.equipment[s]?.id));
 const total=getTotalRepairCost();
 forgeNode('forgeMoney').textContent=player.money.toLocaleString('ru');
 if(!slots.includes(forgeSlot))forgeSlot=slots[0];
 const scroll=list.scrollTop;
 forgeNode('forge').querySelector('.forgeDesk').append(bench);
 list.replaceChildren();
 all.hidden=!slots.length;
 all.disabled=!total||player.money<total;
 all.textContent=total?'Починить всё · '+total:'Всё исправно';
 all.onclick=()=>{
  if(!total||player.money<total||!confirm('Починить всю надетую экипировку за '+total+' монет?'))return;
  repairAll();
  renderForge();
 };
 if(!slots.length){
  list.textContent='Нет экипировки';
  bench.innerHTML='<h3>Верстак свободен</h3><p>Ремонт восстанавливает прочность, заточка усиливает оружие, укрепление улучшает броню.</p><p>Надень вещь в рюкзаке, чтобы отремонтировать или улучшить её.</p>';
  return;
 }
 for(const slot of slots){
  const inst=player.equipment[slot],t=getTemplate(inst.id);
  const max=getMaxDurability(t),dur=inst.dur??max,lv=isWeapon(t)?inst.upg:inst.craft;
  const row=document.createElement('button');
  row.className='forgeItem';
  row.dataset.slot=slot;
  row.setAttribute('aria-pressed',slot===forgeSlot);
  row.innerHTML=gearImage(t)+'<span>'+esc(t.name)+(lv?' +'+lv:'')+
   '<span class="condition"><meter min="0" max="'+max+'" low="'+max*.3+'" high="'+max*.6+'" optimum="'+max+'" value="'+dur+'"></meter>'+dur+'/'+max+'</span></span>';
  row.onclick=()=>{
   forgeSlot=slot;
   renderForge();
   const active=list.querySelector('[aria-pressed=true]');
   active.focus({preventScroll:true});
   if(smallForge.matches)active.scrollIntoView({block:'start'});
  };
  list.append(row);
 }
 list.scrollTop=scroll;
 if(smallForge.matches)list.querySelector('[aria-pressed=true]').after(bench);
 renderBench(forgeSlot,bench);
}
function renderBench(slot,bench){
 const inst=player.equipment[slot],t=getTemplate(inst.id),weapon=isWeapon(t);
 const lv=(weapon?inst.upg:inst.craft)||0,next=weapon?UPGRADE_DATA[lv]:CRAFT_RECIPES[lv];
 const cost=getRepairCost(slot),max=getMaxDurability(t);
 const after={...inst,[weapon?'upg':'craft']:lv+1};
 const label=weapon?'Заточка':'Укрепление';
 const compare=inst.dur===0?'Сломано. Для сравнения характеристик почини вещь.':forgeComparison(inst,next?after:inst,slot)||'';
 bench.innerHTML='<h3>'+esc(t.name)+(lv?' +'+lv:'')+'</h3>'+
  '<div class="draft"><div class="blueprint">'+gearImage(t)+'</div><div class="forgeStats">'+
  '<h4>'+label+' +'+lv+(next?' → <em>+'+(lv+1)+'</em>':' · максимум')+'</h4>'+
  compare+'<button id="fixOne">'+(cost?'Ремонт · '+cost:'Прочность '+max+' / '+max)+'</button></div></div>'+
  '<div id="supplies"></div><div id="forgeActions"></div><p id="forgeNote"></p>';
 const fix=forgeNode('fixOne'),stock=forgeNode('supplies'),actions=forgeNode('forgeActions'),note=forgeNode('forgeNote');
 fix.disabled=!cost||cost>player.money;
 fix.onclick=()=>{repairItem(slot);renderForge()};
 if(cost>player.money)fix.textContent+=' · не хватает '+(cost-player.money);
 if(!next){note.textContent='Достигнут максимальный уровень улучшения.';return}
 function action(text,enabled,fn){
  const button=document.createElement('button');
  button.textContent=text;
  button.disabled=!enabled;
  button.onclick=()=>{fn();renderForge()};
  actions.append(button);
 }
 if(weapon){
  const count=player.scrolls?.['scroll_'+(lv+1)]||0,protect=player.scrolls?.scroll_protect||0;
  const chance=Math.min(100,next.chance+PROTECT_BONUS);
  stock.innerHTML='<span>'+gearImage({slot:'scroll'})+'Свиток +'+(lv+1)+' × '+count+'</span><span>'+gearImage({slot:'scroll'})+'Защита × '+protect+'</span>';
  action('Заточить · '+next.chance+'%',count,()=>tryUpgrade(slot,false));
  action('С защитой · '+chance+'%',count&&protect,()=>tryUpgrade(slot,true));
  note.textContent='Расход — один свиток заточки. С защитой нужен ещё один защитный свиток.'+
    (next.chance<100?' При неудаче заточка снизится до +'+(lv+1>=5?1:0)+'.':'');
  if(next.chance===100)note.textContent='Нужен один свиток заточки. Защита не повысит шанс и потратит ещё один свиток.';
  if(!count||(!protect&&next.chance<100)){
   const link=document.createElement('button');
   link.textContent='К свиткам';
   link.onclick=()=>{switchTab('shop');switchShopTab('scrolls')};
   note.append(' ',link);
  }
 }else{
  let enough=player.money>=next.cost;
  for(const [key,name] of Object.entries({t1:'Грубый материал',t2:'Редкий материал',t3:'Легендарный остаток'})){
   if(!next[key])continue;
   const have=player.materials[key]||0;
   if(have<next[key])enough=false;
   stock.innerHTML+='<span class="'+(have<next[key]?'loss':'')+'">'+name+' · '+have+' / '+next[key]+'</span>';
  }
  action('Укрепить · '+next.cost+' монет',enough,()=>craftUpgrade(slot));
  note.textContent='Материалы — в наличии / нужно. Шанс успеха 100%.'+(player.money<next.cost?' Не хватает '+(next.cost-player.money)+' монет.':'')+(craftStepChanges(inst,slot)?'':' На этой ступени характеристики пока не изменятся из-за округления.');
 }
}

// Compare only the selected item's contributions, using the combat bonus calculator.
function forgeComparison(inst,after,slot){
 const t=getTemplate(inst.id);
 const names={...STAT_NAMES,hpFlat:'Здоровье',crit:'Крит',critDmg:'Множитель крита',dodge:'Уворот',counter:'Контратака',block:'Блок',antiCrit:'Антикрит',antiDodge:'Антиуворот',parry:'Парирование',armorPierce:'Пробитие блока',dmgReduction:'Снижение урона',dmgBonus:'Бонус урона',head:'Броня головы',chest:'Броня груди',belly:'Броня живота',belt:'Броня пояса',legs:'Броня ног'};
 const stats=item=>{
  const {zoneArmor,...rest}=calcEquipBonusFromMap({[slot]:item});
  return {...rest,...zoneArmor};
 };
 const before=stats(inst),next=stats(after);
 const row=(name,a,b)=>'<div class="pair"><span>'+name+'</span><b>'+a+(a===b?'':' → <em>'+b+'</em>')+'</b></div>';
 const damage=item=>[t.dmgMin,t.dmgMax].map(n=>Math.round(n*getInstUpgMult(item))).join('–');
 let html=isWeapon(t)?row('Урон',damage(inst),damage(after)):'';
 for(const key of Object.keys(before)){
  if(!before[key]&&!next[key])continue;
  const tenths=['crit','dodge','antiCrit','antiDodge'].includes(key);
  const percent=tenths||['critDmg','block','parry','armorPierce'].includes(key);
  const format=v=>(v*(key==='critDmg'?100:tenths ? 0.1 : 1)).toLocaleString('ru',{maximumFractionDigits:2})+(percent?'%':key==='counter'?' МФ':'');
  html+=row(names[key]||key,format(before[key]),format(next[key]));
 }
 return html;
}
