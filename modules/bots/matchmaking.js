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
  const unarmed = arena13.mode==="fists" || !scope.level;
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
