"use strict";
function duelBand(heroPower, botPower) {
  const score = botPower*100;
  if(score<90*heroPower || score>110*heroPower) return null;
  if(score<95*heroPower) return "weak";
  if(score>105*heroPower) return "strong";
  return "equal";
}

function rollDuelBand(roll=Math.random()) {
  return roll<.20 ? "weak" : roll<.85 ? "equal" : "strong";
}

// Один бросок на поиск. Кандидатов за пределами ±10% не выдаём даже при нехватке.
function matchOpponent(hero, band=rollDuelBand()) {
  const target = battlePower(hero);
  const scope = {level:hero.level,ap:hero.ap??0};
  const unarmed = isUnarmedBattle() || !scope.level;
  let closest=null, distance=Infinity;
  for(let n=0;n<48;n++){
    const bare = unarmed || n%5===4;
    const candidate = generateBot(scope,bare?{outfit:"bare"}:{});
    const score = battlePower(candidate);
    const actual = duelBand(target,score);
    if(actual===band) return candidate;
    if(actual && Math.abs(score-target)<distance){
      closest=candidate;
      distance=Math.abs(score-target);
    }
  }
  if(closest) return closest;

  // Редкие сборки: проверяем все стили без оружия на том же апе.
  for(const style of Object.keys(BOT_PATHS)){
    const bot = generateBot(scope,{style,ap:scope.ap,outfit:"bare"});
    if(duelBand(target,battlePower(bot))) return bot;
  }
  // Для хорошо экипированных героев проверяем оружие +3 на том же апе.
  if(!unarmed){
    for(const style of Object.keys(BOT_PATHS)){
      const bot=generateBot(scope,{style,ap:scope.ap,outfit:"full",upg:3});
      if(duelBand(target,battlePower(bot))) return bot;
    }
  }
  // Крайние распределения очков без копирования героя и скрытых усилений.
  const {level,ap}=scope;
  const stats=botStats(level,ap,"Универсал");
  const pool=stats.str+stats.agi+stats.intu+stats.end-stats.autoEnd-4;
  for(const outfit of unarmed?["bare"]:["bare","full"]){
    for(let i=0;i<=10;i++){
      const strength=Math.round(pool*i/10);
      const base={str:1+strength,agi:1,intu:1,end:1+stats.autoEnd+pool-strength,autoEnd:stats.autoEnd};
      const bot=assembleBot(level,ap,i<5?"Танк":"Берсерк",base,outfit,0,
        PVP_NAMES[Math.floor(Math.random()*PVP_NAMES.length)]);
      if(duelBand(target,battlePower(bot))) return bot;
    }
  }
  return null;
}

// Составы из 2–3 бойцов. Маска исключает попадание одного бота в обе команды.
function balancedGroup(hero, size) {
  if(size!==2 && size!==3) throw RangeError("Формат группы 2×2 или 3×3");
  const target = battlePower(hero);
  const pool = [], allies = [], opponents = [];
  let best = null, gap = Infinity;
  function compare(a,b) {
    if(a.mask & b.mask) return;
    const delta = Math.abs(a.sum-b.sum)/Math.min(a.sum,b.sum);
    if(delta<gap){
      gap=delta;
      best={ours:a.members,theirs:b.members};
    }
  }
  // Добавляем только новые сочетания с последним кандидатом.
  for(let i=0;i<14;i++){
    const bot = generateBot(hero,isUnarmedBattle()||i===8||i===11 ? {outfit:"bare"} : {});
    pool.push({bot,score:battlePower(bot)});
    function extend(end,mask,sum,members) {
      if(members.length===size-1){
        const side={mask,sum:sum+target,members};
        for(const other of opponents) compare(side,other);
        allies.push(side);
      }
      if(members.length===size){
        const side={mask,sum,members};
        for(const other of allies) compare(other,side);
        opponents.push(side);
        return;
      }
      for(let j=0;j<end;j++)
        extend(j,mask|(1<<j),sum+pool[j].score,[...members,pool[j].bot]);
    }
    extend(i,1<<i,pool[i].score,[bot]);
    if(gap<=.01) break;
  }
  return gap<=.05 ? best : null;
}
