(()=>{
'use strict';
const $=s=>document.getElementById(s), root=document.documentElement;
const btn=(label,fn)=>'<button type="button" onclick="'+fn+'">'+label+'</button>';
const pop=(h,html)=>{ $('pop').innerHTML='<h3>'+esc(h)+'</h3>'+html;if(!$('popup').open)$('popup').showModal() };
const toast=document.createElement('output');toast.id='notice';document.body.append(toast);
let timer;
function tell(msg,ok=true){toast.textContent=msg;toast.className=ok?'yes':'no';clearTimeout(timer);timer=setTimeout(()=>toast.className='',3100)}
window.questNotice=tell;
const canvas=$('weather'),ctx=canvas.getContext('2d');
canvas.width=1800;canvas.height=600;
const still=$('still'),sky=$('skyMode'),season=$('season');
season.add(new Option('Новый год','newyear'),2);
let night,winter,holiday,quiet;
for(const el of [sky,season,still]){
 const key='classic.'+el.id,v=localStorage.getItem(key);
 if(el===still)el.checked=v===null?matchMedia('(prefers-reduced-motion: reduce)').matches:v==='true';
 else el.value=v||'auto';
 el.onchange=()=>{localStorage.setItem(key,el===still?el.checked:el.value);weather()}
}
// Centre the festive plaza on opening or resizing, without interrupting manual panning.
function centerPlaza(){
 const pan=$('pan'),square=$('square');
 if(!holiday||!pan.clientWidth||getComputedStyle(pan).overflowX==='hidden')return;
 pan.scrollLeft=square.offsetWidth*.515-pan.clientWidth/2;
}
new ResizeObserver(centerPlaza).observe($('pan'));
function weather(){
 const date=new Date(),h=date.getHours();
 const mode=sky.value==='auto'?(h<6||h>=22?'night':h<8||h>=18?'sunset':'day'):sky.value;
 const month=date.getMonth(),day=date.getDate();
 const festive=(month===11&&day>=15)||(month===0&&day<=15);
 const previous=holiday;
 holiday=season.value==='newyear'||(season.value==='auto'&&festive);
 const time=holiday?'winter':season.value==='auto'?['winter','spring','summer','autumn'][Math.floor(((month+1)%12)/3)]:season.value;
 $('square').toggleAttribute('data-newyear',holiday);
 if(holiday&&!previous)requestAnimationFrame(centerPlaza);
 $('square').dataset.time=mode;$('square').dataset.season=time;
 root.style.setProperty('--city-art','url('+new URL(holiday?'assets/city/plaza-newyear.webp?v=citizens1':time==='winter'?'assets/city/plaza-winter.webp?v=citizens1':'assets/city/plaza.webp?v=citizens1',document.baseURI).href+')');
 root.classList.toggle('still',quiet=still.checked);night=mode!=='day';winter=time==='winter';
 const list=loadOnlineList()?.list||[];
 const count=list.filter((p,i)=>!p.isMe&&(i+Math.floor(Date.now()/60000))%4===0).length;
 $('arenaN').textContent=count?' · '+count:'';$('arenaN').parentElement.title='Участники на арене · симуляция';
 draw(0)
}
// Coordinates are in the canvas's 1800x600 space for each art composition.
const wideDistrict=matchMedia('(min-width:1100px)');
function draw(t){
 const c=ctx;c.clearRect(0,0,1800,600);
 const district=$('square').dataset.district,wide=wideDistrict.matches;
 if(night){
  c.save();c.shadowColor='#ffad20';c.fillStyle='#ffdf78aa';c.shadowBlur=12;
  const lights=district==="residential"?(wide?[[800,315],[1000,315]]:[[735,315],[1065,315]]):wide?(district==='craft'?[[70,245],[645,265],[1095,265],[1700,305]]:district==='tavern'?(winter?[[440,335],[595,310]]:[[638,340],[1040,325]]):[[900,220],[1210,323],[530,384]]):(district==='craft'?[[74,285],[645,285],[1100,285],[1700,300]]:district==='tavern'?[[294,338],[636,337]]:[[918,220],[1390,311],[431,385]]);
  for(const [x,y] of lights){c.globalAlpha=.6+.2*Math.sin(t+x);c.beginPath();c.arc(x,y,3,0,7);c.fill();}
  c.restore();
 }
 if(district==='plaza'&&!winter){
  const flags=wide?[[896,6],[775,32],[532,232]]:[[908,6],[739,25],[1565,79],[212,224]];
  for(const [x,y] of flags){
   c.beginPath();c.moveTo(x,y);for(let i=0;i<=26;i++)c.lineTo(x+i,y+2*Math.sin(i*.24-t*4));
   for(let i=26;i>=0;i--)c.lineTo(x+i,y+7+2*Math.sin(i*.24-t*4));c.closePath();c.fillStyle='#c01f0b';c.fill();
  }
 }
 if(district==='craft')for(let i=0;i<6;i++){
  const p=(t*.24+i/6)%1,x=wide?440:447,y=wide?52:145;c.fillStyle='rgba(232,222,210,'+(.24*(1-p))+')';c.beginPath();c.arc(x-40*p+Math.sin(p*8+t)*6,y-50*p,4+p*10,0,7);c.fill();
 }
 if(district==='plaza'&&!winter)for(let i=0;i<4;i++){const p=(i/4+t*.16)%1;c.strokeStyle='rgba(255,255,255,'+(.65*(1-p))+')';c.lineWidth=2;c.beginPath();c.ellipse(900,wide?472:452,p*50,p*11,0,0,7);c.stroke();}
 if(district==='tavern'&&!winter)for(let i=0;i<5;i++){c.fillStyle='#ffffff80';c.fillRect(1380+55*i+12*Math.sin(t+i),370+8*i,14,1.5);}
 if(winter)for(let i=1;i<110;i++){c.fillStyle='#fffB';c.beginPath();c.arc((i*137+10*Math.sin(i+t))%1800,(i*113+t*(16+i%30))%600,1+i%3,0,7);c.fill()}
 if(holiday&&district==='plaza'){
  c.save();c.shadowColor='#ffad20';c.fillStyle='#ffefa3';
  for(const [x,y] of [[900,410],[892,448],[928,470],[866,478],[945,492]]){c.globalAlpha=.6+.35*Math.sin(2*t+x);c.shadowBlur=8;c.beginPath();c.arc(x,y,2,0,7);c.fill()}c.restore();
 }
}
weather();setInterval(weather,60000);
setInterval(()=>{if(!quiet&&!document.hidden&&currentTab==='city')draw(performance.now()/1000)},65);
const scene=n=>'url('+new URL('scenes.webp',document.baseURI).href+') '+(n%2*100)+'% '+(Math.floor(n/2)*100/3)+'% / 200% 400%';
window.stage=()=>{
 const n=Math.max(0,LOCATIONS.findIndex(l=>l.id===currentLocation));
 $('fight').style.setProperty('--place',scene(n));
 $('fight').dataset.place=currentLocation;
 const state=skillState;
 for(const who of ['p','e']){
  let target=$(who+'Side'), el=target.querySelector('.effects');
  if(!el){el=document.createElement('div');el.className='effects';target.prepend(el)}
  const fx=state?.[who];
  el.textContent=enemy&&fx?.fx>=0&&fx.until>battleRounds?TECHNIQUES[fx.fx].name:'';
 }
};
window.results=h=>{
 const [given,lost]=h.damage, title=h.result==='draw'?'Ничья':h.result==='win'?'Победа':'Поражение';
 const summary='<section class="resultSummary" data-result="'+h.result+'"><div class="resultArt" style="--resultHero:'+(player.gender==='Ж'?'100%':'0%')+';'+heroStyle(getPlayerAvatar(),player.equipment)+'" aria-hidden="true"></div><article><h2>'+title+'!</h2><p>Противник · '+h.enemy+'</p>'+
 '<div class="resultRewards"><b>Опыт +'+h.xp+'</b><b>Серебро +'+h.gold+'</b></div><h3>Личный вклад</h3><table class="ui-table"><tr><th>'+(['chaos','group'].includes(h.mode)?'Разменов':'Раундов')+'</th><th>Нанесено</th><th>Получено</th></tr><tr><td>'+h.rounds+'</td><td>'+given+'</td><td>'+lost+'</td></tr></table><p>Результат боя сохранён.</p>'+
 '<div class="resultActions">'+btn('Ход боя',"document.getElementById('popup').close();showHistory()")+btn('В город',"document.getElementById('popup').close();switchTab('city')")+btn('К боям',"document.getElementById('popup').close()")+'</div></article></section>';
 pop(title,summary);window.battleFx?.result(h.result);
};
function banner(n,label,tip){return '<div class="mural" style="background:'+scene(n)+'"></div><div class="words"><strong>'+label+'</strong><p>'+tip+'</p></div>'}
window.vendor=()=>{
 const t=currentShopTab,i=['weapons','knives','swords','axes','clubs'].includes(t)?0:['potions','scrolls'].includes(t)?2:1;
 const role=['Ратмир · оружейник','Добрыня · бронник','Веда · травница'][i];
 $('merchant').innerHTML=banner(6,role,'Выбери товар, чтобы узнать подробности.');
 $('merchant').querySelector('.words').insertAdjacentHTML('beforeend', ['Оружие','Доспехи','Зелья'].map((l,k)=>btn(l,"switchShopTab('"+['weapons','chest','potions'][k]+"')")).join(''));
 if(i)$('merchant').insertAdjacentHTML('afterbegin','<div class="seller">'+portrait(i===2?6:3)+'</div>')
};
$('smithy').innerHTML=banner(7,'Борислав · кузнец','Выбери вещь для работы. Броню укрепляем материалами, оружие точим свитками.');
let benchSlot;
window.workbench=slot=>{
 if(slot)benchSlot=slot;
 const eq=player.equipment,inst=eq[benchSlot],t=inst&&getTemplate(inst.id);
 const recipe=t&&!isWeapon(t)&&CRAFT_RECIPES[inst.craft||0];
 let html=recipe?'<div class="materials">'+gearImage(t)+['t1','t2','t3'].map((k,i)=>recipe[k]?'<span>'+['Грубый','Редкий','Остаток'][i]+'<b>'+player.materials[k]+' / '+recipe[k]+'</b></span>':'').join('')+'<span>Крафт<b>100%</b></span></div>':'';
 for(const key of SLOTS){
  const obj=eq[key];if(!obj)continue;
  const item=getTemplate(obj.id),cost=getRepairCost(key),up=UPGRADE_DATA[obj.upg||0];
  const forge=isWeapon(item)&&up;
  if(!forge&&!cost)continue;
  html+='<div class="toolsLine">'+gearImage(item)+'<b>'+esc(item.name)+'</b>';
  if(cost)html+=btn('Ремонт · '+cost,"repairItem('"+key+"')");
  if(forge)html+='<small>Свитки +'+up.lv+' × '+(player.scrolls?.['scroll_'+up.lv]||0)+' · Защита × '+(player.scrolls?.scroll_protect||0)+'</small>'+btn('Заточить +'+up.lv+' · '+up.chance+'%',"tryUpgrade('"+key+"',false)")+btn('С защитой · '+Math.min(100,up.chance+PROTECT_BONUS)+'%',"tryUpgrade('"+key+"',true)");
  html+='</div>'
 }
 $('bench').innerHTML=html
};
window.anvil=(ok,str)=>{tell((ok?'Успех · ':'Неудача · ')+str,ok);if(!quiet)$('smithy').animate([{filter:ok?'brightness(2)':'sepia(1)'},{filter:'none'}],700)};
const hashName=name=>Array.from(name).reduce((a,c)=>(a*31+c.codePointAt(0))>>>0,0);
const emblem=i=>'<i aria-hidden="true" class="insignia" style="--ix:'+i%6+';--iy:'+(i>=6?1:0)+'"></i>';
function look(eq,sex,avatar){
 return '--kit:'+heroStage(eq)+';--sex:'+(sex==='Ж'?1:0)+';'+heroStyle(avatar,eq)
}
window.shopModel=()=>'<span class="shopModel" aria-hidden="true" style="'+look(player.equipment,player.gender,getPlayerAvatar())+'"></span>';
function fitting(eq,sex=player.gender,avatar=getPlayerAvatar()){
 const icons=SLOTS.map(k=>{
  const t=eq[k]&&getTemplate(eq[k].id);
  return '<span class="pin '+(t?'':'blank')+'" title="'+esc(t?.name||SLOT_NAMES[k])+'">'+gearImage(t||{slot:k})+'</span>'
 });
 return '<div class="fitting" style="'+look(eq,sex,avatar)+'"><div>'+icons.slice(0,7).join('')+'</div><div>'+icons.slice(7).join('')+'</div></div>'
}
const medals=[
 ['Первая кровь',1,0],['Воин',10,1],['Ветеран',100,2],['Легенда',1000,3],['Бессмертный',10000,4],
 ['Непобедимый',10,5,true],['Несокрушимый',25,5,true]
];
function record(p){
 if(p.bestRun==null){
  p.bestRun=p.run=0;
  for(const e of [...(p.battleHistory||[])].reverse()){
   p.run=e.result==='win'?p.run+1:0;p.bestRun=Math.max(p.run,p.bestRun)
  }
 }
 p.badgeDates??={};
}
const value=(p,m)=>(m[3]?p.bestRun:p.wins)||0;
const won=(p,m)=>value(p,m)>=m[1];
window.recordRun=win=>{
 record(player);
 const before=medals.map(m=>won(player,m));
 player.run=win?player.run+1:0;player.bestRun=Math.max(player.bestRun,player.run);
 const after={...player,wins:player.wins+Number(win)};
 medals.forEach((m,i)=>{if(!before[i]&&won(after,m))player.badgeDates[i]=Date.now()})
};
function awards(p,own){
 let keys=medals.map((_,i)=>i);
 if(!own)keys=keys.filter(i=>won(p,medals[i]));
 const fav=p.favourites||[];
 keys.sort((a,b)=>Number(fav.includes(b))-Number(fav.includes(a)));
 return '<h3>Достижения</h3><div class="decorations">'+keys.map(i=>{
  const m=medals[i],ok=won(p,m),date=p.badgeDates?.[i];
  const tip=m[0]+' · '+Math.min(value(p,m),m[1])+' / '+m[1]+(m[3]?' побед подряд':' побед')+(date?' · '+new Date(date).toLocaleDateString('ru'):'');
  return '<span class="decoration '+(ok?'':'dim')+'" title="'+tip+'">'+emblem(m[2])+(fav.includes(i)?'★ ':'')+(i===0||m[3]?m[0]:m[1]+' побед')+'</span>'
 }).join('')+'</div>'
}
const hour=3600000;
const titles=[
 [0,'Странник'],[1,'Гость города'],[5,'Поселенец'],[15,'Горожанин'],
 [30,'Гражданин'],[75,'Уважаемый гражданин'],[150,'Почётный гражданин'],
 [300,'Старожил'],[500,'Долгожитель'],[1000,'Хранитель города'],
 [2000,'Живая легенда'],[5000,'Вне времени']
];
function currentTitle(p){
 const earned=titles.filter(([h])=>h*hour<=(p.activeMs||0));
 return earned.some(([,name])=>name===p.heroTitle)||p.oldTitles?.includes(p.heroTitle)||(typeof livingCity!=="undefined"&&livingCity.titles(p).includes(p.heroTitle))||(typeof heroJournal!=="undefined"&&heroJournal.titles(p).includes(p.heroTitle))
  ?p.heroTitle:earned.at(-1)[1];
}
function identity(p,own=false){
 const title=own?'<button class="heroTitle" type="button" onclick="showTitles()">'+esc(currentTitle(p))+'</button>':esc(currentTitle(p));
 return '<div class="identity"><i class="cameo" style="'+look(p.equipment,p.gender,p.avatarUrl)+'"></i><div>'+esc(p.name)+' ['+p.level+']<small>'+title+'</small></div></div>'
}
let tracked, lastTick, lastInput, lastWrite;
function trackHero(){
 if(tracked===player)return;
 tracked=player;
 lastTick=lastInput=lastWrite=performance.now();
 if(!player)return;
 if(player.activeMs==null){
  player.activeMs=0;
  player.oldTitles=medals.filter(m=>won(player,m)).map(m=>m[0]);
  const chosen=medals[player.rankId]?.[0];
  if(player.oldTitles.includes(chosen))player.heroTitle=chosen;
  save();
 }
}
let visible=!document.hidden;
function tick(flush=false){
 if(!saveSessionActive())return;
 trackHero();
 if(!player)return;
 const now=performance.now(),before=currentTitle(player);
 if(visible)player.activeMs+=Math.max(0,Math.min(now,lastInput+300000)-lastTick);
 lastTick=now;
 if(before!==currentTitle(player)){
  const button=document.querySelector('#portrait .heroTitle');
  if(button)button.textContent=currentTitle(player);
 }
 if(flush||now-lastWrite>=30000){
  lastWrite=now;
  // Only checkpoint the clock, never transient combat state.
  checkpointHeroTime(player.activeMs);
 }
 if($('popup').open&&$('titleChoice'))refreshTitles();
}
for(const type of ['pointerdown','keydown','wheel','touchmove','pointermove']){
 document.addEventListener(type,e=>{
  if(!e.isTrusted||document.hidden||!player)return;
  if(performance.now()-lastInput>300000)tick();
  lastInput=performance.now();
 },{passive:true,capture:true});
}
document.addEventListener('visibilitychange',()=>{
 tick(true);
 visible=!document.hidden;
 if(visible)lastInput=lastTick;
});
window.addEventListener('pagehide',()=>tick(true));
setInterval(()=>{if(visible)tick()},1000);
function refreshTitles(){
 const ms=player.activeMs,choice=$('titleChoice');
 const next=titles.find(([h])=>h*hour>ms);
 $('titleTime').textContent=Math.floor(ms/hour)+' ч '+Math.floor(ms/60000)%60+' мин';
 $('titleGoal').textContent=next?'Далее — '+next[1]+' · '+next[0]+' ч':'Все титулы за время открыты';
 $('titleProgress').value=next?ms/(next[0]*hour):1;
 const names=titles.filter(([h])=>h*hour<=ms).map(t=>t[1]).concat(player.oldTitles||[],typeof livingCity!=="undefined"?livingCity.titles(player):[],typeof heroJournal!=="undefined"?heroJournal.titles(player):[]);
 if(choice.length!==names.length+1){
  const selected=choice.length?choice.value:player.heroTitle;
  choice.replaceChildren(new Option('Автоматически',''),...names.map(n=>new Option(n,n)));
  choice.value=names.includes(selected)?selected:'';
 }
 $('titleCurrent').textContent=currentTitle(player);
}
window.showTitles=()=>{
 tick();
 pop('Мои титулы','<form id="titleForm"><p>В игре · <b id="titleTime"></b></p>'+
 '<p>Текущий титул · <b id="titleCurrent"></b></p><progress id="titleProgress" max="1"></progress>'+
 '<p id="titleGoal"></p><label>Показывать в паспорте<select id="titleChoice"></select></label>'+
 '<p><button>Сохранить</button></p></form>');
 refreshTitles();
 $('titleForm').onsubmit=e=>{
  e.preventDefault();
  player.heroTitle=$('titleChoice').value;
  save();passport();$('popup').close();
 };
};
function about(p){
 const info=p.about||{},[name,city,motto]=p.bio||[];
 const facts=[['Имя',name],['Пол',info.sex],['Возраст',info.age],['Город',city],['Занятие',info.job],['Девиз',motto]];
 const rows=facts.filter(([,v])=>v).map(([k,v])=>'<span><b>'+k+'</b> · '+esc(v)+'</span>').join('');
 return '<div class="bioFacts">'+rows+'</div>'+(info.text?'<div class="bioStory">'+esc(info.text)+'</div>':rows?'':'<p>Анкета пока не заполнена.</p>')
}
window.editAbout=()=>{
 const a=player.about||{},[name,city,motto]=player.bio||[];
 const field=(label,key,value,extra='maxlength="55"')=>'<label>'+label+'<input name="'+key+'" '+extra+' value="'+esc(value||'')+'"></label>';
 pop('О себе','<form id="aboutForm"><p>Все поля добровольные. Заполненные сведения видны в паспорте игрока.</p><div>'+
 field('Имя','first',name)+'<label>Пол<select name="sex"><option value="">Не указывать</option><option>Мужской</option><option>Женский</option></select></label>'+
 field('Возраст','years',a.age,'type="number" min="1" max="120"')+field('Город','city',city)+field('Занятие','job',a.job)+field('Девиз','motto',motto)+
 '</div><label>О себе<textarea name="story" rows="5" maxlength="600" placeholder="Чем увлекаешься? Что любишь в игре?">'+esc(a.text||'')+'</textarea></label><small id="remaining"></small><button>Сохранить</button> '+btn('Отмена','document.getElementById(&quot;popup&quot;).close()')+'</form>');
 const form=$('aboutForm'),story=form.elements.story;
 form.elements.sex.value=a.sex||'';
 story.oninput=()=>$('remaining').textContent=story.value.length+' / 600';
 story.oninput();
 form.onsubmit=e=>{
  e.preventDefault();
  const read=k=>form.elements.namedItem(k).value.trim();
  player.bio=['first','city','motto'].map(read);
  player.about={sex:read('sex'),age:read('years'),job:read('job'),text:read('story')};
  save();passport();$('popup').close();tell('Анкета сохранена')
 }
};
window.editHero=()=>{
 const p=player;
 pop('Достижения','<form id="bioForm">'+
 '<p>Избранные достижения · до трёх</p>'+medals.map((m,i)=>won(p,m)?'<label><input type="checkbox" name="medal" value="'+i+'" '+(p.favourites?.includes(i)?'checked':'')+'>'+m[0]+'</label>':'').join('')+
 '<p><button>Сохранить</button></p></form>');
 $('bioForm').onsubmit=e=>{
  e.preventDefault();const d=new FormData(e.target),f=d.getAll('medal').map(Number);
  if(f.length>3)return alert('Выбери не более трёх наград');
  p.favourites=f;
  save();passport();publicCard(p)
 }
};
function publicCard(p){
 pop('Паспорт игрока',identity(p)+'<div class="visitor">'+fitting(p.equipment,p.gender,p.avatarUrl??-1)+'<aside><h3>О герое</h3>'+
 about(p)+
 '<p>Клан · '+['Соколы','Стражи','Рыси'][hashName(p.name)%3]+' (демо)</p>'+emblem(9)+'<p>Характеристики скрыты</p><div id="actions"></div></aside></div>'+awards(p,false))
}
window.passport=()=>{
 record(player);trackHero();
 $('portrait').innerHTML=identity(player,true)+fitting(player.equipment)+btn('Выбрать внешность','chooseHeroAppearance()')+btn('Открыть рюкзак',"switchTab('bag')");
 $('aboutMe').innerHTML='<h3>О себе</h3>'+about(player)+btn('Редактировать','editAbout()');
 $('honours').innerHTML=btn('Боевые приёмы','openTechniques()')+awards(player,true)+(typeof livingCity!=="undefined"?livingCity.reputation(player):"")+btn('История боёв','showHistory()')+btn('Избранные достижения','editHero()')
};
window.chooseHeroAppearance=()=>{
 const ids=player.gender==='Ж'?FEMALE_AVATARS:MALE_AVATARS;
 pop('Внешность героя','<p>Три бесплатных образа. Характеристики и вещи не изменятся.</p><div class="heroChoices">'+heroChoices(ids,getPlayerAvatar(),'changeHeroAppearance')+'</div>');
};
window.changeHeroAppearance=id=>{
 const ids=player.gender==='Ж'?FEMALE_AVATARS:MALE_AVATARS;
 if(!ids.includes(id)||enemy)return;
 player.avatarUrl=id;
 save();passport();$('popup').close();tell('Внешность сохранена');
};
window.publicSelf=()=>publicCard(player);
window.openVisitor=profile;

document.addEventListener('click',e=>{
 const t=e.target.closest('[data-try]');if(!t)return;
 const d=getTemplate(t.dataset.try);if(!d)return;
 const eq={...player.equipment};if(d.twoHand)delete eq.shield;
 if(d.slot==='shield'&&eq.weapon&&getTemplate(eq.weapon.id).twoHand)delete eq.weapon;
 eq[d.slot==='ring1'&&eq.ring1&&!eq.ring2?'ring2':d.slot]=makeItemInstance(d.id);
 pop('Примерка · '+d.name,fitting(eq)+'<p>'+esc(bonusText(d.bonus))+' · '+d.price+' монет</p><small>Пробный комплект. Вещи и монеты сохранены.</small>');
 if(currentTab==='shop')advanceCityIntro('try');
});
function face(n){
 const mouths=['M7 14Q12 21 17 14','M6 14Q12 24 18 14Z','M7 18Q12 12 17 18','M7 15Q12 19 17 14','M10 17A2 3 0 1 1 14 17A2 3 0 1 1 10 17','M8 16H16'];
 return '<svg class="laugh" viewBox="0 0 24 24" aria-label="'+['Радость','Смех','Грусть','Подмигивание','Удивление','Гнев'][n]+'"><circle cx="12" cy="12" r="11" fill="'+(n===5?'#ed9162':'#ffd584')+'" stroke="#8b5222"/><path d="M7 10h1 '+(n===3?'M14 10q2-3 4 0':'M16 10h1')+'" stroke="#57291d" stroke-width="2.7" stroke-linecap="round"/><path d="'+mouths[n]+'" fill="'+(n===1||n===4?'#812a20':'none')+'" stroke="#5d2f19" stroke-width="1.5"/></svg>'
}
window.richChat=text=>String(text).split(/(\[вещь:[a-zA-Z0-9_-]+\]|:лик[0-5]:)/g).map((token,i)=>{
 if(i%2===0)return esc(token);
 if(token.startsWith(':'))return face(Number(token[4]));
 const item=getTemplate(token.slice(6,-1));
 return item?'<a href="#" data-show="'+esc(item.id)+'">['+esc(item.name)+']</a>':esc(token)
}).join('');
function insert(token){
 const input=$('chatInput');
 if(input.value.length+token.length+1>input.maxLength){tell('В сообщении недостаточно места',false);return}
 input.value+=token+' ';$('popup').close();input.focus()
}
window.faces=()=>pop('Настроение',Array.from({length:6},(_,i)=>'<button data-face="'+i+'">'+face(i)+'</button>').join(''));
window.shareGear=()=>{
 const items=[...new Set([...Object.values(player.equipment),...player.inventory].filter(Boolean).map(i=>i.id))].map(getTemplate).filter(Boolean);
 pop('Показать вещь',items.map(t=>'<button class="share" data-send="'+esc(t.id)+'">'+gearImage(t)+esc(t.name)+'</button>').join('')||'В рюкзаке ещё нет вещей.')
};
window.contacts=()=>{
 const list=k=>(player[k]||[]).map(n=>'<button data-nick="'+esc(n)+'">'+esc(n)+'</button>').join('')||'<p>Список пуст</p>';
 pop('Друзья',list('friends')+'<h3>Игнорирую</h3>'+list('ignored'))
};
function profile(name){
 if(!player||name==='Система')return;if(name===player.name)return publicSelf();
 const popup=$('popup'), friend=player.friends?.includes(name), muted=player.ignored?.includes(name);
 const target=exchanges.participant(name)||arena13.participant(name)||FAKE_PVP_LEADERS.find(p=>p.name===name)||loadOnlineList()?.list.find(p=>p.name===name);
 const seed=hashName(name),level=target?.level??(seed%6+1),equipment={};
 for(const slot of SLOTS){
  if(!['weapon','chest','shield'].includes(slot)&&seed%(slot.length+3)>level)continue;
  const items=SHOP_TABLE.filter(t=>t.slot===slot&&!t.twoHand&&(t.req?.level||0)<=level);
  if(items.length&&level)equipment[slot]={id:items[seed%items.length].id}
 }
 const wins=target?.pvpWins??level*14+seed%10;
 publicCard({name,level,gender:target?.gender||ENEMY_GENDERS[name],equipment,wins,bestRun:Math.min(wins,seed%14),about:{sex:(target?.gender||ENEMY_GENDERS[name])==='Ж'?'Женский':'Мужской',age:20+seed%25,job:['Картограф','Кузнец','Травник'][seed%3],text:['Рисую карты подземелий. Ищу спутников для похода в пещеры.','Днём кую мечи, вечером испытываю их на арене.','Собираю травы у городских стен и варю зелья.'][seed%3]},bio:['',['Псков','Тверь','Новгород'][seed%3], ['Честь дороже золота','Щит хранит товарища','Победа любит смелых'][seed%3]]});
 function action(text,fn){
  const button=document.createElement('button');button.textContent=text;button.onclick=()=>{popup.close();fn()};$('actions').append(button)
 }
 function flip(k){
  player[k]??=[];player[k]=player[k].includes(name)?player[k].filter(n=>n!==name):[...player[k],name];
  save();chatRenderMessages();chatRenderTabs();chatRenderMinibar();tell('Список обновлён')
 }
 if(!muted)action('Написать',()=>{if(!docked())openChat();startPMWith(name)});
 action(friend?'Убрать из друзей':'Добавить в друзья',()=>flip('friends'));
 action(muted?'Снять игнор':'Игнорировать',()=>flip('ignored'));
 if(!muted)action('Дуэль с ботом',()=>{
  if(!saveSessionActive())return;
  if(typeof expedition!=='undefined'&&expedition.active())return tell('Сначала выйди из штольни с добычей',false);
  if(!guardGathering())return;
  if(arena13.waiting)return tell('Сначала покинь заявку',false);
  if(enemy||!$('pvpSearchOverlay').classList.contains('hidden'))return tell('Сначала закончи текущий поединок',false);
  if(player.level<DUEL_MIN_LEVEL)return tell('Требуется уровень '+DUEL_MIN_LEVEL,false);
  const wait=(player.pvpLastFight||0)+PVP_COOLDOWN_MS-Date.now();
  if(wait>0)return tell('До дуэли '+Math.ceil(wait/1000)+' сек.',false);
  if(player.hp<=0)return tell('Сначала восстанови здоровье',false);
  closeChatForce();currentLocation='arena';switchTab('fight');enemy=makePvPEnemy();if(!enemy)return noOpponentFound();enemy.name=name;
  enemy.level=player.level;enemy.isHigherLevel=false;startPvPFight()
 });
 $('actions').insertAdjacentHTML('beforeend','<small>Тренировочная дуэль подстраивается под твой уровень.</small>')
}
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-show],[data-send],[data-face],[data-nick]');
 if(!t)return;
 const d=t.dataset;
 if(d.nick)return profile(d.nick);
 if(d.face)return insert(':лик'+d.face+':');
 if(d.send)return insert('[вещь:'+d.send+']');
 e.preventDefault();const obj=getTemplate(d.show);
 if(obj)pop(obj.name,'<div class="token">'+gearImage(obj)+'</div><p>'+(obj.dmgMin?'Урон '+obj.dmgMin+'–'+obj.dmgMax+' · ':'')+esc(bonusText(obj.bonus))+'</p><p>'+esc(reqText(obj))+' · '+obj.price+' монет</p>')
},true);
document.addEventListener('contextmenu',e=>{const t=e.target.closest('[data-nick]');if(t){e.preventDefault();profile(t.dataset.nick)}});
const sync=()=>{if(!player)return;if(currentTab==='forge')workbench();weather()};
new MutationObserver(sync).observe($('folio'),{childList:true});
if(player){passport();vendor();stage();workbench();chatRenderMessages();weather();if(currentTab==='shop')renderShop()}
})();
