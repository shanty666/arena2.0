"use strict";
// Only finished transitions are checkpointed. Reference maps use roster indices;
// the player and each bot are reconstructed exactly once. No new economy or rewards.
function savedMoveState(state){
  return {...state,ready:state.ready.map(v=>v===Infinity?-1:v)};
}
function restoredMoveState(state){
  return {...state,ready:state.ready.map(v=>v===-1?Infinity:v)};
}
function captureBattle(){
  if(!battleRecording||!enemy||!skillState)return null;
  const fighters=exchanges.active?exchanges.fighters():[player,enemy];
  const ref=f=>f==null?null:fighters.indexOf(f);
  const minds=fighters.slice(1).map(f=>{
    const mind=botBrains.get(f);
    if(!mind)return null;
    return {level:BOT_LEVELS.indexOf(mind.level),trait:mind.trait,state:savedMoveState(mind.state),
      lastAttacker:ref(mind.lastAttacker),history:fighters.map(r=>mind.history.get(r)||null)};
  });
  const log=document.getElementById("log"),events=battleEvents.slice(-80);
  return {version:1,location:currentLocation,arena:arena13.snapshot(),hp:player.hp,maxHp:player.maxHp,
    bots:fighters.slice(1),target:ref(enemy),duel:isDuel,rounds:battleRounds,deadline:turnDeadline,
    attack:attackZones,block:blockZones,skill:{p:savedMoveState(skillState.p),selectedSkill:skillState.selectedSkill},
    state:{...combatState,xp:[...(combatState.xp||[])].map(([f,v])=>[ref(f),v])},minds,
    events,log:[...log.children].slice(-80).map((el,i)=>({html:events[i]??el.innerHTML,cls:el.className,scope:el.dataset.scope})),
    team:exchanges.active?exchanges.snapshot(ref):null};
}
function restoreBattle(s){
  if(s.version!==1||!Array.isArray(s.bots)||!s.bots.length||!s.arena||!s.skill?.p||
     !LOCATIONS.some(l=>l.id===s.location)||!Number.isFinite(s.hp)||!Number.isFinite(s.maxHp)||s.maxHp<=0||!Number.isFinite(s.deadline)||
     !Number.isInteger(s.target)||s.target<1||s.target>s.bots.length)
    throw Error("Неверный формат сохранённого боя");
  const fighters=[player,...s.bots],get=i=>{
    if(i===null)return null;
    if(!Number.isInteger(i)||!fighters[i])throw Error("Некорректный участник боя");
    return fighters[i];
  };
  currentLocation=s.location;arena13.restore(s.arena);
  // ensureFields migrates the hero normally; preserve actual in-battle HP (including a fallen member).
  player.hp=s.hp;player.maxHp=s.maxHp;
  enemy=get(s.target);isDuel=s.duel;battleRounds=s.rounds;turnDeadline=s.deadline;
  attackZones=s.attack;blockZones=s.block;
  skillState={p:restoredMoveState(s.skill.p),selectedSkill:s.skill.selectedSkill};
  combatState={...s.state,xp:new Map(s.state.xp.map(([i,v])=>[get(i),v]))};
  s.minds.forEach((m,i)=>{
    if(!m)return;
    const history=new WeakMap();
    m.history.forEach((h,j)=>{if(h)history.set(get(j),h)});
    botBrains.set(get(i+1),{level:BOT_LEVELS[m.level],trait:m.trait,state:restoredMoveState(m.state),history,lastAttacker:get(m.lastAttacker)});
  });
  battleEvents=s.events;battleRecording=true;
  const log=document.getElementById("log");log.replaceChildren();
  for(const entry of s.log){
    const div=document.createElement("div");div.innerHTML=entry.html;div.className=entry.cls;
    if(entry.scope)div.dataset.scope=entry.scope;
    log.appendChild(div);
  }
  log.scrollTop=log.scrollHeight;
  if(s.team)exchanges.restore(s.team,get,skillState.p);
  return true;
}
