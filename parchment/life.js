(()=>{
'use strict';
const $=s=>document.getElementById(s), root=document.documentElement;
const btn=(label,fn)=>'<button type="button" onclick="'+fn+'">'+label+'</button>';
const pop=(h,html)=>{ $('pop').innerHTML='<h3>'+esc(h)+'</h3>'+html;if(!$('popup').open)$('popup').showModal() };
const toast=document.createElement('output');toast.id='notice';document.body.append(toast);
let timer;
function tell(msg,ok=true){toast.textContent=msg;toast.className=ok?'yes':'no';clearTimeout(timer);timer=setTimeout(()=>toast.className='',3100)}
const canvas=$('weather'),ctx=canvas.getContext('2d');
canvas.width=1800;canvas.height=600;
const still=$('still'),sky=$('skyMode'),season=$('season');
let night,winter,quiet;
for(const el of [sky,season,still]){
 const key='classic.'+el.id,v=localStorage.getItem(key);
 if(el===still)el.checked=v===null?matchMedia('(prefers-reduced-motion: reduce)').matches:v==='true';
 else el.value=v||'auto';
 el.onchange=()=>{localStorage.setItem(key,el===still?el.checked:el.value);weather()}
}
function weather(){
 const date=new Date(),h=date.getHours();
 const mode=sky.value==='auto'?(h<6||h>=22?'night':h<8||h>=18?'sunset':'day'):sky.value;
 const time=season.value==='auto'?['winter','spring','summer','autumn'][Math.floor(((date.getMonth()+1)%12)/3)]:season.value;
 $('square').dataset.time=mode;$('square').dataset.season=time;
 root.classList.toggle('still',quiet=still.checked);night=mode!=='day';winter=time==='winter';
 const list=loadOnlineList()?.list||[];
 const count=list.filter((p,i)=>!p.isMe&&(i+Math.floor(Date.now()/60000))%4===0).length;
 $('arenaN').textContent=count?' · '+count:'';$('arenaN').parentElement.title='Участники на арене · симуляция';
 draw(0)
}
const lamps=[[788,170],[816,174],[847,174],[961,167],[994,172],[1038,174],[1100,173],[1290,260],[1320,260],[1406,263],[1440,260],[493,340],[381,338],[471,482],[1220,470],[1512,445]];
function draw(t){
 const c=ctx;c.clearRect(0,0,1800,600);
 if(night){
  c.fillStyle=$('square').dataset.time==='night'?'#10234d82':'#bd4a1326';c.fillRect(0,0,1800,600);
  for(const [x,y] of lamps){
   c.shadowColor='#ffad20';c.shadowBlur=15+3*Math.sin(t+x);c.fillStyle='#ffdf78';c.fillRect(x,y,5,9);c.shadowBlur=0
  }
 }
 for(let i=0;i<8;i++){
  const p=(t*.24+i/8)%1;
  c.fillStyle='rgba(240,232,218,'+(.35*(1-p))+')';c.beginPath();c.arc(352-65*p+Math.sin(p*8+t)*6,396-105*p,5+p*14,0,7);c.fill()
 }
 for(let i=0;i<5;i++){
  let p=(i/5+t*.56)%1;
  c.strokeStyle='rgba(255,255,255,'+(1-p)+')';c.lineWidth=2;c.beginPath();c.ellipse(923,375,p*59,p*14,0,0,7);c.stroke();
  c.fillStyle='#ffffff88';c.fillRect(1560+34*i+14*Math.sin(t+i),283+8*i,14,1.5)
 }
 for(const [x,y] of [[914,6],[834,24],[1386,14],[451,157]]){
  c.beginPath();c.moveTo(x,y);for(let i=0;i<=36;i++)c.lineTo(x+i,y+4*Math.sin(i*.18-t*4));
  for(let i=36;i>=0;i--)c.lineTo(x+i,y+9+4*Math.sin(i*.18-t*4));c.closePath();c.fillStyle='#c01f0b';c.fill()
 }
 if(winter)for(let i=1;i<200;i++){c.fillStyle='#fffC';c.beginPath();c.arc((i*137+10*Math.sin(i+t))%1800,(i*113+t*(16+i%30))%600,1+i%3,0,7);c.fill()}
}
weather();setInterval(weather,60000);
setInterval(()=>{if(!quiet&&!document.hidden&&currentTab==='city')draw(performance.now()/1000)},65);
const scene=n=>'url(scenes.webp) '+(n%2*100)+'% '+(Math.floor(n/2)*100/3)+'% / 200% 400%';
window.stage=()=>{
 const n=Math.max(0,LOCATIONS.findIndex(l=>l.id===currentLocation));
 $('fight').style.setProperty('--place',scene(n));
 $('fight').dataset.place=currentLocation;
 const state=skillState;
 for(const who of ['p','e']){
  let target=$(who+'Side'), el=target.querySelector('.effects');
  if(!el){el=document.createElement('div');el.className='effects';target.prepend(el)}
  const fx=state?.[who+'Fx']||{};
  el.textContent=enemy&&state?[state[who+'Stun']?'Оглушение':'',fx.wall?'Стена':'',fx.shadow?'Тень · '+fx.shadow:'',fx.rush?'Рывок':'',fx.pierce?'Пронзание':'',fx.series?'Серия':'',fx.gCrit?'Верный крит':''].filter(Boolean).join(' · '):''
 }
};
window.pulse=(f,kind,n)=>{
 const el=document.createElement('b');el.className='flash '+(kind==='Крит'?'fatal':'');
 el.textContent=kind+(n?' −'+n:'');$(f===player?'pSide':'eSide').append(el);
 setTimeout(()=>el.remove(),1050)
};
window.results=h=>{
 const [given,lost]=h.damage;
 pop(h.result==='win'?'Победа':'Поражение','<p>Противник · '+h.enemy+'</p><table><tr><th>Раундов</th><th>Нанесено</th><th>Получено</th></tr><tr><td>'+h.rounds+'</td><td>'+given+'</td><td>'+lost+'</td></tr></table><p>Опыт +'+h.xp+' &nbsp; Монеты +'+h.gold+'</p>'+btn('Ход боя',"document.getElementById('popup').close();showHistory()")+btn('На арену',"document.getElementById('popup').close()"));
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
function mannequin(eq){
 const item=k=>eq[k]&&getTemplate(eq[k].id);
 const tone=k=>['#904333','#3c5a64','#8a6337','#3a5443','#43445d'][Array.from(eq[k]?.id||'').reduce((n,c)=>n+c.charCodeAt(0),0)%5];
 const f=player.gender==='Ж',hair=f?'#b87130':'#492f22';
 function hand(k){
  const t=item(k);if(!t)return '';
  if(t.slot==='shield')return '<path d="M37 145Q77 122 115 147L109 216Q91 255 74 260Q45 240 40 213Z" fill="'+tone(k)+'" stroke="#cfac65" stroke-width="6"/><path d="M74 144V240M43 180H110" stroke="#ddba6c" stroke-width="9"/><circle cx="74" cy="180" r="13" fill="url(#metal)"/>';
  const type=t.type;
  return '<g transform="translate(49 192) rotate(-13)"><path d="M0 25V-99" stroke="#503429" stroke-width="9"/>'+
   (type==='axes'?'<path fill="url(#metal)" d="M-5-111L-32-127Q-43-103-36-71L-5-93H19L15-117Z"/>':type==='clubs'?'<path fill="url(#metal)" d="M-8-126L-20-106L-11-80H10L21-106L9-126Z"/><path d="M0-125V-81" stroke="#e8cd85" stroke-width="5"/>':'<g transform="scale(1 '+(type==='knives'?'.62':'1')+')"><path d="M-8-18L-6-128L0-150L7-128L8-18Z" fill="url(#metal)"/><path d="M-21-19H21" stroke="#ca9849" stroke-width="8"/></g>')+'<circle cy="25" r="6" fill="#e1ae5e"/></g>'
 }
 const half=(mirror)=>'<g transform="'+(mirror?'translate(280 0) scale(-1 1)':'')+'"><path fill="#4a372b" d="M94 202L133 212L121 281L107 348L72 347L86 266Z"/><path fill="'+(item('legs')?tone('legs'):'#63422e')+'" d="M78 310H117L110 353L116 369Q77 379 51 366L60 355L78 346Z"/>'+
 (item('greaves')?'<path fill="url(#metal)" d="M79 263L102 251L124 269L115 329L76 332Z"/><path d="M81 280L119 278M80 316L115 314" stroke="#b48b50" stroke-width="5"/>':'')+
 '<path fill="url(#linen)" d="M99 100L77 102L52 145L39 189L62 196L87 160L106 137Z"/>'+
 (item('bracers')?'<path fill="url(#metal)" d="M51 143L81 156L64 187L39 174Z"/>':'')+
 '<ellipse cx="49" cy="193" rx="14" ry="17" fill="'+(item('wrists')?'#5c3827':'#d69866')+'"/>'+hand(mirror?'shield':'weapon')+'</g>';
 return '<svg class="mannequin" viewBox="0 0 280 390" role="img" aria-label="Герой в текущем снаряжении">'+
 '<defs><linearGradient id="metal"><stop stop-color="#394046"/><stop offset=".32" stop-color="#efebd8"/><stop offset=".62" stop-color="#90999c"/><stop offset="1" stop-color="#3b424d"/></linearGradient><linearGradient id="linen"><stop stop-color="#7b5136"/><stop offset=".4" stop-color="#dbb071"/><stop offset="1" stop-color="#91633d"/></linearGradient><pattern id="links" width="7" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="3" fill="none" stroke="#332722" stroke-opacity=".5"/></pattern></defs>'+
 '<ellipse cx="140" cy="368" rx="105" ry="13" fill="#50342144"/><g stroke="#402a20" stroke-width="2.2" stroke-linejoin="round"><path fill="#822e23" d="M81 98Q133 66 191 92L246 334Q143 301 29 344Z"/>'+
 '<path fill="'+hair+'" d="M112 58Q104 19 141 21Q176 26 168 69L181 '+(f?126:82)+'H97Z"/><path fill="#e7ac78" d="M129 67V99H153V66Z"/>'+
 '<path fill="#edb582" d="M118 43Q140 24 162 44L160 69Q141 93 122 70Z"/><path d="M123 52L134 54M146 54L156 52M140 55L137 63L142 64M134 70Q140 72 146 70" fill="none"/><path d="M119 60L113 38Q132 5 163 34L166 61L151 38L120 49Z" fill="'+hair+'"/>'+
 (item('head')?'<path fill="url(#metal)" d="M109 51Q111 23 140 10Q170 22 171 51L164 80L157 60V49H123V61L114 79Z"/><path d="M110 46Q140 38 170 46M140 12V59" stroke="#cc9d4c" stroke-width="5" fill="none"/>':'')+
 '<path d="M89 102L127 86L141 101L152 86L194 102L177 183L202 249L82 248L101 182Z" fill="url(#linen)"/>'+half(false)+
 '<path d="M87 105L128 88L141 104L155 88L193 105L175 181L197 243Q140 259 83 243L105 181Z" fill="'+(item('chest')?tone('chest'):'url(#linen)')+'"/>'+
 (item('chest')?'<path fill="url(#links)" d="M88 103H192L175 180L197 243H83L105 180Z"/><path fill="url(#metal)" d="M84 139L70 122Q77 87 111 99L122 125ZM161 125L171 99Q204 87 211 122L197 138Z"/><path d="M105 115L141 139L176 115L172 170L140 185L109 170Z" fill="url(#metal)"/>':'')+
 '<path d="M96 98L176 183" stroke="#683e23" stroke-width="11"/>'+
 (item('amulet')?'<path fill="none" stroke="#fdd67d" d="M117 93L141 132L163 93"/><circle cx="141" cy="132" r="8" fill="#b33522" stroke="#fad171"/>':'')+
 (item('belt')?'<path fill="#553326" d="M101 178H178L181 196H98Z"/><rect x="129" y="176" width="22" height="22" fill="#c69347"/>':'')+half(true)+'</g></svg>'
}
function fitting(eq){
 const icons=SLOTS.map(k=>{
  const t=eq[k]&&getTemplate(eq[k].id);
  return '<span class="pin '+(t?'':'blank')+'" title="'+esc(t?.name||SLOT_NAMES[k])+'">'+gearImage(t||{slot:k})+'</span>'
 });
 return '<div class="fitting"><div>'+icons.slice(0,7).join('')+'</div>'+mannequin(eq)+'<div>'+icons.slice(7).join('')+'</div></div>'
}
window.passport=()=>{
 const awards=[[player.wins>=1,'Первая победа'],[player.wins>=10,'Десять побед'],[player.pvpWins>0,'Дуэлянт'],[player.level>=5,'Ветеран'],[(player.questsClaimed||[]).length>0,'Поручение замка']];
 const h=Array.from(player.name).reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,0);
 $('portrait').innerHTML='<div class="identity">'+portrait(getPlayerAvatar())+'<div>'+crest(player.name)+esc(player.name)+' · '+['Соколы','Стражи','Рыси'][h%3]+' · '+['Свет','Равновесие','Тьма'][Math.floor(h/3)%3]+'<small>Клан и склонность · демо</small></div></div>'+fitting(player.equipment)+btn('Открыть рюкзак',"switchTab('bag')");
 $('honours').innerHTML='<h3>Достижения</h3>'+awards.map(([ok,label])=>'<span class="seal '+(ok?'earned':'')+'">'+(ok?'✦ ':'◇ ')+label+'</span>').join('')+'<p>Занятие · '+({short:'Подмастерье · 4 ч',medium:'Ремесленник · 6 ч',long:'Мастер · 8 ч'}[player.workShift]||'Свободен')+'</p>'+btn('История боёв','showHistory()')+btn('Подробнее','showPlayerCard()')
};
$('homeInfo').insertAdjacentHTML('afterend','<section id="honours"></section>');
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-try]');if(!t)return;
 const d=getTemplate(t.dataset.try);if(!d)return;
 const eq={...player.equipment};if(d.twoHand)delete eq.shield;
 if(d.slot==='shield'&&eq.weapon&&getTemplate(eq.weapon.id).twoHand)delete eq.weapon;
 eq[d.slot==='ring1'&&eq.ring1&&!eq.ring2?'ring2':d.slot]=makeItemInstance(d.id);
 pop('Примерка · '+d.name,fitting(eq)+'<p>'+esc(bonusText(d.bonus))+' · '+d.price+' монет</p><small>Пробный комплект. Вещи и монеты сохранены.</small>')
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
 if(!player||name===player.name||name==='Система')return;
 const popup=$('popup'), friend=player.friends?.includes(name), muted=player.ignored?.includes(name);
 const target=loadOnlineList()?.list.find(p=>p.name===name);
 pop(name,'<p>'+crest(name)+' '+(target?'Уровень '+target.level+' · ':'')+'Бот</p><div id="actions"></div>');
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
  if(enemy||!$('pvpSearchOverlay').classList.contains('hidden'))return tell('Сначала закончи текущий поединок',false);
  if(player.level<DUEL_MIN_LEVEL)return tell('Требуется уровень '+DUEL_MIN_LEVEL,false);
  const wait=(player.pvpLastFight||0)+PVP_COOLDOWN_MS-Date.now();
  if(wait>0)return tell('До дуэли '+Math.ceil(wait/1000)+' сек.',false);
  if(player.hp<=0)return tell('Сначала восстанови здоровье',false);
  closeChatForce();currentLocation='arena';switchTab('fight');enemy=makePvPEnemy();enemy.name=name;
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
if(player){passport();vendor();stage();workbench();chatRenderMessages();weather()}
})();
