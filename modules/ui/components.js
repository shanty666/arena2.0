"use strict";
const ArenaUI=(()=>{
 const id=x=>document.getElementById(x),fight=id('fight');
 let layoutState='';
 const title=()=>currentLocation==='arena'?({practice:'Тренировка',duel:'Дуэль',fists:'Кулачный бой'}[arena13.mode]||'Поединок'):LOCATIONS.find(l=>l.id===currentLocation)?.name;
 const portraits=['Дикий волк','Кабан-секач','Лесной медведь','Рысь','Одичавший пёс','Пещерный паук','Летучая мышь-вампир','Пещерный тролль','Слепой краб','Скелет-воин','Зомби','Призрак','Костяной маг'];
 function heroes(){
  for(const [side,f] of [['p',player],['e',enemy]]){
   const doll=id(side+'Doll'),face=id(side+'Face');
   face.hidden=!f||!enemy||currentLocation!=='arena';
   doll.style.removeProperty("--hero-art");
   if(!f){delete doll.dataset.art;continue}
   const av=f===player?getPlayerAvatar():getBotAvatar(f.name,ENEMY_GENDERS[f.name]||(['Лира','Лада'].includes(f.name)?'Ж':'М'));
   if(!face.hidden)face.innerHTML=portrait(av)+'<small>'+(f===player?'Вы':'Цель')+'</small>';
   if(f!==player&&currentLocation!=='arena'){
    const index=portraits.indexOf(f.name);
    const art=index>=0?index:/паук/i.test(f.name)?5:/медвед/i.test(f.name)?2:/рысь/i.test(f.name)?3:/призрак/i.test(f.name)?11:/лич|костян/i.test(f.name)?12:({castle:13,office:14,forest:0,caves:7,graveyard:9}[currentLocation]??15);
    doll.dataset.art='beast';
    doll.style.setProperty('--portrait',art%4*100/3+'% '+Math.floor(art/4)*100/3+'%')
   }else if(isHeroAvatar(av)){
    doll.dataset.art='hero';doll.style.setProperty('--hero-art',heroArt(av,gearOf(f)));
   }else doll.dataset.art=av>=4&&av<8?2:f===player?0:1;
   id(side+'Header').textContent=f.name+' ['+(f.level??player.level)+']'+(f.isBoss?' · Босс':f.isElite?' · Элита':'')
  }
 }
 function sync(){
  const solo=!!enemy&&!exchanges.active,changed=solo!==fight.classList.contains('solo');
  fight.classList.toggle('solo',solo);
  fight.classList.toggle('foyer',!enemy);
  const lobby=!enemy&&currentLocation==='arena'&&!arena13.panorama();
  fight.classList.toggle('lobby18',lobby);
  fight.classList.toggle('wide17',!enemy&&currentLocation==='arena'&&arena13.panorama());
  if(!lobby)id('arenaModes').replaceChildren();
  if(!exchanges.active)heroes();
  if(solo){id('matchTitle').textContent=title();id('score15').textContent=title()+' · 1 × 1'}
  if(changed){
   fight.classList.remove('showLog');delete fight.dataset.ours;
   syncDock();
  }
  const state=(enemy?'battle':'foyer')+':'+currentLocation+':'+lobby;
  if(state!==layoutState){layoutState=state;window.placeRail?.();}
 }
 const view=id('arenaLobbyView');
 view.value=localStorage.getItem('arenaView')==='panorama'?'panorama':'lobby';
 view.onchange=()=>{
  localStorage.setItem('arenaView',view.value);
  if(player&&!enemy&&currentTab==='fight'&&currentLocation==='arena')renderBattleScreen();
 };
 matchMedia('(min-width:1100px)').addEventListener('change',()=>{
  if(player&&!enemy&&currentTab==='fight'&&currentLocation==='arena')renderBattleScreen();
 });
 function lobby(){
  if(!player||enemy||currentLocation!=='arena')return;
  id('lobbyHeroName').textContent=player.name+' ['+player.level+']';
  id('lobbyHpText').textContent=player.hp+'/'+player.maxHp;
  id('lobbyHpFill').style.width=Math.max(0,100*player.hp/player.maxHp)+'%';
  const avatar=getPlayerAvatar();
  const figure=id('lobbyFigure');
  figure.dataset.art=isHeroAvatar(avatar)?'hero':avatar>=4&&avatar<8?'2':'0';
  if(isHeroAvatar(avatar))figure.style.setProperty('--hero-art',heroArt(avatar,player.equipment));
  else figure.style.removeProperty('--hero-art');
 }
 window.updateLobbyHero=lobby;
 id('sheet15').addEventListener('click',e=>{
  if(!fight.classList.contains('solo'))return;
  const act=e.target.closest('button')?.dataset.ex;
  if(!act)return;
  fight.classList.toggle('showLog',act==='showLog'&&!fight.classList.contains('showLog'));
  if(act==='chat')openChat();
  else if(!docked()&&CHAT_OPEN)closeChatForce();
  if(act==='showLog')id('log').scrollTop=id('log').scrollHeight
 });
 return {sync,heroes,lobby}
})();
