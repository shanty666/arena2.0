"use strict";
// Получаем только бойцов и историю. Заявленные действия текущего размена недоступны.
function botSkill(bot,rival,history,random) {
  if(arena13.mode==="fists") return null;
  const {state,trait}=botMind(bot), round=state.round+1;
  if(round<state.next) return null;
  const hp=bot.hp/bot.maxHp, finish=rival.hp/rival.maxHp<=.18;
  const ready=moveDeck(bot).filter(id=>!waitForMove(bot,id,round) &&
    (id!==17||hp<=.91) && (id!==5||hp<.9));
  if(!ready.length) return null;
  if(random||trait==="Непредсказуемый") return botPick(ready);
  const target=combatBonus(rival);
  const danger=hp<.35||history.at(-1)?.damage>bot.maxHp*.18;
  const scores=ready.map(id=>{
    const defensive=[0,2,6,12,14,17].includes(id);
    let value=Math.random();
    if(defensive) value+=Number(danger)*4+Number(trait==="Осторожный")*2;
    else value+=Number(finish)*7+Number(trait==="Агрессивный")*2;
    if(id===17) value+=hp<.55?3:-2;
    if(id===5) value+=(1-hp)*5;
    if(id===4 && Object.values(target.zoneArmor).some(v=>v>=8)) value+=2;
    if(id===10 && target.antiCrit>=60) value+=2;
    if(id===16 && (target.dodge>=60||rival.agi>=20)) value+=3;
    if(id===8 && history.at(-1)?.blocks.length>=2) value+=2;
    if(id===3 && danger) value-=2;
    return value;
  });
  return ready[scores.indexOf(Math.max(...scores))];
}

function botAction(bot,rival) {
  const mind=botMind(bot), history=mind.history.get(rival)||[];
  const random=Math.random()<mind.level.error;
  const skill=botSkill(bot,rival,history,random);
  const dual=weaponHands(bot).length===2;
  const blocks=dual||weaponAt(bot)?.twoHand?1:2;
  const count=skill===13?3:skill===11||dual?2:1;
  function zones(field,n) {
    const choices=ZONES.map(zone=>{
      let value=Math.random();
      if(!random && mind.trait!=="Непредсказуемый"){
        const repeats=history.filter(turn=>turn[field].includes(zone)).length;
        const weight=mind.trait==="Тактик"?1:.65;
        value+=(field==="hits"?1:-1)*weight*repeats*(mind.level.zoneWeight ?? 1);
      }
      return {zone,value};
    });
    return choices.sort((a,b)=>b.value-a.value).slice(0,n).map(c=>c.zone);
  }
  return {skill,hits:skill===17?[]:zones("blocks",count),blocks:zones("hits",blocks)};
}

function botTarget(bot,targets,pairs) {
  const mind=botMind(bot);
  if(targets.length===1) return targets[0];
  if(mind.trait==="Непредсказуемый"||Math.random()<mind.level.error) return botPick(targets);
  const score=target=>{
    const hp=target.hp/target.maxHp;
    const threatened=pairs.some(p=>p.from===target && (p.a===target?p.b:p.a).hp <
      (p.a===target?p.b:p.a).maxHp*.4);
    let value=(1-hp)*(mind.trait==="Агрессивный"?5:3)+Math.random();
    if(hp<=.18)value+=4;
    if(threatened)value+=mind.trait==="Осторожный"?6:3;
    if(mind.trait==="Мстительный"&&mind.lastAttacker===target)value+=5;
    if(mind.trait==="Тактик")value+=Math.min(2,(target.dmgMax||0)/20);
    return value;
  };
  const scores=targets.map(score);
  return targets[scores.indexOf(Math.max(...scores))];
}
