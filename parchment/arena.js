const arena13=(()=>{
 const $=id=>document.getElementById(id);
 const light=$('gameLight');
 function shade(){
  $('lightValue').textContent=light.value+'%';
  document.documentElement.style.filter=light.value==='100'?'':'brightness('+light.value+'%)';
 }
 light.value=localStorage.getItem('classicBrightness')||'100';
 light.oninput=()=>{shade();localStorage.setItem('classicBrightness',light.value)};
 shade();
 const modes={
  practice:['Тренировочные','Отработка ударов с ботом. Здоровье и вещи сохраняются. Без наград и статистики.','Начать тренировку'],
  fists:['Физические','Кулачный бой один на один. Без снаряжения и особых приёмов.','Выйти на бой'],
  duel:['Дуэли','Рейтинговый поединок один на один с ботом.','Искать соперника'],
  group:['Групповые','Выбери размер команды. Союзники и противники — боты.','Собрать команду'],
  chaos:['Хаотичные','Шесть бойцов случайно делятся на две команды. Союзники и противники — боты.','Вступить в бой']
 };
 let selected='group',active='',squad=null,initialHp;
 let rooms=[],pending=null,match=null,filter=0,mine=true,used=false;
 const label=()=>modes[active]?.[0]||'Поединок';
 const board=$('locationTabs');
 const titles={group:'Групповые бои',chaos:'Хаотичные бои',practice:'Тренировки',fists:'Физические бои',duel:'Дуэли'};
 const allowed=r=>player.level>=r.low&&player.level<=r.high;
 const count=r=>r.rows.flat().length;
 const chaos=()=>selected==='chaos';
 const cap=r=>chaos()?r.limit:r.limit/2;
 const stamp=r=>{const s=Math.max(0,Math.ceil((r.until-Date.now())/1000));return two(Math.floor(s/60))+':'+two(s%60)};
 function recruit(r){
  const pool=['Ворон','Лада','Сокол','Лира','Ратмир','Барс','Мирон','Рысь','Гром','Иней','Веста','Север','Яр','Лис','Заря','Рута','Олег','Клён','Яромир','Сова'];
  return pool.filter(n=>n!==player.name&&!rooms.some(q=>q.rows.flat().includes(n))&&!r.rows.flat().includes(n))[Math.floor(Math.random()*3)]||'Страж '+(count(r)+1)
 }
 function fill(r){
  const row=r.rows.reduce((a,b)=>a.length<=b.length?a:b);
  if(count(r)<r.limit)row.push(recruit(r))
 }
 function room(limit,seconds,wait){
  return {limit,seconds,until:Date.now()+wait*1000,rows:chaos()?[[]]:[[],[]],low:Math.max(0,player.level-1),high:Math.min(MAX_LEVEL,player.level+1),level:player.level}
 }
 function refresh(){
  rooms=[];
  for(let i=0;i<3;i++){
   const limit=chaos()?[5,6,8][i]:selected==='group'?[4,6,4][i]:2;
   const r=room(limit,[60,90,180][i],120+i*60);
   if(i===2&&player.level<MAX_LEVEL){r.low=player.level+1;r.high=Math.min(MAX_LEVEL,r.low+2);r.level=r.low}
   rooms.push(r);
   for(let j=0;j<Math.max(1,limit-1-i);j++)fill(r)
  }
  draw()
 }
 function card(r){
  const i=rooms.indexOf(r);
  const title=chaos()?'Общий набор':cap(r)+' на '+cap(r);
  const row=(names,k)=>{
   const list=names.map(n=>'<b data-nick="'+esc(n)+'">'+esc(n)+' ['+(n===player.name?player.level:r.level)+']</b>').join(', ');
   const join=!pending&&allowed(r)&&names.length<cap(r)?'<button data-join="'+i+'" data-team="'+k+'">'+(r.limit===2?'Принять':'Вступить')+'</button>':'';
   return '<div class="band '+(chaos()?'pool':k?'blue':'red')+'"><span>'+(list||'Свободно')+'</span><strong>'+names.length+'/'+cap(r)+'</strong>'+join+'</div>'
  };
  return '<article><header><time data-clock="'+i+'">'+stamp(r)+'</time>'+title+' · Ур. '+r.low+'–'+r.high+' · Ход '+r.seconds+' с</header>'+
   (r.note?'<p>'+esc(r.note)+'</p>':'')+r.rows.map(row).join('')+
   '<small>'+(r.potion?'Одно зелье за бой':'Без зелий')+(r.pass?' · Закрытая заявка':'')+(!allowed(r)?' · Не подходит уровень':'')+'</small></article>'
 }
 function draw(){
  if(!player||enemy||currentLocation!=='arena')return;
  const list=rooms.filter(r=>(!mine||allowed(r))&&(!filter||r.limit===filter));
  board.innerHTML='<div class="register"><header>'+(pending?'Сбор участников':'Заявки · '+titles[selected])+
   (!pending?'<button data-do="refresh">Обновить</button>':'')+'</header>'+
   (pending?'':'<div class="filters">'+(selected==='group'?[0,4,6].map(n=>'<button aria-pressed="'+(filter===n)+'" data-filter="'+n+'">'+(n?n/2+' на '+n/2:'Все')+'</button>').join(''):'')+'<label><input id="myLevel" type="checkbox" '+(mine?'checked':'')+'> Мой уровень</label></div>')+
   (pending?card(pending)+'<p>'+(count(pending)===pending.limit?'Начинаем через несколько секунд…':pending.pass?'Пригласи ботов по коду.':'Боты присоединяются. Бой начнётся при заполнении.')+'</p>'+
    (pending.pass&&count(pending)<pending.limit?'<button data-do="invite">Пригласить бота</button>':'')+
    (chaos()&&count(pending)<pending.limit?'<button data-do="now">Начать сейчас</button>':'')+'<button data-do="leave">Покинуть заявку</button>':
    list.map(card).join('')||'<p>Подходящих заявок нет. Создай свою или измени фильтры.</p>')+
   '<p class="hint">'+(chaos()?'Перед боем все перемешиваются. При нечётном составе добавится бот.':'Локальная арена · соперники и союзники — боты.')+'</p></div>'
 }
 function lobby(c){
  c.innerHTML='<div class="arenaList"><h3>Арена · Виды боёв</h3>'+Object.entries(modes).map(([k,m])=>'<button data-mode="'+k+'" aria-pressed="'+(k===selected)+'" '+(pending?'disabled':'')+'>'+m[0]+'</button>').join('')+
  '<p>'+(selected==='practice'?modes.practice[1]:selected==='fists'?modes.fists[1]:chaos()?'Вступай в общий список. Стороны определятся при старте.':'Выбери заявку или создай свою.')+'</p>'+
  '<button id="createRoom" '+(pending?'disabled':'')+'>Создать заявку</button></div>';
  c.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(pending)return;selected=b.dataset.mode;filter=0;rooms=[];renderBattleScreen()});
  $('createRoom').onclick=create;
  $('newEnemyBtn').classList.add('hidden');$('duelBtn').classList.add('hidden');
  if(!rooms.length||(!pending&&rooms[0].level!==player.level))refresh();else draw()
 }
 function enter(r,k){
  if(pending||enemy||!allowed(r)||r.until<=Date.now()||r.rows[k].length>=cap(r))return;
  if(selected==='duel'){
   const seconds=Math.ceil(((player.pvpLastFight||0)+PVP_COOLDOWN_MS-Date.now())/1000);
   if(seconds>0)return alert('До дуэли '+seconds+' сек.');
   if(player.level<DUEL_MIN_LEVEL)return alert('Дуэли с уровня '+DUEL_MIN_LEVEL)
  }
  r.rows[k].push(player.name);pending=r;rooms=[r];r.next=Date.now()+3000;renderBattleScreen()
 }
 function create(){
  const form=$('roomForm');
  const sel=(key,label,values)=>'<label>'+label+'<select name="'+key+'">'+values.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label>';
  form.innerHTML='<h3>'+titles[selected]+'</h3>'+
   (chaos()?'<label>Мест до распределения<input type="number" min="2" max="10" value="6" required name="limit"></label>':selected==='group'?sel('limit','Формат',[[4,'2 на 2'],[6,'3 на 3']]):'<p>Поединок 1 на 1</p>')+
   '<label>Уровень от<input type="number" required name="low" min="0" max="'+player.level+'" value="'+Math.max(0,player.level-1)+'"></label><label>До<input type="number" required name="high" min="'+player.level+'" max="'+MAX_LEVEL+'" value="'+Math.min(MAX_LEVEL,player.level+1)+'"></label>'+
   sel('seconds','Ход в секундах',[60,30,90,180].map(v=>[v,v]))+sel('wait','Ожидание в минутах',[3,1,5,10].map(v=>[v,v]))+
   (['group','chaos','duel'].includes(selected)?'<label>Разрешить одно зелье<input name="potion" type="checkbox"></label>':'')+
   '<label>Код для закрытой заявки<input name="pass" autocomplete="off" maxlength="12" placeholder="Необязательно"></label><label>Комментарий<input name="note" maxlength="90"></label><small>В тестовом мире закрытую заявку можно заполнить ботами по коду.</small><p><button>Создать</button> <button type="button" id="cancelRoom">Отмена</button></p>';
  $('cancelRoom').onclick=()=>$('roomDialog').close();
  form.onsubmit=e=>{
   e.preventDefault();const d=Object.fromEntries(new FormData(form)),r=room(+d.limit||2,+d.seconds,+d.wait*60);
   Object.assign(r,{low:+d.low,high:+d.high,note:d.note.trim(),pass:d.pass.trim(),potion:!!d.potion});
   $('roomDialog').close();enter(r,0)
  };
  $('roomDialog').showModal()
 }
 board.addEventListener('change',e=>{if(e.target.id==='myLevel'){mine=e.target.checked;draw()}});
 board.addEventListener('click',e=>{
  const d=e.target.dataset;
  if(d.join!=null)return enter(rooms[d.join],+d.team);
  if(d.filter!=null){filter=+d.filter;draw()}
  if(d.do==='refresh')refresh();
  if(d.do==='leave'){clear();renderBattleScreen()}
  if(d.do==='now')launch();
  if(d.do==='invite'&&pending){
   const code=prompt('Код закрытой заявки');if(code===null)return;
   if(code!==pending.pass)return alert('Неверный код');
   fill(pending);pending.next=Date.now()+3000;draw()
  }
 });
 function clear(){pending=null;rooms=[]}
 function launch(){
  if(!pending||enemy)return;
  if(chaos()&&count(pending)%2){pending.extra=recruit(pending);pending.rows[0].push(pending.extra)}
  match=pending;clear();used=false;
  if(selected==='duel'){
   enemy=makePvPEnemy();enemy.name=match.rows.flat().find(n=>n!==player.name);enemy.level=match.level;enemy.isHigherLevel=enemy.level>player.level;startPvPFight()
  }else $('newEnemyBtn').onclick()
 }
 setInterval(()=>{
  if(!player||enemy||currentTab!=='fight'||currentLocation!=='arena')return;
  const now=Date.now();
  if(pending){
   if($('popup').open)return;
   if(now>=pending.until){
    if(chaos()||count(pending)===pending.limit)return launch();
    clear();renderBattleScreen();return alert('Время сбора истекло.')
   }
   if(now>=pending.next){
    if(count(pending)===pending.limit)return launch();
    if(!pending.pass){fill(pending);pending.next=now+3000;draw()}
   }
  }else if(rooms.some(r=>r.until<=now))refresh();
  board.querySelectorAll('[data-clock]').forEach(t=>t.textContent=stamp(rooms[t.dataset.clock]))
 },500);
 function prepare(){
  active=currentLocation==='arena'?selected:'';
  initialHp=player.hp;
  if(active==='practice')player.hp=player.maxHp;
  if(active==='fists')recalcMaxHp()
 }
 function teams(){
  if(!match)return;
  if(match.note)addLog(esc(match.note),'sys');
  if(match.limit===2&&active!=='chaos'){
   enemy.name=match.rows.flat().find(n=>n!==player.name);enemy.level=match.level;return
  }
  let sides=match.rows;
  if(active==='chaos'){
   const pool=sides[0].slice();
   if(match.extra)addLog('Для равного состава добавлен бот '+esc(match.extra),'sys');
   for(let i=pool.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]
   }
   sides=[pool.slice(0,pool.length/2),pool.slice(pool.length/2)]
  }
  const own=sides.findIndex(side=>side.includes(player.name));
  const bot=name=>Object.assign(makeEnemy(),{name,level:match.level,power:.9+Math.random()*.2});
  squad={own,ours:sides[own].filter(n=>n!==player.name).map(bot),theirs:sides[1-own].map(bot),round:-1};
  enemy=squad.theirs[0];
  addLog(label()+' · '+sides.map(side=>side.map(esc).join(', ')).join(' против '),'sys')
 }
 function drinks(){
  if(!match?.potion||used)return '';
  return POTIONS.filter(p=>player.potions?.[p.id]>0).map(p=>'<button onclick="arena13.drink(\''+p.id+'\')">'+esc(p.name)+' +'+p.heal+'</button>').join('')
 }
 function drink(id){
  if(!enemy||used||!match?.potion||player.hp>=player.maxHp||!player.potions?.[id])return;
  used=true;usePotion(id,true)
 }
 function gates(){
  if(enemy)return;
  clear();currentLocation='forest';switchTab('fight',true)
 }
 const alive=b=>b.hp>0;
 function roster(){
  if(!squad)return '';
  const row=list=>list.map(b=>'<span class="'+(alive(b)?'':'out')+'">'+esc(b.name)+' '+Math.max(0,b.hp)+'</span>').join(' ');
  const rows=[row([player,...squad.ours]),row(squad.theirs)];
  return '<div class="lineup"><div class="red">Красные · '+rows[squad.own]+'</div><div class="blue">Синие · '+rows[1-squad.own]+'</div></div>'
 }
 // The active pair uses the normal combat engine. Other fighters exchange simultaneous blows.
 function flank(auto=false){
  if(!squad||squad.round===battleRounds)return;
  squad.round=battleRounds;
  const a=squad.ours.filter(alive),b=squad.theirs.filter(f=>alive(f)&&(auto||f!==enemy));
  const hits=[];
  function plan(from,to,backup){
   from.forEach((bot,i)=>{
    const target=to[i]||(backup&&alive(backup)?backup:to[0]);
    if(target)hits.push([bot,target,Math.max(1,Math.round(bot.maxHp*bot.power*(.05+Math.random()*.065)))])
   })
  }
  plan(a,b,enemy);plan(b,a,player);
  for(const [bot,target,d] of hits){
   if(!alive(target))continue;
   const amount=Math.min(d,target.hp);
   if(target===player)hurt(player,amount,'Удар');else target.hp-=amount;
   addLog(esc(bot.name)+' → '+esc(target.name)+' −'+amount+(alive(target)?'':' · выбыл'),'sys')
  }
 }
 function advance(){
  if(!squad)return false;
  flank();
  if(!alive(player)){
   addLog('Ты выбыл. Союзники доигрывают бой.','sys');
   while(squad.ours.some(alive)&&squad.theirs.some(alive)){battleRounds++;flank(true)}
  }
  const next=squad.theirs.find(alive);
  if(!next||!alive(player)){
   const win=!next&&(alive(player)||squad.ours.some(alive));
   squad=null;
   if(win){player.hp=Math.max(1,player.hp);enemy.hp=0;victory()}else defeat();
   return true
  }
  if(next===enemy)return false;
  addLog(esc(enemy.name)+' выбыл. Следующий противник — '+esc(next.name),'sys');
  enemy=next;
  const previous=skillState;initSkillState();
  skillState.charges=previous.charges;skillState.targets=previous.targets;
  attackZones=[];blockZones=[];resetTurnDeadline();renderBattleScreen();save();
  return true
 }
 function end(){
  match=null;clear();
  if(active==='practice')player.hp=initialHp;
  const fists=active==='fists';active='';squad=null;
  if(fists)recalcMaxHp()
 }
 function training(win){
  if(active!=='practice')return false;
  battleRecording=false;
  const result={enemy:esc(enemy.name)+' · тренировка',xp:0,gold:0,rounds:battleRounds,result:win?'win':'loss',damage:combatState.damage};
  end();enemy=null;skillState=null;combatState={dodgeBoost:0};
  renderBattleScreen();save();renderHome();window.results(result);
  const box=$('pop');box.querySelector('button')?.remove();
  box.querySelector('p:last-of-type').textContent='Тренировка окончена. Здоровье и снаряжение сохранены.';
  return true
 }
 function participant(name){
  const r=rooms.find(q=>q.rows.flat().includes(name));
  return r?{name,level:r.level}:null
 }
 return {participant,clear,gates,drinks,drink,get waiting(){return !!pending},get seconds(){return match?.seconds},get mode(){return active},label,lobby,prepare,teams,roster,advance,flank,end,training,duel(){active='duel'},saved(){return active==='practice'?{...player,hp:initialHp}:player}}
})();
