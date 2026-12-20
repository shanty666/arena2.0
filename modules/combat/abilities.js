"use strict";
function prepareMove(f,action){
  const state=moveState(f), human=f===player;
  if(state.until<battleRounds)state.fx=-1;
  const available=availableMoves(f), deck=moveDeck(f,available);
  if(action&&state.next<=battleRounds&&deck.length&&arena13.mode!=='fists'){
    let id=action.skill;
    if(!human){
      for(let j=0;j<deck.length;j++){
        const option=deck[state.cursor++%deck.length];
        if(!waitForMove(f,option,battleRounds)){id=option;break}
      }
    }
    if(deck.includes(id)&&!waitForMove(f,id,battleRounds)){
      state.ready[id]=id===17?Infinity:battleRounds+((f.level??player.level)===2&&available.length===1?3:6);
      state.next=battleRounds+3;
      state.fx=id;
      state.until=battleRounds+Number([2,6,10,12,15].includes(id));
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
function resolveMoves(a,b){
  if(!skillState)initSkillState();
  prepareMove(player,a);
  prepareMove(enemy,b);
  skillState.selectedSkill=null;
  if(a)performMove(player,enemy,a.hits,b?.blocks||[]);
  if(b&&enemy.hp>0&&player.hp>0)performMove(enemy,player,b.hits,a?.blocks||[]);
}
function performMove(f,target,hits,blocks){
  const state=moveState(f),id=state.fx;
  if(id===17){
    const gain=Math.min(f.maxHp-f.hp,Math.round(f.maxHp*.09));
    f.hp+=gain;
    window.pulse?.(f,'Лечение',gain);
    addLog(fighterName(f)+' +'+gain+' HP','heal');
    return;
  }
  state.weak=state.debuff>=battleRounds?.75:1;
  state.debuff=0;
  const hands=weaponHands(f);
  const sequence=id===1?[hands[0]]:id===11?[hands[0],hands[0]]:id===13?[hands[0],hands[1],hands[0]]:hands;
  for(let i=0;i<sequence.length&&f.hp>0&&target.hp>0;i++){
    strike(f,target,hits[i]||randomZone(),blocks,null,sequence[i],hands.length===2);
  }
}
