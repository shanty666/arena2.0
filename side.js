(()=>{
const id=x=>document.getElementById(x), rail=id('rail'), detail=id('detail'),game=id('game');
const online=document.querySelector('.chat-online-panel'), split=online.parentNode;
const desktop=matchMedia('(min-width:1100px)');
const log=id('log'),filters=id('logFilters'),heading=filters.previousElementSibling, anchor=document.createComment('journal');
log.before(anchor);
const row=(label,value)=>'<div class="pair"><span>'+label+'</span><b>'+value+'</b></div>';
const title=t=>'<h3>❧ '+t+' ☙</h3>';
const link=(tab,label)=>'<button onclick="switchTab(\''+tab+'\')">'+label+'</button>';
const fmt=x=>Number(x.toFixed(2)).toLocaleString('ru');
const selected={};
// One-time dungeon crafts must not be discarded through the normal sale control.
const sale=(d,idx)=>d.dungeonRecipe?'<button disabled title="Редкое оружие нельзя продать">Не продаётся</button>':'<button onclick="sellItem('+idx+')">Продать · '+Math.floor(d.price/2)+'</button>';
let bagView='inv';
let filterSlot='', expanded=null;
function unfold(el,inst,d,slot,reason){
 const idx=el.dataset.index,old=player.equipment[slot];
 const action=(target,label)=>'<button onclick="equipItem('+idx+','+(target==='shield'&&isWeapon(d))+',\''+target+'\')" '+(bagBlock(d,target)?'disabled':'')+'>'+label+'</button>';
 const hands=isWeapon(d)&&!d.twoHand;
 el.querySelector('.unfold').innerHTML=
  '<p>Прочность '+(inst.dur??getMaxDurability(d))+' / '+getMaxDurability(d)+' · '+esc(reqText(d)||'Без требований')+'</p>'+
  '<b>'+esc(SLOT_NAMES[slot])+' · '+(old?esc(getTemplate(old.id).name):'Свободно')+'</b>'+
  compare(old,inst,slot,true)+(reason?'':'<p class="gain">Требования выполнены</p>')+
  '<div class="bagActions">'+(hands?action('weapon','В правую')+action('shield','В левую'):action(slot,'Надеть'))+
  '<button data-send="'+esc(d.id)+'">В чат</button>'+sale(d,idx)+'</div>';
}
function refreshBag(){
 const slots=[...id('equipList').querySelectorAll('.item')], loose=[...id('invList').querySelectorAll('.item')];
 const q=id('itemSearch').value.toLowerCase().trim(), kind=id('kind').value;
 const sort=id('bagSort').value;
 const template=el=>getTemplate(player.inventory[el.dataset.index].id);
 if(sort)loose.sort((a,b)=>sort==='name'?template(a).name.localeCompare(template(b).name,'ru'):(template(b)[sort]||0)-(template(a)[sort]||0));
 let count=0;
 for(const [order,el] of loose.entries()){
  const inst=player.inventory[el.dataset.index],d=template(el),slot=bagTarget(d,filterSlot);
  const reason=bagBlock(d,slot);
  el.hidden=!!((filterSlot&&slot!==filterSlot)||(kind&&el.dataset.kind!==kind)||!el.dataset.name.toLowerCase().includes(q)||(id('wearable').checked&&reason));
  el.style.order=order;
  if(!el.hidden) count++;
  el.classList.remove('chosen');
  el.querySelector('.reason').textContent=reason;

  const quick=el.querySelector('.quick');
  quick.disabled=!!reason;
  quick.textContent=reason?'Недоступно':isWeapon(d)?(slot==='shield'?'В левую':'В правую'):'Надеть';
  quick.onclick=()=>equipItem(+el.dataset.index,slot==='shield'&&isWeapon(d),slot);
  const open=expanded===inst&&!el.hidden;
  el.dataset.expanded=String(open);
  el.querySelector('.arrow').setAttribute('aria-expanded',String(open));
  el.querySelector('.unfold').hidden=!open;
  if(open)unfold(el,inst,d,slot,reason);
 }
 id('resetBag').textContent=filterSlot?SLOT_NAMES[filterSlot]+' ×':'Все вещи';
 id('stripGear').disabled=!slots.some(el=>!el.classList.contains('vacant'));
 id('bagCount').textContent=count===loose.length?count:count+' / '+loose.length;
 id('bagJumpCount').textContent=loose.length;
 id('noMatch').hidden=!!count||!loose.length;
 id('wornCount').textContent=slots.filter(el=>!el.classList.contains('vacant')).length+' / '+slots.length;
 const pick=slots.find(n=>n.dataset.slot===selected.equip)||slots.find(n=>!n.classList.contains('vacant'))||slots[0];
 for(const el of slots){
  el.tabIndex=0;el.classList.remove('chosen');
  el.classList.toggle('wornPick',el===pick);
  el.setAttribute('aria-pressed',el===pick);
 }
 if(pick){
  selected.equip=pick.dataset.slot;
  id('slotInfo').innerHTML=pick.innerHTML;
 }
 return count?bagView:'equip'
}
for(const control of ['kind','itemSearch','wearable','bagSort'])id(control).oninput=()=>{bagView='inv';render()};

id('resetBag').onclick=()=>{
 filterSlot='';expanded=null;id('kind').value=id('itemSearch').value='';
 id('wearable').checked=false;bagView='inv';render();
};
const listNames={shop:'shopContent',forge:'forgeList',inv:'invList',equip:'equipList'};
const labels={hall:'Городская сводка',bag:'Осмотр вещи',city:'Мой герой',home:'Боевые показатели',inv:'Осмотр вещи',shop:'Сравнение',forge:'Улучшение',equip:'Экипировка',quests:'Активные задания',leaderboard:'Мой рейтинг',online:'Поиск игроков',fight:'Журнал боя'};
function hero(){
 const max=player.level>=MAX_LEVEL, next=max?player.exp:nextThreshold(),base=XP_TABLE[player.level][player.ap]||0;
 const pct=max?100:Math.max(0,Math.min(100,(player.exp-base)*100/Math.max(1,next-base)));
 return title('Мой герой')+'<div class="likeness">'+portrait(getPlayerAvatar())+'</div><strong>'+esc(player.name)+' ['+player.level+']</strong><div class="xpLine" style="--xp:'+pct+'%">'+(max?'Высший уровень':'Опыт '+player.exp+' / '+next)+'</div>'+STAT_KEYS.map(k=>row(STAT_NAMES[k],player[k])).join('')+link('home','К персонажу')
}
function stats(){
 const s=getFullCombatStats();
 return row('Урон',s.damageText)+row('Крит',s.critText+'%')+row('Уворот',fmt(s.dodge)+'%')+row('Парирование',fmt(s.parry)+'%')+row('Зоны блока',maxBlockZones())+row('Макс. здоровье',s.maxHp)+row('Победы',player.wins)+row('Поражения',player.losses);
}
const names={...STAT_NAMES,hpFlat:'Здоровье',crit:'Крит',dodge:'Уворот',counter:'Контратака',block:'Блок',antiCrit:'Антикрит',antiDodge:'Антиуворот',critDmg:'Множитель крита',armorPierce:'Пробитие блока',parry:'Парирование',dmgReduction:'Снижение урона',dmgBonus:'Бонус урона',head:'Броня головы',chest:'Броня груди',belly:'Броня живота',belt:'Броня пояса',legs:'Броня ног'};
function values(inst,slot){
 const {zoneArmor,...b}=calcEquipBonusFromMap({[slot]:inst});
 const t=inst&&getTemplate(inst.id);
 if(isWeapon(t)&&inst.dur!==0){
  b['Мин. урон']=Math.round(t.dmgMin*getInstUpgMult(inst));
  b['Макс. урон']=Math.round(t.dmgMax*getInstUpgMult(inst));
 }
 return {...b,...zoneArmor}
}
function compare(a,b,slot,delta=false){
 const before=values(a,slot),after=values(b,slot);
 let out='';
 for(const k of new Set([...Object.keys(before),...Object.keys(after)])){
  const x=before[k]||0,y=after[k]||0;
  const val=v=>k==='critDmg'?fmt(v*100)+'%':['crit','dodge','antiCrit','antiDodge'].includes(k)?fmt(v/10)+'%':k==='counter'?fmt(v)+' МФ':fmt(v)+(['block','parry','armorPierce'].includes(k)?'%':'');
  if(x||y)out+=row(names[k]||k,val(x)+' → <em class="'+(y>x?'gain':y<x?'loss':'')+'">'+val(y)+(delta&&y!==x?' ('+(y>x?'+':'')+val(y-x)+')':'')+'</em>');
 }
 return out||'<p>Нет числовых бонусов</p>'
}
window.shopCompare=compare;
if(player&&currentTab==="shop")renderShop();
function inspect(tab){
 const items=Array.from(id(listNames[tab]).querySelectorAll('.item:not([hidden])'));
 if(!items.length)return '<p>'+({forge:'Надень броню или щит для улучшения.',inv:'В рюкзаке пока пусто.'}[tab]||'В этом разделе пока нет предметов.')+'</p>'+link(tab==='forge'?'inv':'shop',tab==='forge'?'В рюкзак':'В магазин');
 const pick=items.find(n=>key(n)===selected[tab])||items.find(n=>n.dataset.slot&&player.equipment[n.dataset.slot])||items[0];
 for(const item of items){
  item.tabIndex=0;const info=item.dataset.goods&&getTemplate(item.dataset.goods);item.title=info?[info.name,info.dmgMin?'Урон '+info.dmgMin+'–'+info.dmgMax:'',bonusText(info.bonus),reqText(info),info.price+' монет'].filter(Boolean).join(' · '):'Показать подробности';item.classList.toggle('chosen',item===pick)
 }
 const d=pick.dataset;
 if(d.potion||d.scroll){
  const t=(d.potion?POTIONS:SCROLLS).find(t=>String(t.id)===(d.potion||d.scroll));
  return gearImage({slot:d.potion?'potion':'scroll'})+'<strong>'+esc(t.name)+'</strong><p>'+esc(t.desc)+'</p>'+row('В наличии',(d.potion?player.potions:player.scrolls)?.[t.id]||0)+row('Цена',t.price)+row('Монеты',player.money)
 }
 const inst=d.slot?player.equipment[d.slot]:d.goods?makeItemInstance(d.goods):player.inventory[d.index];
 if(!inst)return '<p>Свободное место</p>'+link('shop','В магазин')+stats();
 const t=getTemplate(inst.id),eq=player.equipment;
 let slot=d.slot||t.slot;
 if(!d.slot&&slot==='ring1'&&eq.ring1&&!eq.ring2)slot='ring2';
 if(tab==='inv')slot=bagTarget(t,filterSlot);
 const old=eq[slot], worn=old&&getTemplate(old.id);
 let h=gearImage(t)+'<strong>'+esc(t.name)+'</strong>';
 if(tab==='forge'){
  if(window.workbench)window.workbench(slot);
  const lv=inst.craft||0,r=CRAFT_RECIPES[lv];
  if(!r)return h+'<p>Максимальное улучшение +3</p>';
  h+=row('Улучшение','+'+lv+' → +'+r.lv)+compare(inst,{...inst,craft:r.lv},slot)+title('Запас / нужно');
  for(const [k,n] of Object.entries({t1:'Грубый материал',t2:'Редкий материал',t3:'Легендарный остаток',cost:'Монеты'})){
   const count=k==='cost'?player.money:player.materials[k];
   if(r[k])h+=row(n,'<em class="'+(count<r[k]?'loss':'gain')+'">'+count+' / '+r[k]+'</em>')
  }
  return h
 }
 if(tab==='equip')return h+row('Прочность',(inst.dur??getMaxDurability(t))+' / '+getMaxDurability(t))+row('Заточка','+'+(inst.upg||0))+row('Крафт','+'+(inst.craft||0))+title('В бою')+stats()+link('forge','В кузницу');
 h+='<p>Сейчас · '+(worn?esc(worn.name):'свободно')+'</p>'+compare(old,inst,slot);
 if(t.twoHand&&eq.shield)h+='<p class="loss">Освободи левую руку.</p>';
 if(t.slot==='shield'&&eq.weapon&&getTemplate(eq.weapon.id).twoHand)h+='<p class="loss">Сними двуручное оружие.</p>';
 if(isWeapon(t))h+='<p>Сравнение для '+(slot==='shield'?'левой':'правой')+' руки. '+weaponNote(t)+'</p>';
 if(tab==='shop')h+='<button id="tryKit" data-try="'+esc(t.id)+'">Примерить</button>'+row('Цена' ,t.price)+row('Монеты',player.money)+row('После покупки',player.money>=t.price?player.money-t.price:'Не хватает '+(t.price-player.money));
 if(tab==='inv'&&d.index!=null){
  const idx=Number(d.index),reason=bagBlock(t,slot),left=slot==='shield'&&isWeapon(t);
  h+=row('Прочность',(inst.dur??getMaxDurability(t))+' / '+getMaxDurability(t))+(reason?'<p class="loss">'+esc(reason)+'</p>':'')+
    '<div class="compareActions"><button '+(reason?'disabled':'')+' onclick="equipItem('+idx+','+left+',\''+slot+'\')">'+(isWeapon(t)?left?'В левую':'В правую':'Надеть')+'</button>'+sale(t,idx)+'</div>';
 }
 return h+'<small>Выбери другую вещь для сравнения.</small>'
}
function key(n){return n.dataset.slot||n.dataset.goods||n.dataset.potion||n.dataset.scroll||n.dataset.index}
function quests(){
 const rows=[...document.querySelectorAll('#dailyQuestList .quest,#questActiveList .quest,#locationQuestList .quest')];
 return rows.sort((a,b)=>Number(b.classList.contains('done'))-Number(a.classList.contains('done'))).map(q=>{
  const part=q.closest('.quest-subpanel').id.slice(9);
  const pos=Array.from(q.parentElement.children).indexOf(q);
  const done=q.classList.contains('done');
  return '<div class="pair '+(done?'ready':'')+'" role="button" tabindex="0" data-quest="'+part+'" data-pos="'+pos+'"><span>'+(done?'✓ ':'')+esc(q.querySelector('.quest-title')?.textContent||'Задание')+'</span><b>'+esc(q.querySelector('.quest-progress-text')?.textContent||'')+'</b></div>'
 }).join('')||'<p>Все задания выполнены.</p>'
}
function jump(e){
 const q=e.target.closest('[data-quest]');
 if(!q)return;
 const {quest,pos}=q.dataset;
 if(currentTab!=='quests')switchTab('quests');
 switchQuestTab(quest);
 rail.classList.remove('opened');
 const el=id('questTab_'+quest)?.querySelectorAll('.quest')[pos];
 if(el){el.scrollIntoView({block:'center'});el.animate([{outline:'3px solid #98622b'},{outline:'3px solid transparent'}],1200)}
}
detail.addEventListener('click',jump);
detail.addEventListener('keydown',e=>{if(e.key==='Enter')jump(e)});
function render(){
 if(!player)return;
 const supplyTab=currentTab==='bag'&&id('bag').querySelector('[data-bag-panel=equipment]').hidden;
 const t=currentTab==='bag'?(supplyTab?'supplies':refreshBag()):currentTab;
 if(supplyTab){detail.innerHTML=title('Рюкзак')+'<p>Выбери нужный раздел.</p>';return;}
 if(t==='fight'||t==='shop')return;
 if(!labels[t]){detail.replaceChildren();return;}
 if(t==='online'&&detail.querySelector('input'))return;
 let h=title(labels[t]);
 if(t==='city')h=hero();
 else if(t==='hall')h=link('online','Все жители')+link('leaderboard','Рейтинг');
 else if(listNames[t]) h+=inspect(t);
 else if(t==='home'){
 const grid=id('combatStatsSection').querySelector('.combat-stats-grid');
 h+=(grid?grid.outerHTML:'')+title('Статистика')+row('Победы',player.wins)+row('Поражения',player.losses)+row('Побед подряд',player.run||0)+row('Лучшая серия',player.bestRun||0)+link('fight','На арену')+link('bag','Рюкзак')
 }
 else if(t==='quests')h+=quests()+link('leaderboard','Рейтинг игроков');
 else if(t==='leaderboard')h+=row('Рейтинг',player.pvpRating||0)+row('Победы',player.pvpWins||0)+row('Поражения',player.pvpLosses||0)+title('Активные задания')+quests();
 else if(t==='online')h+='<input id="findPlayer" placeholder="Имя игрока" aria-label="Имя игрока"><p id="found"></p><section id="onlinePreview"></section>'+link('leaderboard','Рейтинг');
 detail.innerHTML=h;
 if(t==='online'){
  id('findPlayer').oninput=filter;filter()
 }
}
function filter(){
 if(!id('findPlayer'))return;
 const term=id('findPlayer').value.toLowerCase().trim();
 let n=0;
 document.querySelectorAll('#onlineList .online-row').forEach(x=>{const ok=x.querySelector('.online-name').textContent.toLowerCase().includes(term);x.style.display=ok?'':'none';if(ok)n++});
 id('found').textContent='Найдено игроков · '+n;
 const visible=[...document.querySelectorAll('#onlineList .online-row')].filter(el=>el.style.display!=='none');
 const pick=visible.find(el=>el.dataset.nick===selected.online)||visible.find(el=>!el.classList.contains('me'))||visible[0];
 renderOnlinePreview(pick?.dataset.nick);
}
function renderOnlinePreview(name){
 const panel=id('onlinePreview');if(!panel)return;
 const p=loadOnlineList()?.list?.find(x=>x.name===name);
 if(!p){panel.replaceChildren();return;}
 selected.online=p.name;
 const avatar=p.isMe?getPlayerAvatar():getBotAvatar(p.name,p.gender);
 panel.innerHTML='<div class="residentPortrait">'+portrait(avatar)+'</div><strong>'+esc(p.name)+' ['+p.level+']</strong><p>Публичная информация · тестовый мир</p><p>Чужие скрытые характеристики не отображаются.</p><button data-nick="'+esc(p.name)+'">Паспорт</button>';
}
window.placeRail=function(){
 rail.classList.remove('opened');
 const t=currentTab, wide=desktop.matches;
 game.dataset.view=t;
 id('railOpen').hidden=!labels[t];
 id('railOpen').textContent=labels[t]||'';
 const lobby=wide&&t==='fight'&&!enemy&&currentLocation==='arena';
 if(lobby){if(online.parentNode!==rail)rail.append(online)}
 else if(online.parentNode!==split)split.append(online);
 if(lobby){if(log.parentNode!==rail){rail.prepend(heading,filters,log);log.scrollTop=log.scrollHeight}}
 else if(log.parentNode===rail){anchor.after(heading,filters,log);log.scrollTop=log.scrollHeight}
 if(t==='leaderboard'&&player)renderQuests();
 queueMicrotask(render)
};
function choose(e){
 if((!listNames[currentTab]&&currentTab!=='bag')||e.target.closest('button:not(.arrow)'))return;
 const el=e.target.closest('.item');
 if(!el)return;
 if(currentTab==='bag'){
  bagView=el.closest('#equipList')?'equip':'inv';
  selected[bagView]=key(el);
  if(bagView==='equip'){
   filterSlot=filterSlot===key(el)?'':key(el);
   id('kind').value=id('itemSearch').value='';
   expanded=null;
  }else{
   if(e.target.closest('.unfold'))return;
   const inst=player.inventory[el.dataset.index];
   expanded=expanded===inst?null:inst;
  }
  render();
  if(expanded)el.scrollIntoView({block:'nearest'});
  return;
 }
 selected[currentTab==='bag'?bagView:currentTab]=key(el);
 if(!desktop.matches)rail.classList.add('opened');
 render()
}
game.addEventListener('click',choose);
game.addEventListener('click',e=>{if(currentTab==='online'){const row=e.target.closest('.online-row[data-nick]');if(row)renderOnlinePreview(row.dataset.nick)}});
game.addEventListener('keydown',e=>{if((e.key==='Enter'&&!e.target.closest('button'))||(e.key===' '&&e.target.matches('#equipList .item'))){e.preventDefault();choose(e)}if(e.key==='Escape')rail.classList.remove('opened')});
id('railOpen').onclick=()=>rail.classList.toggle('opened');
id('railClose').onclick=()=>rail.classList.remove('opened');
for(const [tab,node] of Object.entries({...listNames,quests:'quests',city:'folio',home:'homeInfo',online:'onlineList'})){
 new MutationObserver(()=>{if(currentTab===tab||(currentTab==='bag'&&['inv','equip'].includes(tab))){if(tab==='online')filter();else render()}}).observe(id(node),{childList:true,subtree:tab==='quests'})
}
desktop.addEventListener('change',placeRail);
placeRail();
})();
