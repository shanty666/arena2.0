"use strict";
// Личные характеристики при входе на уровень 1–5, без автоматической выносливости.
const BOT_PATHS = {
  Танк: [[7,3,2,10],[9,4,2,12],[12,4,3,14],[16,5,4,18],[16,5,4,26]],
  Берсерк: [[10,3,3,6],[14,3,3,7],[18,4,4,7],[25,5,5,8],[25,9,9,8]],
  Уворотчик: [[4,10,3,5],[4,14,3,6],[4,18,4,7],[6,24,5,8],[11,24,5,11]],
  Критовик: [[6,4,8,4],[7,4,12,4],[7,4,18,4],[11,4,24,4],[12,11,24,4]],
  Ловкач: [[3,9,7,3],[3,12,9,3],[3,18,9,3],[3,24,13,3],[3,24,13,11]],
  Универсал: [[6,6,5,5],[8,7,6,6],[10,8,8,7],[12,11,11,9],[13,13,13,12]],
};
// Только достижимые ступени опыта: длинные старые таблицы наград
// не должны добавлять боту очки за отсутствующие апы.
function botPointBudget(level,ap) {
  let budget=12;
  for(let i=0;i<=level;i++)
    for(let j=0;j<=(i===level?ap:XP_TABLE[i].length-1);j++) budget+=AP_REWARDS[i][j]||0;
  return budget;
}

function botStats(level, ap, style) {
  const path = BOT_PATHS[style];
  const autoEnd = automaticEnd({level,ap});
  if(level===0 || level>path.length){
    // Вне эталонов распределяем фактический бюджет в пропорциях ближайшего уровня.
    const weights = level===0 ? path[0] : path[path.length-1];
    const points = [1,1,1,1];
    let budget=botPointBudget(level,ap);
    while(budget-- > 0){
      let best=0;
      for(let i=1;i<4;i++) if(weights[i]/points[i]>weights[best]/points[best]) best=i;
      points[best]++;
    }
    const [str,agi,intu,end]=points;
    return {str,agi,intu,end:end+autoEnd,autoEnd};
  }
  const points = path[level-1].slice();
  // До следующего уровня случайно распределяем лишь уже заработанные очки.
  const pool = [];
  points.forEach((value,i)=>{
    const target = path[level]?.[i] ?? 2*value;
    for(let n=value;n<target;n++) pool.push(i);
  });
  const earned = AP_REWARDS[level].slice(1,ap+1).reduce((a,b)=>a+b,0);
  for(let n=0;n<earned;n++){
    const [key] = pool.splice(Math.floor(Math.random()*pool.length),1);
    points[key]++;
  }
  const [str,agi,intu,end] = points;
  return {str,agi,intu,end:end+autoEnd,autoEnd};
}

function botEquipment(level, stats, style, outfit, upg, random=Math.random, craft=0) {
  const eq = {};
  if(outfit==="bare") return eq;
  const pool = SHOP_TABLE.filter(t=>checkMinLevel(t,level) && checkRequirements(t,stats).ok);
  // Приоритет профильным вещам, часть слотов можно закрыть гибридными.
  function choose(slot, items, preferred) {
    if(!items.length) return;
    const profile = items.filter(preferred);
    const options = profile.length && random()<.85 ? profile : items;
    const best = Math.max(...options.map(t=>t.minLvl));
    const recent = options.filter(t=>t.minLvl===best);
    const item = recent[Math.floor(random()*recent.length)];
    const inst = makeItemInstance(item.id);
    if(isWeapon(item)) inst.upg = upg;
    else inst.craft = craft;
    eq[slot] = inst;
    return item;
  }
  const tank = style==="Танк", pair = style==="Ловкач";
  const weapons = pool.filter(t=>isWeapon(t) && (!tank || !t.twoHand) &&
    (!pair || (t.type==="knives" && !t.twoHand)));
  const own = t=>t.line===style;
  const right = choose("weapon",weapons,own);
  if(pair) choose("shield",weapons,own);
  else if(right && !right.twoHand && (tank || random()<.6)){
    const weight = tank?"Тяжёлый":style==="Уворотчик"?"Лёгкий":"Средний";
    choose("shield",pool.filter(t=>t.slot==="shield"),t=>t.armorClass===weight);
  }
  const coverage = outfit==="full" ? 1 : random()*.55;
  for(const slot of SLOTS){
    if(slot==="weapon" || slot==="shield" || random()>=coverage) continue;
    choose(slot,pool.filter(t=>t.slot===(slot==="ring2"?"ring1":slot)),own);
  }
  return eq;
}

function generateBot({level,ap}, options={}) {
  const pick = list=>list[Math.floor(Math.random()*list.length)];
  if(!Number.isInteger(level)||level<0||level>MAX_LEVEL) throw RangeError("Недопустимый уровень бота");
  const last = XP_TABLE[level].length-1;
  if(!Number.isInteger(ap)||ap<0||ap>last) throw RangeError("Недопустимый ап");
  const nearby = [ap-1,ap,ap+1].filter(n=>n>=0&&n<=last);
  const target = options.ap ?? pick(nearby);
  const style = options.style ?? pick(Object.keys(BOT_PATHS));
  const outfit = options.outfit ?? pick(["partial","full"]);
  const upg = options.upg ?? pick([0,0,0,1,2,3]);
  const craft = options.craft ?? 0;
  if(!nearby.includes(target)||!Object.hasOwn(BOT_PATHS,style)||
     !["bare","partial","full"].includes(outfit)||!Number.isInteger(upg)||upg<0||upg>UPGRADE_DATA.length||
     !Number.isInteger(craft)||craft<0||craft>CRAFT_RECIPES.length)
    throw RangeError("Недопустимые параметры бота");
  const baseStats = botStats(level,target,style);
  return assembleBot(level,target,style,baseStats,outfit,upg,pick(PVP_NAMES),undefined,craft);
}

function assembleBot(level,target,style,baseStats,outfit,upg,name,random,craft=0) {
  const equipMap = botEquipment(level,baseStats,style,outfit,upg,random,craft);
  const equipBonus = calcEquipBonusFromMap(equipMap);
  const bot = {name,level,ap:target,style,baseStats,equipMap,equipBonus};
  for(const key of STAT_KEYS) bot[key] = baseStats[key]+equipBonus[key];
  bot.hp = bot.maxHp = 50+6*bot.end+equipBonus.hpFlat;
  const weapon = handItem(equipMap,"weapon");
  const mult = getInstUpgMult(equipMap.weapon);
  bot.dmgMin = weapon ? Math.round(weapon.dmgMin*mult) : 3;
  bot.dmgMax = weapon ? Math.round(weapon.dmgMax*mult) : 5;
  const unlocked = availableMoves(bot);
  const own = id=>TECHNIQUES[id].style===style;
  bot.moves = unlocked.sort((a,b)=>Number(own(b))-Number(own(a))).slice(0,3);
  return bot;
}
