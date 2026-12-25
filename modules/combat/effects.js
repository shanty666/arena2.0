(()=>{
'use strict';
const get=id=>document.getElementById(id);
const mode=get('fxMode'),root=document.documentElement;
const saved=localStorage.getItem('classic.fxMode');
if(['min','normal','max'].includes(saved))mode.value=saved;
function minimal(){return mode.value==='min'||root.classList.contains('still')}
function configure(){
 root.dataset.battleFx=mode.value;
 document.querySelectorAll('.impact,.hpTrail').forEach(el=>el.remove());
}
mode.onchange=()=>{localStorage.setItem('classic.fxMode',mode.value);configure()};
get('still').addEventListener('change',configure);
configure();

function tag(parent,name,text=''){
 const el=document.createElement('span');
 el.className=name;el.textContent=text;parent.append(el);
 return el;
}
function expire(el,ms){setTimeout(()=>el.remove(),ms)}
const symbols={'Блок':'⛉','Парирование':'⚔','Контрудар':'↶','Уворот':'↝','Крит':'✦','Лечение':'✚'};
const strokes={swords:'blade',knives:'knife',axes:'axe',clubs:'club'};
const targets=new WeakMap();
window.pulse=(fighter,kind,amount,meta={})=>{
 if(!fighter||!enemy||currentTab!=='fight')return;
 const side=get(fighter===player?'pSide':'eSide');
 const crit=kind==='Крит',heal=kind==='Лечение',dodge=kind==='Уворот';
 const blocked=meta.blocked||kind==='Блок';
 const label=meta.parried?'Парирование':blocked&&amount?'Част. блок':kind;
 const name=(crit&&label!==kind?'Крит · ':'')+label;
 const value=amount?(heal?' +':' −')+amount:'';
 // Staged group exchanges can finish after the visible target changes.
 const other=fighter!==player&&fighter!==enemy;
 if(other)return;
 const rows=side.querySelectorAll('.impact');
 if(rows.length>=4)rows[0].remove();
 const lane=rows.length?((+rows[rows.length-1].dataset.lane+1)%4):0;
 const wait=minimal()?0:(meta.dual&&meta.slot==='shield'?165:rows.length?100:0);
 const fx=tag(side,'impact'+(crit?' critical':'')+(heal?' healing':''));
 targets.set(fx,fighter);
 if(fighter!==player)queueMicrotask(()=>{if(fighter!==enemy)fx.remove()});
 fx.dataset.lane=lane;
 fx.style.setProperty('--lane',lane);
 fx.style.setProperty('--wait',wait+'ms');
 const text=tag(fx,'hitText',name+value);
 if(crit&&meta.parried&&blocked)text.textContent='Крит · Блок · Парирование'+value;
 if(!minimal()){
  const icon=meta.parried?'Парирование':blocked?'Блок':kind;
  const type=kind==='Контрудар'?'reverse':strokes[meta.type]||'fist';
  if(!heal&&!dodge&&(!blocked||amount))tag(fx,'stroke '+type);
  if(symbols[icon])tag(fx,'hitMark',symbols[icon]);
  if(crit||heal)tag(fx,'flare');
  if(dodge){
   const art=side.querySelector('[data-art]')||side;
   const ghost=tag(fx,'ghost');
   const style=getComputedStyle(art,'::before');
   ghost.style.backgroundPosition=style.backgroundPosition;
   ghost.style.backgroundImage=style.backgroundImage;
   ghost.style.backgroundSize=style.backgroundSize;
  }
  if(mode.value==='max'||blocked||meta.parried){
   const count=mode.value==='max'?12:4;
   for(let i=0;i<count;i++){
    const spark=tag(fx,'spark');
    spark.style.setProperty('--angle',i*360/count+'deg');
    spark.style.setProperty('--reach',(25+i%3*12)+'px');
   }
  }
 }
 expire(fx,wait+1050);
};
const previous=new Map();
function health(){
 for(const [key,fighter] of [['p',player],['e',enemy]]){
  const bar=get(key+'HpBar'),box=bar.parentElement;
  const old=previous.get(key);
  const pct=fighter?Math.max(0,100*fighter.hp/fighter.maxHp):0;
  box.classList.toggle('dangerHp',!!enemy&&pct>0&&pct<20);
  if(!enemy||old?.fighter!==fighter){
   get(key+'Side').querySelectorAll('.impact').forEach(el=>{if(!enemy||targets.get(el)!==fighter)el.remove()});
   box.querySelectorAll('.hpTrail').forEach(el=>el.remove());
  }else if(!minimal()&&old.pct>pct){
   const trail=tag(box,'hpTrail');
   trail.style.left=pct+'%';trail.style.width=(old.pct-pct)+'%';
   expire(trail,600);
  }
  previous.set(key,{fighter:enemy?fighter:null,pct});
 }
}
function wreath(){
 const leaves=Array.from({length:9},(_,i)=>'<ellipse cx="0" cy="-27" rx="3" ry="8" transform="rotate('+(i*14-64)+') rotate(35 0 -27)"/>').join('');
 return '<svg aria-hidden="true" viewBox="-44 -37 88 74"><g transform="rotate(-75)">'+leaves+'</g><g transform="scale(-1 1) rotate(-75)">'+leaves+'</g><path d="M0 -16L5 -5L18 -4L8 4L11 17L0 10L-11 17L-8 4L-18 -4L-5 -5Z"/></svg>';
}
function result(outcome){
 const pop=get('pop');
 const seal=tag(pop,'battleSeal '+outcome);
 pop.prepend(seal);
 if(outcome==='win')seal.innerHTML=wreath();
 else if(outcome==='loss'||outcome==='lose')seal.innerHTML=portrait(getPlayerAvatar());
 else seal.remove();
 const level=get('levelMoment'),table=pop.querySelector('table');
 if(level&&table)table.before(level);
}
function level(n){
 get('levelMoment')?.remove();
 const badge=tag(document.body,'levelMoment','✦ Новый уровень · '+n+' ✦');
 badge.id='levelMoment';badge.setAttribute('role','status');
 expire(badge,4000);
}
window.battleFx={health,result,level};
})();
