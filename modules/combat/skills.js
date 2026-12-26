"use strict";
const TECHNIQUES = [
  {"id": 0, "style": "Танк", "name": "Железная стена", "level": 2, "req": [8, 0, 0, 11], "gear": "Любое", "desc": "Снижает входящий урон на 40% на один ход"},
  {"id": 1, "style": "Танк", "name": "Удар щитом", "level": 3, "req": [11, 0, 0, 14], "gear": "Щит", "desc": "Вместо атаки удар на 115%. При попадании следующая атака врага слабее на 25% до конца следующего хода"},
  {"id": 2, "style": "Танк", "name": "Глухая оборона", "level": 4, "req": [15, 0, 0, 18], "gear": "Щит", "desc": "Блок трёх зон на два хода"},
  {"id": 3, "style": "Берсерк", "name": "Ярость", "level": 2, "req": [13, 3, 3, 0], "gear": "Любое", "desc": "На ход урон оружия +50%, своя броня −30%"},
  {"id": 4, "style": "Берсерк", "name": "Сокрушение", "level": 3, "req": [17, 4, 4, 0], "gear": "Любое", "desc": "Текущая атака игнорирует 70% брони"},
  {"id": 5, "style": "Берсерк", "name": "Последний шанс", "level": 4, "req": [22, 5, 5, 0], "gear": "Любое", "desc": "На одну атаку +70% × доля потерянного здоровья"},
  {"id": 6, "style": "Уворотчик", "name": "Тень", "level": 2, "req": [4, 13, 0, 5], "gear": "Любое", "desc": "Шанс уворота +15% на два хода"},
  {"id": 7, "style": "Уворотчик", "name": "Молниеносный выпад", "level": 3, "req": [4, 17, 0, 7], "gear": "Любое", "desc": "Урон текущей атаки +35%"},
  {"id": 8, "style": "Уворотчик", "name": "Обманное движение", "level": 4, "req": [6, 22, 0, 8], "gear": "Любое", "desc": "В этот ход блок противника поглощает вдвое меньше урона"},
  {"id": 9, "style": "Критовик", "name": "Смертельный удар", "level": 2, "req": [6, 4, 12, 0], "gear": "Любое", "desc": "Первое попадание вне блока за ход даёт крит с 85% базового урона"},
  {"id": 10, "style": "Критовик", "name": "Пронзание", "level": 3, "req": [7, 4, 16, 0], "gear": "Любое", "desc": "Игнорировать антикрит два хода"},
  {"id": 11, "style": "Критовик", "name": "Двойной удар", "level": 4, "req": [10, 4, 22, 0], "gear": "Любое", "desc": "Вместо атаки два удара основной рукой по 70%"},
  {"id": 12, "style": "Ловкач", "name": "Ответный выпад", "level": 2, "req": [0, 12, 8, 3], "gear": "Любое", "desc": "Первый уворот за два хода даёт контрудар. На 2-м уровне его урон ×5"},
  {"id": 13, "style": "Ловкач", "name": "Танец клинков", "level": 3, "req": [0, 16, 9, 3], "gear": "Два ножа", "desc": "Вместо атаки три удара по 85% с чередованием рук"},
  {"id": 14, "style": "Ловкач", "name": "Перехват", "level": 4, "req": [0, 22, 12, 3], "gear": "Любое", "desc": "За ход снизить урон первого попадания на 25% и контратаковать"},
  {"id": 15, "style": "Универсал", "name": "Боевой настрой", "level": 2, "req": [6, 6, 6, 6], "gear": "Любое", "desc": "Урон оружия и броня +20% на два хода"},
  {"id": 16, "style": "Универсал", "name": "Точный удар", "level": 3, "req": [8, 8, 8, 7], "gear": "Любое", "desc": "В эту атаку учитывать половину уворота и брони цели"},
  {"id": 17, "style": "Универсал", "name": "Второе дыхание", "level": 4, "req": [10, 10, 10, 9], "gear": "Любое", "desc": "Вместо атаки вернуть 9% максимального HP один раз за бой"},
];

// The saved total includes automatic endurance. Only the difference is applied on load.
function automaticEnd(f){
  let total=f.ap||0;
  for(let l=0;l<f.level;l++) total+=XP_TABLE[l].length-1+3;
  return total;
}
function syncEndurance(){
  const target=automaticEnd(player);
  player.end+=target-(player.autoEnd||0);
  player.autoEnd=target;
}
function validateLoadout(){
  const eq=player.equipment;
  for(const s of SLOTS){
    if(!eq[s]) continue;
    const t=getTemplate(eq[s].id);
    const conflict=s==="shield" && (getTemplate(eq.weapon?.id)?.twoHand || t.twoHand || (isWeapon(t)&&!eq.weapon));
    if(!t||conflict||!checkMinLevel(t)||!checkRequirements(t).ok){
      player.inventory.push(eq[s]);
      delete eq[s];
    }
  }
  if(Array.isArray(player.moves))player.moves=player.moves.filter(id=>TECHNIQUES[id]&&!moveMissing(player,TECHNIQUES[id]).length);
}
function moveMissing(f,m){
  const missing=[], stats=f===player?f:f.baseStats||f;
  if((f.level??player.level)<m.level) missing.push('Ур. '+m.level);
  STAT_KEYS.forEach((k,i)=>{
    const deficit=m.req[i]-(stats[k]-(k==='end'?(stats.autoEnd||0):0));
    if(deficit>0)missing.push(STAT_NAMES[k]+' +'+deficit);
  });
  const hands=weaponHands(f).map(s=>weaponAt(f,s)).filter(Boolean);
  if(!hands.length)missing.push('Оружие');
  if(m.gear==='Щит'&&handItem(gearOf(f),'shield')?.slot!=='shield')missing.push('Щит');
  if(m.gear==='Два ножа'&&hands.filter(t=>t.type==='knives').length!==2)missing.push(m.gear);
  return missing;
}
function availableMoves(f){
  return TECHNIQUES.filter(m=>!moveMissing(f,m).length).map(m=>m.id);
}
function moveDeck(f,available=availableMoves(f)){
  const chosen=Array.isArray(f.moves)?f.moves:available;
  return [...new Set(chosen)].filter(id=>available.includes(id)).slice(0,3);
}
function styleName(f=player){
  const styles=new Set(moveDeck(f).map(id=>TECHNIQUES[id].style));
  return styles.size>1?'Смешанный':styles.values().next().value||'Без специализации';
}
function toggleTechnique(id){
  if(enemy)return;
  const list=moveDeck(player);
  if(list.includes(id))list.splice(list.indexOf(id),1);
  else if(list.length<3&&availableMoves(player).includes(id))list.push(id);
  player.moves=list;
  save();renderHome();openTechniques();
}
function openTechniques(){
  const box=document.getElementById('popup'),content=document.getElementById('pop');
  const deck=moveDeck(player),scroll=box.open?box.scrollTop:0;
  let html='<h3>Боевые приёмы · '+deck.length+'/3</h3><p>Первый приём на ходу 3. Следующий через 3 хода, повтор через 6. На 2-м уровне с одним открытым приёмом повтор через 3.</p>'+
    '<p>Личные характеристики · '+STAT_KEYS.map(k=>STAT_NAMES[k]+' '+(player[k]-(k==='end'?player.autoEnd||0:0))).join(' · ')+'</p>'+
    '<p>Автоматическая выносливость +'+(player.autoEnd||0)+' учитывается для вещей. Для приёмов важны только личные очки.</p>'+
    '<p>'+(enemy?'Сменить набор можно после боя.':'Выбери до трёх приёмов. Чтобы заменить, сначала сними выбранный.')+'</p>';
  for(const m of TECHNIQUES){
    if(m.id%3===0)html+='<h4>'+m.style+'</h4>';
    const missing=moveMissing(player,m),active=deck.includes(m.id);
    const req=m.req.map((n,i)=>n?STAT_NAMES[STAT_KEYS[i]]+' '+n:'').filter(Boolean);
    html+='<article class="bbMove '+(missing.length?'locked':'ready')+'"><strong>'+m.name+'</strong> · ур. '+m.level+
      '<br><small>'+req.join(' · ')+' · '+(m.gear==='Любое'?'Оружие':m.gear)+'</small><p>'+m.desc+'</p>'+
      (missing.length?'Нужно · '+missing.join(', '):'<button aria-pressed="'+active+'" onclick="toggleTechnique('+m.id+')" '+(enemy||(!active&&deck.length>=3)?'disabled':'')+'>'+(active?'✓ Снять':'Выбрать')+'</button>')+'</article>';
  }
  content.innerHTML=html;
  if(!box.open)box.showModal();
  box.scrollTop=scroll;
}
function newMoveState(){
  return {next:3,ready:[],fx:-1,until:0,debuff:0,mult:1,weak:1,round:0};
}
function initSkillState(shared){
  if(!shared && enemy) botBrains.delete(enemy);
  skillState={p:shared||newMoveState(),selectedSkill:null};
}
function moveState(f){
  return (f===player?skillState?.p:botMind(f).state)||{fx:-1,mult:1,weak:1};
}
function waitForMove(f,id,round){
  const state=moveState(f);
  return Math.max(0,Math.max(state.next,state.ready?.[id]||0)-round);
}
function canUseSkill(index){
  if(!skillState)return false;
  const id=moveDeck(player)[index];
  return id!=null&&!waitForMove(player,id,battleRounds+1);
}
function thirdBlock(){
  if(!enemy||!skillState||!hasShield())return false;
  const st=skillState.p;
  return (st.fx===2&&st.until>battleRounds)||
    (skillState.selectedSkill===2&&waitForMove(player,2,battleRounds+1)===0);
}
function usePlayerSkill(index){
  if(!canUseSkill(index))return;
  const id=moveDeck(player)[index];
  skillState.selectedSkill=skillState.selectedSkill===id?null:id;
  blockZones=blockZones.slice(0,maxBlockZones());
  renderBattleScreen();save();
}
