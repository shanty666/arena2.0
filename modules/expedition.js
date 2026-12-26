"use strict";
// One rolling 24-hour entry, one active expedition, ordinary cave fights only.
const expedition=(()=>{
 const day=86400000, title="Заброшенная штольня";
 const encounters={side:"Слепой краб",guardian:"Пещерный тролль"};
 const run=()=>player?.mineExpedition;
 let opened=false;
 const active=()=>run()&&run().step!=="done";
 const ready=()=>player&&player.level>=3&&saveSessionActive()&&!enemy&&!arena13.waiting&&!gatheringActive()&&!(player.workShift&&player.workEndTime>Date.now());
 const here=()=>currentTab==="fight"&&currentLocation==="caves";
 const usable=()=>ready()&&here();
 const left=()=>Math.max(0,(run()?.startedAt??-day)+day-Date.now());
 const firstDone=()=>!!player?.mineExpeditionFirst;
 const copy="Путь можно прервать между боями. Обычная добыча за победы, без дополнительной награды за прохождение.";
 function open(){
  if(!player||player.level<3||currentTab!=="fight"||enemy||!saveSessionActive())return false;
  opened=true;switchLocation("caves");return true;
 }
 function leave(){if(!here()||enemy)return false;opened=false;renderLocationTabs();return true}
 function start(){
  if(!usable()||!opened||active()||left()>0)return false;
  player.mineExpedition={startedAt:Date.now(),step:"junction",attempt:0,pending:null};
  save();renderLocationTabs();return true;
 }
 function advance(choice){
  if(!usable()||!opened||!active()||run().pending)return false;
  const r=run();let next;
  if(r.step==="junction")next=choice==="safe"?"puzzle":choice==="side"?"side":null;
  else if(r.step==="puzzle"&&choice==="signals")next="guardian";
  if(!next)return false;
  if(r.step==="junction")r.route=choice;
  r.step=next;save();renderLocationTabs();return true;
 }
 function token(){return active()&&encounters[run().step]?run().startedAt+":"+run().step+":"+(run().attempt||0):null}
 function canFight(t,name){return typeof t==="string"&&usable()&&opened&&active()&&!run().pending&&token()===t&&encounters[run().step]===name}
 function fight(){
  if(!canFight(token(),encounters[run()?.step]))return false;
  return startLocationBattle(encounters[run().step],token());
 }
 function mark(t,e){
  if(typeof t!=="string"||!active()||run().pending||token()!==t||!e||e.location!=="caves"||e.name!==encounters[run().step]||e.isElite||e.isBoss)return false;
  run().pending=t;e.expeditionEncounter=t;return true;
 }
 function result(e,won){
  const r=run();
  if(typeof won!=="boolean"||!active()||!r.pending||e?.expeditionEncounter!==r.pending||r.pending!==token()||e.location!=="caves"||e.name!==encounters[r.step]||e.isElite||e.isBoss)return false;
  r.pending=null;r.attempt=(r.attempt||0)+1;
  if(won){
   r.step=r.step==="side"?"guardian":"done";
   if(r.step==="done"&&!firstDone()){player.mineExpeditionFirst=true;player.mineExpeditionFirstRoute=r.route;}
  }
  opened=true;
  return true; // persisted by the battle result's existing save, not an extra write
 }
 function button(label,action,disabled=false){return '<button type="button" class="locationStart" '+(disabled?'disabled':'onclick="expedition.'+action+'"')+'>'+label+'</button>'}
 function entry(){return button(active()?"Продолжить штольню":"Заброшенная штольня","open()",player.level<3)}
 function html(){
  if(!opened||!here()||enemy)return "";
  const r=run(),step=active()?r.step:null,blocked=!ready();
  let body;
  if(!step){
   body=(firstDone()?'<p>✓ Первое прохождение отмечено в городской хронике.</p>':'<p>Старый штрек скрывает забытый проход. Исследуйте путь и найдите выход.</p>')+
    (left()>0?'<p>Новый вход через '+Math.ceil(left()/3600000)+' ч. (Один вход за 24 часа.)</p>':button("Начать экспедицию","start()",blocked));
  }else if(r.pending){
   body="<p>Незавершённый бой. Возвращайтесь к нему.</p>";
  }else if(step==="junction"){
   body='<p><b>1. Развилка</b> · Мокрые следы ведут к подземному озеру. Путь вдоль стены тише.</p>'+button("Обойти озеро","advance(\'safe\')",blocked)+button("Исследовать озеро","advance(\'side\')",blocked);
  }else if(step==="puzzle"){
   body='<p><b>2. Обход</b> · Ломкая опора. На камне сохранились метки шахтёров.</p><p>Проследуйте вдоль стрелок к крепкой балке, не тревожа осыпь.</p>'+button("Следовать меткам","advance(\'signals\')",blocked);
  }else{
   body='<p><b>'+(step==="side"?"2. Подземное озеро":"3. Выход из штольни")+'</b> · '+encounters[step]+' преграждает путь. Это обычный противник пещер.</p>'+button("Вступить в бой","fight()",blocked);
  }
  return '<section class="locationGuide expeditionPanel" aria-label="'+title+'"><header>'+title+'</header><div class="locationArt" style="--scene-x:0%;--scene-y:33.333%"></div><div class="expeditionContent">'+body+
   (blocked?'<p>Завершите бой, работу или сбор ресурсов перед продолжением.</p>':'')+'<p><small>'+copy+'</small></p>'+button("Выйти к воротам","leave()")+'</div></section>';
 }
 return {open,leave,start,advance,fight,canFight,mark,result,entry,html,firstDone};
})();
