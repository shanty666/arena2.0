"use strict";
function rememberOpponent(bot, rival, action, damage) {
  if(bot===player) return;
  const mind=botMind(bot);
  if(!mind.level.depth) return;
  if(damage>0) mind.lastAttacker=rival;
  const history=mind.history.get(rival)||[];
  history.push({hits:[...(action?.hits||[])],blocks:[...(action?.blocks||[])],damage});
  if(history.length>mind.level.depth) history.shift();
  mind.history.set(rival,history);
}

// Снимок после применения обоих действий. Пропуски и лечение не считаются ударами.
function rememberExchange(left,right,a,b,hpLeft,hpRight) {
  rememberOpponent(left,right,b,Math.max(0,hpLeft-left.hp));
  rememberOpponent(right,left,a,Math.max(0,hpRight-right.hp));
}
