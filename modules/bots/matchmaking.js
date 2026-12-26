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
  // Резервные законные сборки: все направления очков, затем редкая дорогая экипировка.
  const own=powerComponents(hero),ratio=(a,b)=>Math.abs(Math.log(a/b));
  const goal=target*({weak:.925,equal:1,strong:1.075}[band]||1);
  let reserve=null, quality=Infinity;
  function consider(bot){
    const score=battlePower(bot),actual=duelBand(target,score);
    if(!actual)return;
    const c=powerComponents(bot);
    // В резерве близкая БС важна, но не должна скрывать противоположный
    // профиль силы удара и живучести. Выбираем сходный по бою вариант.
    const delta=ratio(own.stats+own.weapon+2,c.stats+c.weapon+2)
      +.6*ratio(own.hp,c.hp)+.65*ratio(own.protection,c.protection)
      +.5*ratio(100+own.mods,100+c.mods)+.8*ratio(score,goal)
      +(actual===band?0:.45);
    if(delta<quality){reserve=bot;quality=delta;}
  }
  for(const ap of [scope.ap,scope.ap+1,scope.ap-1]){
    if(ap<0||ap>=XP_TABLE[scope.level].length)continue;
    for(const bot of reserveBots({...scope,ap},unarmed)){
      consider(bot);
      if(quality<.06)break;
    }
    if(reserve)return reserve;
  }
  // Нестандартные дорогие комбинации могут не попасть в ограниченный набор.
  // Последняя небольшая серия случайных, но реальных максимальных комплектов.
  if(!unarmed)for(let i=0;i<48;i++)consider(generateBot(scope,{outfit:"full",upg:5,craft:3}));
  if(reserve)return reserve;
  // Игрок вправе оставлять заработанные очки свободными. Такой бот допустим
  // только в последнем резерве: бюджет не превышается, предел БС прежний.
  const base=hero.baseStats||hero;
  const spent=STAT_KEYS.reduce((sum,k)=>sum+base[k]-1,0)-automaticEnd(scope);
  if(Number.isInteger(spent)&&spent>=12&&spent<botPointBudget(scope.level,scope.ap)){
    const name=()=>PVP_NAMES[Math.floor(Math.random()*PVP_NAMES.length)];
    for(const ap of [scope.ap,scope.ap+1,scope.ap-1]){
      if(ap<0||ap>=XP_TABLE[scope.level].length)continue;
      for(const {base,style} of reserveStats(scope.level,ap,Math.min(spent,botPointBudget(scope.level,ap)))){
        consider(assembleBot(scope.level,ap,style,base,"bare",0,name()));
        if(!unarmed)for(const [outfit,upg,craft] of [["partial",0,0],["full",0,0],["full",3,0],["full",5,3]])
          consider(assembleBot(scope.level,ap,style,base,outfit,upg,name(),undefined,craft));
      }
      if(reserve)return reserve;
    }
  }
  return reserve;
}

// Независимые распределения бюджета, не копия характеристик игрока.
function* reserveStats(level,ap,pool=botPointBudget(level,ap)) {
  const autoEnd=automaticEnd({level,ap});
  const styles=["Берсерк","Уворотчик","Критовик","Танк"];
  for(let i=0;i<4;i++) for(let j=i;j<4;j++) {
    // Крайние и промежуточные точки между двумя направлениями.
    for(const ratio of i===j?[1]:[.5,.25,.75,.1,.9]) {
      const points=[1,1,1,1+autoEnd],part=Math.round(pool*ratio);
      points[i]+=part; points[j]+=pool-part;
      const base=Object.fromEntries(STAT_KEYS.map((k,n)=>[k,points[n]]));
      yield {base:{...base,autoEnd},style:i===1&&j===2&&ratio===.5?"Ловкач":styles[ratio>=.5?i:j]};
    }
  }
}

function* reserveBots({level,ap},unarmed) {
  const choices=[...reserveStats(level,ap)];
  const name=()=>PVP_NAMES[Math.floor(Math.random()*PVP_NAMES.length)];
  for(const {base,style} of choices) yield assembleBot(level,ap,style,base,"bare",0,name());
  if(unarmed)return;
  // Усиленные комплекты доступны только резервному поиску.
  for(const [upg,craft] of [[4,0],[5,0],[5,2],[5,3],[3,3]]) {
    for(const style of Object.keys(BOT_PATHS)) yield generateBot({level,ap},{style,ap,outfit:"full",upg,craft});
  }
  for(const {base,style} of choices) for(const [upg,craft] of [[0,0],[3,0],[5,3]]) {
    yield assembleBot(level,ap,style,base,"full",upg,name(),undefined,craft);
  }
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
  for(let i=0;i<19;i++){
    if(i===14&&gap<=.05) break;
    const bot = i<14 ? generateBot(hero,isUnarmedBattle()||i===8||i===11 ? {outfit:"bare"} : {}) : matchOpponent(hero,"equal");
    if(!bot)break;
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
