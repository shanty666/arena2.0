"use strict";
// Clear boss identity without treating it as a city boss with unrelated bonus rewards.
function dungeonEnemyStrength(e,floor,final,optional=false){
 // The final guardian is a universal fighter; optional stone guards have a tank build.
 const style=final?"Универсал":optional&&floor===2?"Танк":null;
 if(style&&Number.isInteger(e.level)){
  const stats=botStats(e.level,0,style);
  for(const key of STAT_KEYS)stats[key]=Math.max(1,Math.round(stats[key]*.95));
  Object.assign(e,assembleBot(e.level,0,style,stats,"full",0,e.name,()=>0),{archetype:style});
 }
 const factors=(optional?[[.32,.60],[.42,.68],[.45,.75]]:[[.42,.65],[.55,.75],[1.10,1.08]])[floor];
 e.hp=e.maxHp=Math.max(1,Math.round(e.maxHp*factors[0]));
 e.dmgMin=Math.max(1,Math.round(e.dmgMin*factors[1]));e.dmgMax=Math.max(e.dmgMin,Math.round(e.dmgMax*factors[1]));
 if(final){e.name="Древний страж штольни";e.dungeonBoss=true}
 return e;
}
// Every hidden event is generated once at the start and checkpointed. Seven caches
// remain the entire resource pool (guards protect some of them, not extra loot).
const mineMobPools=[
 [["Пещерный паук","Пещерный паук"],["Летучая мышь-вампир","Летучая мышь-вампир"]],
 [["Слепой краб","Слепой краб"],["Пещерный паук","Подземный ползун"]],
 [["Пещерный тролль","Каменный часовой"],["Пещерный тролль","Каменный страж"]]
];
const mineOrdinaryFinds=["p_small","ore","stone","t1"];
const mineKey=(floor,x,y)=>floor+":"+x+":"+y;
function mineProtectedPath(map){
 const sy=map.findIndex(row=>row.includes("S")),sx=map[sy].indexOf("S");
 const q=[[sx,sy,[]]],seen=new Set();
 for(let i=0;i<q.length;i++){
  const [x,y,old]=q[i],k=x+":"+y,v=map[y]?.[x];
  if(!v||v==="#"||seen.has(k))continue;
  seen.add(k);const route=[...old,k];
  if(v==="X"||v==="B")return new Set(route);
  for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]])q.push([x+dx,y+dy,route]);
 }
 throw Error("Нет пути через этаж штольни");
}
function dungeonLayout(templates,mirrors,random=Math.random){
 const maps=[],finds={},mobs={},guardable=[];
 const take=a=>a.splice(Math.floor(random()*a.length),1)[0];
 const pick=a=>a[Math.floor(random()*a.length)];
 let large=false;
 for(let f=0;f<templates.length;f++){
  const map=templates[f].map(s=>[...(mirrors[f]?[...s].reverse().join(""):s)].map(c=>c==="T"?".":c));
  const path=mineProtectedPath(map),side=[],other=[];
  for(let y=0;y<map.length;y++)for(let x=0;x<map[y].length;x++){
   const c=map[y][x],k=mineKey(f,x,y);
   if(c===".") (path.has(x+":"+y)?other:side).push([f,x,y]);
   if(c==="F")mobs[k]=pick(mineMobPools[f]);
   if(c==="B")mobs[k]=["Пещерный тролль","Древний страж штольни"];
  }
  // Prefer side passages. This guarantees the known route to each goal is guard-free
  // except for its original mandatory encounter. The whole map remains connected.
  for(let i=0;i<(f===2?3:2);i++){
   const offPath=side.length>0,spot=take(offPath?side:other),[,x,y]=spot,k=mineKey(f,x,y);
   map[y][x]="T";
   if(offPath)guardable.push(spot);
   if(f===2&&!large&&random()<.03){finds[k]="p_big";large=true;}
   else finds[k]=pick(mineOrdinaryFinds);
  }
  maps.push(map);
 }
 // Zero, one or two encounters across the entire run. No guard is necessary for the boss.
 const count=Math.floor(random()*3);
 for(let i=0;i<count&&guardable.length;i++){
  const [f,x,y]=take(guardable),k=mineKey(f,x,y);
  maps[f][y][x]="O";mobs[k]=pick(mineMobPools[f]);
 }
 return {maps:maps.map(m=>m.map(row=>row.join(""))),finds,mobs};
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
 const ready=()=>player&&player.level>=3&&saveSessionActive()&&!enemy&&!arena13.waiting&&!searching()&&!gatheringActive()&&!(typeof fishingActive==="function"&&fishingActive())&&!(player.workShift&&player.workEndTime>Date.now());
 const here=()=>currentTab==="fight"&&currentLocation==="caves";
 const usable=()=>ready()&&here();
 const left=()=>Math.max(0,(run()?.startedAt??-day)+day-Date.now());
 const firstDone=()=>!!player?.mineExpeditionFirst;
 const board=(r=run())=>r.layout?.maps?.[r.floor]||floors[r.floor].map.map(s=>r.mirrors[r.floor]?[...s].reverse().join(""):s);
 const cell=(x,y,r=run())=>board(r)[y]?.[x]||"#";
 const key=(x,y)=>x+":"+y;
 const at=(r=run())=>key(r.x,r.y);
 const type=(r=run())=>cell(r.x,r.y,r);
 const encounter=(r=run())=>["F","B","O"].includes(type(r))&&!r.cleared.includes(at(r));
 const mob=(r=run())=>r.layout?.mobs?.[mineKey(r.floor,r.x,r.y)]||[floors[r.floor].enemy,type(r)==="B"?"Древний страж штольни":floors[r.floor].enemy];
 const directions=[[0,-1,"↑ На север"],[-1,0,"← На запад"],[1,0,"На восток →"],[0,1,"↓ На юг"]];
 function enterFloor(r,floor){
  r.floor=floor;r.visited=[];r.cleared=[];r.pending=null;r.previous=null;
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
  r.layout=dungeonLayout(floors.map(f=>f.map),r.mirrors);
  player.mineExpedition=r;if(typeof heroJournal!=="undefined")heroJournal.find("places","dungeon");enterFloor(r,0);player.lastHpRegen=Date.now();player.hpRegenRemainder=0;
  save();renderBattleScreen();return true;
 }
 function loot(r,id){r.loot[id]=(r.loot[id]||0)+1}
 const lootNames={p_small:"Малое зелье",p_mid:"Среднее зелье",p_big:"Большое зелье",ore:"Руда",stone:"Камень",t1:"Обломок старого металла"};
 function findCache(r){
  // Old active preview saves have no layout and retain the original one-time roll.
  const id=r.layout?.finds?.[mineKey(r.floor,r.x,r.y)]||mineOrdinaryFinds[Math.floor(Math.random()*mineOrdinaryFinds.length)];
  loot(r,id);r.message="Найдено: "+lootNames[id]+".";
 }
 function move(dx,dy){
  if(!usable()||!active()||run().pending||encounter()||!directions.some(([x,y])=>x===dx&&y===dy))return false;
  const r=run(),x=r.x+dx,y=r.y+dy,next=cell(x,y,r);
  if(next==="#")return false;
  r.previous=[r.x,r.y];r.x=x;r.y=y;
  const k=at(r),fresh=!r.visited.includes(k);
  if(fresh)r.visited.push(k);
  r.message="Факел освещает пройденный проход.";
  if(next==="T"&&fresh)findCache(r);
  if(encounter())r.message=next==="B"?"На пути древний страж штольни.":"Из темноты появляется противник: "+mob(r)[1]+(next==="O"?". Он охраняет тайник. Можно отступить.":".");
  if(next==="X")r.message="Вы обнаружили лестницу на следующий этаж.";
  save();renderLocationTabs();return true;
 }
 function retreat(){
  const r=run();if(!usable()||!active()||r.pending||type(r)!=="O"||!encounter(r)||!Array.isArray(r.previous))return false;
  const [x,y]=r.previous;
  if(Math.abs(x-r.x)+Math.abs(y-r.y)!==1||cell(x,y,r)==="#"||!r.visited.includes(key(x,y)))return false;
  r.x=x;r.y=y;r.previous=null;r.message="Вы отступили. Страж тайника остался на месте.";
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
  return typeof t==="string"&&usable()&&active()&&!run().pending&&token()===t&&mob()[0]===name;
 }
 function fight(){const r=run(),t=token();return !!t&&canFight(t,mob(r)[0])&&startLocationBattle(mob(r)[0],t)}
 function mark(t,e){
  if(typeof t!=="string"||!active()||run().pending||token()!==t||!e||e.location!=="caves"||e.name!==mob()[0]||e.isElite||e.isBoss)return false;
  const r=run();r.pending=t;e.expeditionEncounter=t;
  dungeonEnemyStrength(e,r.floor,type(r)==="B",type(r)==="O");e.name=mob(r)[1];
  return true;
 }
 function result(e,won){
  const r=run();
  if(typeof won!=="boolean"||!active()||!r.pending||e?.expeditionEncounter!==r.pending||r.pending!==token()||e.location!=="caves"||e.name!==mob(r)[1])return false;
  r.pending=null;r.attempt++;
  if(!won){r.status="lost";r.loot={};r.recipe=null;r.message="Поход окончен: найденная добыча утрачена.";opened=true;return true}
  r.cleared.push(at(r));
  if(type(r)==="B"){
   r.bossWon=true;r.recipe=r.target||null;r.message=r.recipe?"Страж повержен! Найден чертёж. Вынесите добычу живым.":"Страж повержен! Можно выйти с добычей.";
  }else if(type(r)==="O"){
   findCache(r);r.message="Страж тайника повержен. "+r.message;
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
   return '<section class="locationGuide expeditionPanel" aria-label="'+title+'"><header>'+title+'</header><p>Три этажа, три обязательных боя, до двух необязательных стражей тайников. Находки меняются каждый поход. Поход завершается при гибели или выходе; добыча сохраняется только при живом выходе. Естественное лечение в походе не действует.</p>'+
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
  const actions=encounter()?button("Вступить в бой","fight()",blocked)+(type()==="O"?button("Отступить на предыдущую клетку","retreat()",blocked):""):type()==="X"?button("Спуститься ниже","down()",blocked):"";
  return '<section class="locationGuide expeditionPanel mineAdventure" aria-label="'+title+'"><header>'+title+'</header><div class="mineFloors">'+floors.map((f,i)=>'<div class="'+(i===r.floor?"current":"")+'"><b>'+(i+1)+'. '+f.name+'</b><small>'+(i===r.floor?'Текущий этаж':i<r.floor?'Пройден':'Не открыт')+'</small></div>').join("")+'</div><div class="mineMap floor'+r.floor+'" style="--mineCols:'+map[0].length+'"><div class="mineGrid">'+tiles+'</div><p>● Герой · 🔥 Пройдено · Серые клетки — неизвестно</p></div><div class="expeditionContent"><h3>'+floor.name+'</h3><p>'+floor.desc+'</p><p aria-live="polite">'+esc(r.message)+'</p>'+
   '<div class="mineDirections">'+directions.map(([dx,dy,label])=>button(label,"move("+dx+","+dy+")",blocked||encounter()||cell(r.x+dx,r.y+dy)==="#")).join("")+'</div>'+actions+
   '<h4>Сумка похода</h4>'+(r.target?'<small>Цель: '+esc(dungeonWeapon(r.target).name)+'</small>':'')+'<p>'+ (Object.entries(r.loot).filter(([,n])=>n>0).map(([id,n])=>esc(lootNames[id])+" ×"+n).join(" · ")||"Пока пусто")+'</p>'+potions+(ownPotions?'<h4>Зелья из рюкзака</h4>'+ownPotions:'')+
   (r.recipe?'<p><b>Чертёж: '+esc(dungeonWeapon(r.recipe).name)+'</b></p>':'')+
   '<p class="mineDanger">При гибели найденное пропадёт. Выход завершает поход и сохраняет добычу.</p>'+button("Выйти с добычей","extract()",blocked||!!r.pending)+'</div></section>';
 }
 return {open,leave,start,move,retreat,down,fight,canFight,mark,result,drink,extract,entry,html,firstDone,active};
})();
