"use strict";
// Clear boss identity without treating it as a city boss with unrelated bonus rewards.
function dungeonEnemyStrength(e,floor,final){
 // The final guardian is a different archetype rather than a third evasive cave creature.
 if(final&&Number.isInteger(e.level)){
  const style="Универсал",stats=botStats(e.level,0,style);
  for(const key of STAT_KEYS)stats[key]=Math.max(1,Math.round(stats[key]*.95));
  Object.assign(e,assembleBot(e.level,0,style,stats,"full",0,e.name,()=>0),{archetype:style});
 }
 const factors=[[.42,.65],[.55,.75],[1.10,1.08]][floor];
 e.hp=e.maxHp=Math.max(1,Math.round(e.maxHp*factors[0]));
 e.dmgMin=Math.max(1,Math.round(e.dmgMin*factors[1]));e.dmgMax=Math.max(e.dmgMin,Math.round(e.dmgMax*factors[1]));
 if(final){e.name="Древний страж штольни";e.dungeonBoss=true}
 return e;
}
const expedition=(()=>{
 const day=86400000,title="Заброшенная штольня";
 const floors=[
  {name:"Старая штольня",desc:"Сухая пыль, старые рельсы и деревянные крепления.",enemy:"Пещерный паук",
   map:["##########","##...##T##","##.#.#..##","#T.#..F.X#","##.#.#####","##...#####","##S....###"]},
  {name:"Подземное озеро",desc:"Холодные каменные дорожки над чёрной водой.",enemy:"Слепой краб",
   map:["##########","##...##.T#","##.#.#..##","#T.#.F..X#","##.#.#####","##...#####","##S....###"]},
  {name:"Зал стража",desc:"Каменные коридоры, гул под сводами и глубокая тишина.",enemy:"Пещерный тролль",
   map:["##########","##...##T##","##.#.#..##","#T.#...#B#","##.#.#...#","##...##T##","##S....###"]}
 ];
 // All passable cells look identical until visited. Reflect each level at entry to vary routes.
 const run=()=>player?.mineExpedition;
 let opened=false;
 const active=()=>run()?.version===2&&run().status==="active";
 const searching=()=>typeof document!=="undefined"&&document.getElementById("pvpSearchOverlay")?.classList.contains("hidden")===false;
 const ready=()=>player&&player.level>=3&&saveSessionActive()&&!enemy&&!arena13.waiting&&!searching()&&!gatheringActive()&&!(player.workShift&&player.workEndTime>Date.now());
 const here=()=>currentTab==="fight"&&currentLocation==="caves";
 const usable=()=>ready()&&here();
 const left=()=>Math.max(0,(run()?.startedAt??-day)+day-Date.now());
 const firstDone=()=>!!player?.mineExpeditionFirst;
 const board=(r=run())=>floors[r.floor].map.map(s=>r.mirrors[r.floor]?[...s].reverse().join(""):s);
 const cell=(x,y,r=run())=>board(r)[y]?.[x]||"#";
 const key=(x,y)=>x+":"+y;
 const at=(r=run())=>key(r.x,r.y);
 const type=(r=run())=>cell(r.x,r.y,r);
 const encounter=(r=run())=>["F","B"].includes(type(r))&&!r.cleared.includes(at(r));
 const directions=[[0,-1,"↑ На север"],[-1,0,"← На запад"],[1,0,"На восток →"],[0,1,"↓ На юг"]];
 function enterFloor(r,floor){
  r.floor=floor;r.visited=[];r.cleared=[];r.pending=null;
  const map=board(r);r.y=map.findIndex(row=>row.includes("S"));r.x=map[r.y].indexOf("S");
  r.visited=[at(r)];r.message="Зажжён первый факел. Что ждёт дальше — неизвестно.";
 }
 function open(){
  if(!player||player.level<3||currentTab!=="fight"||enemy||!saveSessionActive())return false;
  opened=true;switchLocation("caves");return true;
 }
 function leave(){if(!here()||enemy||active())return false;opened=false;renderLocationTabs();return true}
 function start(id=""){
  if(!usable()||!opened||active()||left()>0)return false;
  const target=dungeonRecipeTargets();
  if(target.length&&!target.some(r=>r.id===id))return false;
  if(!target.length&&id)return false;
  const r={version:2,startedAt:Date.now(),status:"active",level:player.level,target:id,mirrors:floors.map(()=>Math.random()<.5),loot:{},attempt:0,recipe:null,bossWon:false};
  player.mineExpedition=r;enterFloor(r,0);player.lastHpRegen=Date.now();player.hpRegenRemainder=0;
  save();renderBattleScreen();return true;
 }
 function loot(r,id){r.loot[id]=(r.loot[id]||0)+1}
 const lootNames={p_small:"Малое зелье",p_mid:"Среднее зелье",ore:"Руда",stone:"Камень",t1:"Обломок старого металла"};
 function move(dx,dy){
  if(!usable()||!active()||run().pending||encounter()||!directions.some(([x,y])=>x===dx&&y===dy))return false;
  const r=run(),x=r.x+dx,y=r.y+dy,next=cell(x,y,r);
  if(next==="#")return false;
  r.x=x;r.y=y;
  const k=at(r),fresh=!r.visited.includes(k);
  if(fresh)r.visited.push(k);
  r.message="Факел освещает пройденный проход.";
  if(next==="T"&&fresh){
   // A small fixed pool, rolled once when entering an unknown cell; the result is in the same save.
   const id=["p_small","ore","stone","t1"][Math.floor(Math.random()*4)];loot(r,id);
   r.message="Найдено: "+lootNames[id]+".";
  }
  if(encounter())r.message=(next==="B"?"На пути древний страж штольни.":"Из темноты появляется противник: "+floors[r.floor].enemy)+".";
  if(next==="X")r.message="Вы обнаружили лестницу на следующий этаж.";
  save();renderLocationTabs();return true;
 }
 function down(){
  const r=run();if(!usable()||!active()||r.pending||type(r)!=="X"||r.floor>=2)return false;
  // compulsory encounter lies on every route to the staircase; defense in depth against stale clicks
  if(!r.cleared.some(k=>{const [x,y]=k.split(":").map(Number);return cell(x,y,r)==="F"}))return false;
  enterFloor(r,r.floor+1);save();renderLocationTabs();return true;
 }
 function token(){const r=run();return active()&&encounter()?r.startedAt+":"+r.floor+":"+at(r)+":"+r.attempt:null}
 function canFight(t,name){
  return typeof t==="string"&&usable()&&active()&&!run().pending&&token()===t&&floors[run().floor].enemy===name;
 }
 function fight(){return canFight(token(),floors[run()?.floor]?.enemy)&&startLocationBattle(floors[run().floor].enemy,token())}
 function mark(t,e){
  if(typeof t!=="string"||!active()||run().pending||token()!==t||!e||e.location!=="caves"||e.name!==floors[run().floor].enemy||e.isElite||e.isBoss)return false;
  const r=run();r.pending=t;e.expeditionEncounter=t;
  dungeonEnemyStrength(e,r.floor,type(r)==="B");
  return true;
 }
 function result(e,won){
  const r=run();
  if(typeof won!=="boolean"||!active()||!r.pending||e?.expeditionEncounter!==r.pending||r.pending!==token()||e.location!=="caves"||e.name!==(type(r)==="B"?"Древний страж штольни":floors[r.floor].enemy))return false;
  r.pending=null;r.attempt++;
  if(!won){r.status="lost";r.loot={};r.recipe=null;r.message="Поход окончен: найденная добыча утрачена.";opened=true;return true}
  r.cleared.push(at(r));
  if(type(r)==="B"){
   r.bossWon=true;r.recipe=r.target||null;r.message=r.recipe?"Страж повержен! Найден чертёж. Вынесите добычу живым.":"Страж повержен! Можно выйти с добычей.";
  }else{
   loot(r,r.floor===0?"p_small":"p_mid");r.message="Победа! Найдено зелье лечения.";
  }
  opened=true;return true; // atomically checkpointed by the battle result
 }
 function drink(id,fromBag=false){
  const r=run(),p=POTIONS.find(p=>p.id===id);
  if(!usable()||!active()||r.pending||!p||player.hp>=player.maxHp)return false;
  const stock=fromBag?player.potions:r.loot;
  if(!(stock?.[id]>0))return false;
  stock[id]--;player.hp=Math.min(player.maxHp,player.hp+p.heal);
  if(player.dailyProgress)player.dailyProgress.heals=(player.dailyProgress.heals||0)+1;
  r.message="Вы выпили зелье: "+p.name+".";save();renderBattleScreen();return true;
 }
 function extract(){
  const r=run();
  if(!usable()||!active()||r.pending)return false;
  if(!confirm("Завершить поход и забрать найденное? Вернуться можно будет после 24-часового ограничения."))return false;
  for(const [id,n] of Object.entries(r.loot)){
   if(!Number.isSafeInteger(n)||n<=0)continue;
   if(POTIONS.some(p=>p.id===id))player.potions[id]=(player.potions[id]||0)+n;
   else if(id==="t1")player.materials.t1+=n;
   else if(["ore","stone"].includes(id))addHousingResource(id,n);
  }
  if(r.bossWon&&dungeonWeapon(r.recipe)&&!dungeonKnown().includes(r.recipe))player.dungeonRecipes=[...dungeonKnown(),r.recipe];
  if(r.bossWon&&!firstDone()){player.mineExpeditionFirst=true;player.mineExpeditionFirstRoute="three-floors"}
  r.status="extracted";r.message="Поход завершён. Добыча перенесена в рюкзак.";r.loot={};r.recipe=null;
  player.lastHpRegen=Date.now();player.hpRegenRemainder=0;save();renderBattleScreen();renderHome();return true;
 }
 const button=(label,action,disabled=false)=>'<button type="button" class="locationStart" '+(disabled?'disabled':'onclick="expedition.'+action+'"')+'>'+label+'</button>';
 function entry(){return button(active()?"Продолжить штольню":title,"open()",player.level<3)}
 function html(){
  if((!opened&&!active())||!here()||enemy)return "";
  const r=run(),blocked=!ready();
  if(!active()){
   const targets=dungeonRecipeTargets().sort((a,b)=>b.level-a.level||a.profile.localeCompare(b.profile,"ru"));
   return '<section class="locationGuide expeditionPanel" aria-label="'+title+'"><header>'+title+'</header><p>Три этажа, скрытые враги и находки. Поход завершается при гибели или выходе; добыча сохраняется только при живом выходе. Естественное лечение в походе не действует.</p>'+
    (r?.message?'<p>'+esc(r.message)+'</p>':'')+(left()>0?'<p>Новый поход через '+Math.ceil(left()/3600000)+' ч.</p>':
    (targets.length?'<label>Цель похода: <select id="expeditionTarget">'+targets.map(t=>'<option value="'+t.id+'">Ур. '+t.level+' · '+esc(t.profile)+' · '+esc(t.name)+'</option>').join("")+'</select></label>':'<p>Все доступные чертежи уже найдены.</p>')+
    button("Начать экспедицию","start(document.getElementById(\'expeditionTarget\')?.value||\'\')",blocked))+
    (blocked?'<p>Сначала заверши бой, работу или добычу.</p>':'')+button("К воротам","leave()")+'</section>';
  }
  const map=board(),floor=floors[r.floor];
  const tiles=map.map((row,y)=>[...row].map((c,x)=>{
   const k=key(x,y),visited=r.visited.includes(k),current=x===r.x&&y===r.y;
   if(c==="#")return '<span class="mineWall"></span>';
   const adjacent=Math.abs(r.x-x)+Math.abs(r.y-y)===1;
   return '<button class="mineCell'+(visited?' visited':'')+(current?' hero':'')+'" aria-label="'+(current?"Вы здесь":visited?"Пройденная клетка":"Неизвестная клетка")+' '+(x+1)+':'+(y+1)+'" '+(!adjacent||blocked||encounter()?'disabled':'onclick="expedition.move('+(x-r.x)+','+(y-r.y)+')"')+'>'+(visited?'<i class="mineTorch" aria-hidden="true"></i>':'')+(current?'<b>♟</b>':'')+'</button>';
  }).join("")).join("");
  const potions=Object.entries(r.loot).filter(([id,n])=>n>0&&POTIONS.some(p=>p.id===id)).map(([id])=>button("Выпить: "+lootNames[id],"drink(\'"+id+"\')",blocked||player.hp>=player.maxHp)).join("");
  const ownPotions=POTIONS.filter(p=>(player.potions?.[p.id]||0)>0).map(p=>button(p.name+" ×"+player.potions[p.id],"drink(\'"+p.id+"\',true)",blocked||player.hp>=player.maxHp)).join("");
  const actions=encounter()?button("Вступить в бой","fight()",blocked):type()==="X"?button("Спуститься ниже","down()",blocked):"";
  return '<section class="locationGuide expeditionPanel mineAdventure" aria-label="'+title+'"><header>'+title+'</header><div class="mineFloors">'+floors.map((f,i)=>'<div class="'+(i===r.floor?"current":"")+'"><b>'+(i+1)+'. '+f.name+'</b><small>'+(i===r.floor?'Текущий этаж':i<r.floor?'Пройден':'Не открыт')+'</small></div>').join("")+'</div><div class="mineMap floor'+r.floor+'" style="--mineCols:'+map[0].length+'"><div class="mineGrid">'+tiles+'</div><p>● Герой · 🔥 Пройдено · Серые клетки — неизвестно</p></div><div class="expeditionContent"><h3>'+floor.name+'</h3><p>'+floor.desc+'</p><p aria-live="polite">'+esc(r.message)+'</p>'+
   '<div class="mineDirections">'+directions.map(([dx,dy,label])=>button(label,"move("+dx+","+dy+")",blocked||encounter()||cell(r.x+dx,r.y+dy)==="#")).join("")+'</div>'+actions+
   '<h4>Сумка похода</h4>'+(r.target?'<small>Цель: '+esc(dungeonWeapon(r.target).name)+'</small>':'')+'<p>'+ (Object.entries(r.loot).filter(([,n])=>n>0).map(([id,n])=>esc(lootNames[id])+" ×"+n).join(" · ")||"Пока пусто")+'</p>'+potions+(ownPotions?'<h4>Зелья из рюкзака</h4>'+ownPotions:'')+
   (r.recipe?'<p><b>Чертёж: '+esc(dungeonWeapon(r.recipe).name)+'</b></p>':'')+
   '<p class="mineDanger">При гибели найденное пропадёт. Выход завершает поход и сохраняет добычу.</p>'+button("Выйти с добычей","extract()",blocked||!!r.pending)+'</div></section>';
 }
 return {open,leave,start,move,down,fight,canFight,mark,result,drink,extract,entry,html,firstDone,active};
})();
