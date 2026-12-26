const exchanges=(()=>{
 const $=id=>document.getElementById(id),fight=$('fight'),grid=fight.querySelector('.battle-grid');
 const alive=f=>f.hp>0,now=()=>Date.now();
 let game=null,staged=null,filter='all',context='',audio;
 const channel=()=>game?.channel;
 const button=(act,txt)=>'<button data-ex="'+act+'">'+txt+'</button>';
 const teams=$('teams15'),sheet=$('sheet15');
 const pair=f=>game.pairs.find(p=>p.a===player&&p.b===f);
 const incoming=p=>p.from===p.b;
 const remain=p=>Math.max(0,Math.ceil((p.until-now())/1000));
 const clock=p=>two(Math.floor(remain(p)/60))+':'+two(remain(p)%60);
 const order=()=>game.pairs.filter(p=>p.a===player&&incoming(p)&&alive(p.b)).sort((a,b)=>a.until-b.until);
 const fresh=()=>({hits:[],blocks:[],skill:null});
 const status=p=>!p.from?'free':incoming(p)?remain(p)<=10?'urgent':'reply':'waiting';
 const actions={free:'Атаковать',urgent:'Ответить',reply:'Ответить',waiting:'Ждём'};
 const targetLimit=f=>game.pairs.filter(p=>p.from&&p.from!==f&&(p.a===f||p.b===f)).length>=2;
 function start(s){
  const ours=[player,...s.ours],foes=s.theirs;
  game={ours,foes,own:s.own,pairs:[],channel:'team-'+now(),next:now()+1200};
  for(const a of ours)for(const b of foes){
   if(a===player)initSkillState(skillState.p);
   game.pairs.push({a,b,from:null,ready:0,last:0,draft:fresh(),state:a===player?skillState:null})
  }
  skillState=pair(enemy).state;
  fight.classList.add('multi');filter='all';
  const log=$('log');
  syncDock();$('logFilters').hidden=false;
  switchChatTab(channel());
  if(s.ours.length)chatAdd(channel(),s.ours[0].name,'Я в строю. Следи за таймерами!');
  render();tick()
 }
 function stop(){
  if(!game)return;
  const key=channel();game=null;staged=null;context='';
  fight.classList.remove('multi','showTeams','showLog','showMoves');
  $('logFilters').hidden=true;$('log').removeAttribute('data-filter');
  $('fightBtn').textContent='Сделать ход';$('fightBtn').removeAttribute('data-state');
  teams.innerHTML=$('warning15').textContent='';
  chatSave(chatLoad().filter(m=>m.channel!==key));
  if(!docked()&&CHAT_OPEN)closeChatForce();
  syncDock();switchChatTab('general')
 }
 function name(f){
  return '<b data-nick="'+esc(f.name)+'">'+esc(f.name)+'</b>'
 }
 function line(f,foe){
  const p=foe?pair(f):null,idx=game.foes.indexOf(f);
  const avatar=f===player?getPlayerAvatar():getBotAvatar(f.name,ENEMY_GENDERS[f.name]);
  return '<div class="member '+(!alive(f)?'fallen':foe&&f===enemy?'marked':'')+'">'+portrait(avatar)+
   '<div class="identity15">'+name(f)+' ['+(f.level??player.level)+']'+(f===player?' · Вы':'')+
   '<div class="bar15"><i style="width:'+Math.max(0,100*f.hp/f.maxHp)+'%"></i></div></div><small>'+Math.max(0,f.hp)+'/'+f.maxHp+'</small>'+
   (!alive(f)?'<em>Выбыл</em>':foe&&alive(player)?'<span class="stateTime"></span><button data-pair="'+idx+'"></button>':'')+'</div>'
 }
 function render(){
  if(!game)return;
  const {ours,foes,own}=game;
  fight.dataset.ours=own?'blue':'red';
  const red=(own?foes:ours).filter(alive).length,blue=(own?ours:foes).filter(alive).length;
  const section=(list,opposite)=>{
   const navy=opposite?!own:own;
   return '<section class="'+(navy?'blue15':'red15')+'"><h4><span>'+(navy?'⚜ Синие · '+blue:'♞ Красные · '+red)+' в строю</span></h4>'+list.map(f=>line(f,opposite)).join('')+'</section>'
  };
  teams.innerHTML='<div class="choose16">❧ Выбрать цель ☙ <button data-ex="back" aria-label="Закрыть">×</button></div>'+section(ours,false)+section(foes,true);
  $('matchTitle').textContent=(arena13.mode==='chaos'?'Хаотичный':'Групповой')+' бой · '+ours.length+' × '+foes.length+(arena13.mode==='group'?(isUnarmedBattle()?' · Кулаки':' · Оружие'):'');
  $('score15').innerHTML='<b>♞ Красные '+red+'</b><i>⚔</i><strong>Синие '+blue+' ⚜</strong>';
  ArenaUI.heroes();
  paint()
 }
 function paint(){
  if(!game)return;
  for(const el of teams.querySelectorAll('[data-pair]')){
   const p=pair(game.foes[+el.dataset.pair]),s=status(p),busy=!p.from&&targetLimit(p.b);
   el.dataset.state=s;el.disabled=busy||s==='waiting';
   const time=el.previousElementSibling;
   time.dataset.phase=s;
   time.textContent=busy?'Занят':p.from?'⧖ '+clock(p):'● Свободен';
   const text=busy?'Занят':actions[s];
   if(el.textContent!==text)el.textContent=text
  }
  const p=pair(enemy);if(!p)return;
  const s=status(p),first=order()[0],next=order().find(x=>x!==p);
  const title=$('focus15'),btn=$('fightBtn');
  if(title){
   title.dataset.state=s;
   const msg=alive(player)?esc(enemy.name)+' · '+actions[s]+' ▾'+(p.from?'<strong>'+clock(p)+'</strong>':''):'Вы выбыли · Наблюдение';
   if(title.innerHTML!==msg)title.innerHTML=msg;
   $('next15').textContent=!alive(player)?'Бой продолжается':next?'Следующая цель · '+next.b.name+' '+clock(next):incoming(p)?'Других вызовов нет':p.from?'Удар отправлен':'Выберите удар и блоки';
   btn.textContent=incoming(p)?'Отправить ответ':actions[s];btn.dataset.state=s;
   btn.disabled=!alive(player)||s==='waiting'||(!p.from&&targetLimit(enemy))||attackZones.length!==maxAttackZones()||blockZones.length!==maxBlockZones()
  }
  const warn=$('warning15');
  warn.textContent=first&&(first!==p||(!docked()&&CHAT_OPEN)||fight.classList.contains('showLog'))&&remain(first)<=10&&alive(player)?'Ответить · '+first.b.name+' '+clock(first):'';
 }
 function load(p){
  enemy=p.b;skillState=p.state;
  attackZones=p.draft.hits;blockZones=p.draft.blocks;skillState.selectedSkill=p.draft.skill
 }
 function select(f,manual=false){
  if(!game||!alive(f)||!alive(player))return;
  load(pair(f));
  if(manual)closePanels();
  renderBattleScreen();if(manual)save()
 }
 function begin(p,from,choice,t){
  p.from=from;p.move=choice;p.until=t+arena13.seconds*1000;p.warned=false;p.focused=false;
  p.answer=t+2500+Math.random()*3700;
  if(p.a===player){
   context='mine';
   addLog(from===player?'Вы атаковали '+name(p.b)+'.':name(p.b)+' ждёт ответа.');
   context=''
  }
 }
 function submit(){
  if(!game||!alive(player))return;
  const p=pair(enemy),t=now();
  if(p.from&&t>=p.until){tick();return}
  paint();if($('fightBtn').disabled)return;
  const choice=p.draft;p.draft=fresh();
  if(incoming(p))resolve(p,choice,t);else begin(p,player,choice,t);
  if(!game)return;
  const next=order()[0]||game.pairs.find(x=>x.a===player&&alive(x.b)&&!x.from&&!targetLimit(x.b));
  select(next?.b||enemy);render();save()
 }
 // Delay health changes until both sides have performed their committed actions.
 function exchange(p,a,b){
  const prev=enemy, mine=p.a===player;
  context=mine?'mine':'team';
  if(mine){
   enemy=p.b;skillState=p.state;battleRounds++;
   addLog('Размен '+battleRounds+' · '+name(p.b),'sys');
   if(!a){p.draft=fresh();addLog('Время вышло. Вы пропустили ответ без блока.','dmg')}
  }
  staged=[];
  const remember=resolveMoves(a,b,p.a,p.b);
  const damage=staged;staged=null;
  for(const hit of damage)hurt(...hit);
  remember();
  context='';
  if(mine)load(pair(prev))
 }
 function resolve(p,response,t){
  const first=p.from===p.a;
  const a=first?p.move:response,b=first?response:p.move;
  p.from=null;p.last=t;p.ready=t+3500;
  exchange(p,a,b);
  for(const f of [p.a,p.b])if(!alive(f)){
   addLog(name(f)+' выбыл из боя.','sys');
   for(const q of game.pairs)if(q.a===f||q.b===f)q.from=null
  }
  const ours=game.ours.some(alive),theirs=game.foes.some(alive);
  if(!ours||!theirs){
   const draw=!ours&&!theirs;
   stop();
   if(draw){
    battleRecording=false;pushHistory('draw');player.hp=Math.max(1,Math.floor(player.maxHp*.3));
    finishDailyBattle('draw');
    const gain=awardBattleXp(.5);if(gain)addLog("+"+gain+" xp за личный вклад.","heal");
    arena13.end();showTotals(gain);enemy=null;skillState=null;combatState={dodgeBoost:0};player.lastHpRegen=now();player.hpRegenRemainder=0;renderBattleScreen();save();renderHome()
   }else if(ours){player.hp=Math.max(1,player.hp);victory()}else defeat();
   return
  }
  if(!alive(enemy))load(pair(game.foes.find(alive)));
  // The entire exchange is committed by submit or tick, including background fights.
 }
 function tick(){
  if(!game||!saveSessionActive())return;
  const t=now();let changed=false;
  for(const p of game.pairs){
   if(!p.from)continue;
   const recipient=p.from===p.a?p.b:p.a;
   if(recipient!==player&&t>=p.answer){resolve(p,botAction(recipient,p.from),t);changed=true}
   else if(t>=p.until){resolve(p,null,t);changed=true}
   if(!game)return
  }
  if(t>=game.next){
   game.next=t+1800;
   for(const bot of [...game.foes,...game.ours].filter(alive)){
    if(game.pairs.some(p=>p.from===bot)||bot.ready>t)continue;
    const options=game.pairs.filter(p=>!p.from&&p.ready<=t&&alive(p.a)&&alive(p.b)&&(p.a===bot||p.b===bot)&&!targetLimit(p.a===bot?p.b:p.a));
    if(!options.length)continue;
    const other=p=>p.a===bot?p.b:p.a;
    const target=botTarget(bot,options.map(other),game.pairs);
    const p=options.find(q=>other(q)===target);
    begin(p,bot,botAction(bot,target),t);bot.ready=t+6500;changed=true
   }
  }
  const urgent=order()[0];
  if(urgent&&remain(urgent)<=10&&!urgent.focused){
   urgent.focused=true;load(urgent);changed=true
  }
  for(const p of order())if(remain(p)<=5&&!p.warned){
   p.warned=true;
   if($('beep15').checked){
    navigator.vibrate?.(100);
    if(audio?.state==='running'){
     const tone=audio.createOscillator(),gain=audio.createGain();gain.gain.value=.08;
     tone.connect(gain).connect(audio.destination);tone.start();tone.stop(audio.currentTime+.18)
    }
   }
  }
  if(changed){renderBattleScreen();save()}else paint()
 }
 function snapshot(ref){
  return {own:game.own,channel:game.channel,next:game.next,ours:game.ours.map(ref),foes:game.foes.map(ref),
   pairs:game.pairs.map(p=>({...p,a:ref(p.a),b:ref(p.b),from:ref(p.from),state:p.state?{selectedSkill:p.state.selectedSkill}:null}))};
 }
 function restore(s,get,shared){
  game={own:s.own,channel:s.channel,next:s.next,ours:s.ours.map(get),foes:s.foes.map(get),
   pairs:s.pairs.map(p=>({...p,a:get(p.a),b:get(p.b),from:get(p.from),state:p.state?{p:shared,selectedSkill:p.state.selectedSkill}:null}))};
  staged=null;context='';filter='all';
  load(pair(enemy));fight.classList.add('multi');$('logFilters').hidden=false;
  switchChatTab(channel());
 }
 function closePanels(){
  fight.classList.remove('showLog','showTeams');if(!docked()&&CHAT_OPEN)closeChatForce()
 }
 function toggle(action){
  const was=fight.classList.contains(action);
  closePanels();
  if(action==='chat'){switchChatTab(channel());openChat()}
  else if(action!=='back'&&!was)fight.classList.add(action)
 }
 function center(){
  pair(enemy).draft.hits=attackZones;pair(enemy).draft.blocks=blockZones;
  const p=pair(enemy);p.draft.skill=skillState.selectedSkill;
  const c=$('centerCol');
  c.querySelector('.duelName').outerHTML='<button id="focus15" data-ex="showTeams"></button><small id="next15"></small>';
  c.querySelector('.roundLine').outerHTML='<div class="cost16">Пропуск — удар без блока</div>';
  if(!incoming(p))c.querySelector('.cost16').remove();
  const panel=$('skillPanel');
  const more=document.createElement('details');
  more.className='skills16';more.open=fight.classList.contains('showMoves');
  more.innerHTML='<summary>Боевые приёмы</summary>';
  more.ontoggle=()=>{if(more.isConnected)fight.classList.toggle('showMoves',more.open)};
  panel.before(more);more.append(panel);
  c.classList.toggle('locked15',p.from===player||!alive(player));
  c.querySelectorAll('.aim,.guard,.move').forEach(el=>{if(p.from===player||!alive(player))el.disabled=true});
  if(!alive(player))c.querySelectorAll('button').forEach(el=>el.disabled=true);
  render()
 }
 document.addEventListener('click',e=>{
  if(!game)return;
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.pair!=null)select(game.foes[+b.dataset.pair],true);
  if(b.dataset.ex)toggle(b.dataset.ex);
  if(b.id==='warning15'){closePanels();const p=order()[0];if(p)select(p.b,true)}
  if(b.dataset.logs){
   filter=b.dataset.logs;$('log').dataset.filter=filter;
   $('logFilters').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))
  }
 });
 $('beep15').checked=localStorage.getItem('beep15')==='1';
 $('beep15').onchange=()=>localStorage.setItem('beep15',$('beep15').checked?'1':'0');
 document.addEventListener('pointerdown',()=>{
  if($('beep15').checked&&window.AudioContext){audio??=new AudioContext();if(audio.state==='suspended')audio.resume()}
 });
 let x;
 grid.addEventListener('touchstart',e=>x=e.touches[0].clientX,{passive:true});
 grid.addEventListener('touchend',e=>{
  if(!game||Math.abs(e.changedTouches[0].clientX-x)<70)return;
  const choices=game.foes.filter(alive),i=choices.indexOf(enemy);
  select(choices[(i+(e.changedTouches[0].clientX<x?1:-1)+choices.length)%choices.length],true)
 });
 matchMedia('(min-width:1100px)').addEventListener('change',()=>{if(game||fight.classList.contains('solo'))syncDock()});
 setInterval(tick,250);
 return {start,submit,center,paint,channel,snapshot,restore,fighters(){return [...game.ours,...game.foes]},get active(){return !!game},get resolving(){return !!staged},get background(){return context==='team'},
  defer(f,n,k,visual){if(!staged)return false;staged.push([f,n,k,visual]);return true},
  log(el){if(game)el.dataset.scope=context||'all'},
  participant(n){return game&&[...game.ours,...game.foes].find(f=>f.name===n)}
 }
})();
