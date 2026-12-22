"use strict";
const BOT_LEVELS = [
  {name:"Новичок", depth:0, error:.50},
  {name:"Обычный", depth:3, error:.30, zoneWeight:.15},
  {name:"Опытный", depth:5, error:.15, zoneWeight:.15},
  {name:"Мастер", depth:8, error:.05}
];
const BOT_TRAITS = ["Агрессивный","Осторожный","Тактик","Непредсказуемый","Мстительный","Уравновешенный"];
const botPick = list=>list[Math.floor(Math.random()*list.length)];
// Бойцы создаются заново на каждый бой. В сохранение героя память не попадает.
const botBrains = new WeakMap();
function botMind(bot) {
  if(!botBrains.has(bot)) botBrains.set(bot,{
    level:botPick(BOT_LEVELS),trait:botPick(BOT_TRAITS),
    state:newMoveState(),history:new WeakMap(),lastAttacker:null
  });
  return botBrains.get(bot);
}
