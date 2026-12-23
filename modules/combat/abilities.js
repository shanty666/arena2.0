"use strict";
function prepareMove(f,action){
  const state=moveState(f);
  const round=f===player?battleRounds:++state.round;
  if(state.until<round)state.fx=-1;
  const available=availableMoves(f), deck=moveDeck(f,available);
  if(action&&state.next<=round&&deck.length&&arena13.mode!=='fists'){
    const id=action.skill;
    if(deck.includes(id)&&!waitForMove(f,id,round)){
      state.ready[id]=id===17?Infinity:round+((f.level??player.level)===2&&available.length===1?3:6);
      state.next=round+3;
      state.fx=id;
      state.until=round+Number([2,6,10,12,15].includes(id));
      if(f===player) dailyCombatProgress('skills');
      addLog(fighterName(f)+' · '+TECHNIQUES[id].name,'sys');
    }
  }
  const id=state.fx;
  state.mult=({1:1.15,3:1.5,5:1+.7*(1-f.hp/f.maxHp),7:1.35,11:.7,13:.85,15:1.2})[id]||1;
  if(action){
    const limit=id===2?3:weaponHands(f).length===2||weaponAt(f)?.twoHand?1:2;
    action.blocks=action.blocks.slice(0,limit);
    if(limit===3&&action.blocks.length===2){
      const pool=ZONES.filter(z=>!action.blocks.includes(z));
      action.blocks.push(pool[Math.floor(Math.random()*pool.length)]);
    }
  }
}
function resolveMoves(a,b,left=player,right=enemy){
  if(combatState.xp && player.lastDailyReset && player.lastDailyReset!==todayKey())checkDailyReset();
  if(!skillState && left===player)initSkillState();
  const hpLeft=left.hp,hpRight=right.hp;
  prepareMove(left,a);
  prepareMove(right,b);
  if(left===player){
    skillState.selectedSkill=null;
    if(a && a.hits.length)combatState.questActed=true;
  }
  if(a)a.hits=performMove(left,right,a.hits,b?.blocks||[]);
  if(b)b.hits=right.hp>0&&left.hp>0?performMove(right,left,b.hits,a?.blocks||[]):[];
  const remember=()=>rememberExchange(left,right,a,b,hpLeft,hpRight);
  if(exchanges.resolving)return remember;
  remember();
}
function performMove(f,target,hits,blocks){
  const state=moveState(f),id=state.fx;
  if(id===17){
    const gain=Math.min(f.maxHp-f.hp,Math.round(f.maxHp*.09));
    f.hp+=gain;
    if(!exchanges.background)window.pulse?.(f,'Лечение',gain);
    addLog(fighterName(f)+' +'+gain+' HP','heal');
    return [];
  }
  state.weak=state.debuff>=(f===player?battleRounds:state.round)?.75:1;
  state.debuff=0;
  const hands=weaponHands(f);
  const sequence=id===1?[hands[0]]:id===11?[hands[0],hands[0]]:id===13?[hands[0],hands[1],hands[0]]:hands;
  const used=[];
  for(let i=0;i<sequence.length&&f.hp>0&&target.hp>0;i++){
    used.push(hits[i]||randomZone());
    strike(f,target,used[i],blocks,null,sequence[i],hands.length===2);
  }
  return used;
}
