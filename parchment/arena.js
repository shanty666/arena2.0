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
 let selected='practice',size=2,active='',squad=null,initialHp;
 const label=()=>modes[active]?.[0]||'Дуэль';
 function lobby(c){
  const [,desc,action]=modes[selected],locked=selected==='duel'&&player.level<DUEL_MIN_LEVEL;
  c.innerHTML='<div class="arenaList"><h3>Арена · Виды боёв</h3>'+Object.entries(modes).map(([k,m])=>'<button data-mode="'+k+'" aria-pressed="'+(k===selected)+'">'+m[0]+'</button>').join('')+
   '<p>'+desc+(locked?' Доступно с '+DUEL_MIN_LEVEL+' уровня.':'')+'</p>'+
   (selected==='group'?'<label>Состав <select id="teamSize"><option value="2">2 на 2</option><option value="3">3 на 3</option></select></label>':'')+'</div>';
  if($('teamSize')){$('teamSize').value=size;$('teamSize').onchange=e=>size=+e.target.value}
  c.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{selected=b.dataset.mode;renderBattleScreen()});
  $('newEnemyBtn').classList.toggle('hidden',selected==='duel');
  $('duelBtn').classList.toggle('hidden',selected!=='duel');
  const start=$(selected==='duel'?'duelBtn':'newEnemyBtn');
  start.disabled=locked;start.textContent=action
 }
 function prepare(){
  active=currentLocation==='arena'?selected:'';
  initialHp=player.hp;
  if(active==='practice')player.hp=player.maxHp;
  if(active==='fists')recalcMaxHp()
 }
 function teams(){
  if(!['chaos','group'].includes(active))return;
  const n=active==='group'?size:3;
  const names=['Яромир','Веста','Сокол','Мирон','Рута','Лис'].filter(x=>x!==player.name);
  const pool=names.slice(0,n*2-1).map((name,i)=>{
   const bot=makeEnemy();
   bot.name=name;
   bot.power=[1,.9,1.1,.95,1.05][i];
   return bot
  });
  if(active==='chaos')for(let i=pool.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]
  }
  squad={ours:pool.slice(0,n-1),theirs:pool.slice(n-1),round:-1};
  enemy=squad.theirs[0];
  addLog(label()+' · '+n+' × '+n+' · '+[player,...squad.ours].map(b=>esc(b.name)).join(', ')+' против '+squad.theirs.map(b=>esc(b.name)).join(', '),'sys')
 }
 const alive=b=>b.hp>0;
 function roster(){
  if(!squad)return '';
  const row=list=>list.map(b=>'<span class="'+(alive(b)?'':'out')+'">'+esc(b.name)+' '+Math.max(0,b.hp)+'</span>').join(' ');
  return '<div class="lineup"><div>'+row([player,...squad.ours])+'</div><div>'+row(squad.theirs)+'</div></div>'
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
 return {get mode(){return active},label,lobby,prepare,teams,roster,advance,flank,end,training,duel(){active='duel'},saved(){return active==='practice'?{...player,hp:initialHp}:player}}
})();
