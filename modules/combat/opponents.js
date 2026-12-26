"use strict";
/* === АВАТАРЫ === */
// IDs 0–11 remain reserved for old saves and NPC portraits.
var MALE_AVATARS=[12,13,14], FEMALE_AVATARS=[15,16,17];
function isHeroAvatar(id){return MALE_AVATARS.includes(id)||FEMALE_AVATARS.includes(id);}
function heroStage(eq={}){return eq.chest&&eq.shield?2:eq.weapon||eq.chest?1:0;}
function avatarAsset(id,suffix){return 'url('+new URL('assets/avatars/'+id+'-'+suffix+'.webp',document.baseURI).href+')';}
function heroArt(id,eq){
  return isHeroAvatar(id)?avatarAsset(id,heroStage(eq)):'';
}
function heroStyle(id,eq){
  const art=heroArt(id,eq);
  return art?'--hero-art:'+art+';--hero-face:'+avatarAsset(id,'face')+';':'';
}
function heroChoices(ids,current,action){
  return ids.map((id,i)=>"<button type='button' aria-label='Образ "+(i+1)+"' aria-pressed='"+(id===current)+"' onclick='"+action+"("+id+")'>"+
    portrait(id)+"</button>").join("");
}
function portrait(i){
  if(isHeroAvatar(i))return "<span class='picture heroFace' style='"+heroStyle(i)+"'></span>";
  var y=[30,64,98.8][Math.floor(i/4)];
  return "<span class='picture' style='background-position:"+((i%4)*100/3)+"% "+y+"%'></span>";
}
function getPlayerAvatar(){
  const id=player.avatarUrl;
  return Number.isInteger(id)&&id>=0&&id<=17?id:player.gender==='Ж'?4:0;
}
function getBotAvatar(name,gender){
  if(/волк/i.test(name)) return 10;
  if(/скелет|мертв|зомби/i.test(name)) return 11;
  return gender==="Ж"?6:8+(name.length%2);
}
function gearImage(t){
  const art=typeof ITEM_ICON_INDEX!=="undefined"&&ITEM_ICON_INDEX.get(t.sourceId||t.id);
  if(art){
    const {sheet,cols,rows,i}=art;
    return "<span class='gear" +(t.dungeonRecipe?" dungeonGear":"")+"' style='background-image:url(assets/items/"+sheet+".webp);background-size:"+(cols*100)+"% "+(rows*100)+"%;background-position:"+(cols>1?i%cols*100/(cols-1):0)+"% "+(rows>1?Math.floor(i/cols)*100/(rows-1):0)+"%'></span>";
  }
  var n=({knives:0,swords:1,axes:2,clubs:3,shield:4,head:5,chest:6,belt:7,legs:8,wrists:9,bracers:10,greaves:11,ring1:12,ring2:12,earring:13,amulet:13,potion:14,scroll:15,weapon:1})[t.slot==="weapon"&&t.type?t.type:t.slot];
  return "<span class='gear' style='background-position:"+(n%4*100/3)+"% "+(Math.floor(n/4)*100/3)+"%'></span>";
}
/* === PVP-ПРОТИВНИК === */
var PVP_NAMES = [
  "Тень_Арены", "Мечник77", "Кровавый_Лорд", "Гладиатор_X", "Ночной_Клинок",
  "Стальной_Волк", "Хитрый_Лис", "Бешеный_Топор", "Странник_Дорог",
  "Охотник_Теней", "Ветеран_Битв", "Молодой_Лев", "Седой_Волк", "Ловчий"
];

function makePvPEnemy() {
  const bot = matchOpponent(player);
  if(bot) bot.isHigherLevel = false;
  return bot;
}

function makeEnemy(storyTarget=null) {
  if(currentLocation!=="arena") return locationEnemy(storyTarget);
  const mode = arena13.mode;
  const bot = mode==="practice" || mode==="fists"
    ? matchOpponent(player,"equal")
    : generateBot({level:player.level,ap:player.ap??0});
  if(bot) bot.location = "arena";
  return bot;
}

// Локация задаёт сложность; звери растут с уровнем героя, не с его экипировкой или апами. Боссы фиксированы.
function locationEnemy(storyTarget=null) {
  const loc = LOCATIONS.find(l=>l.id===currentLocation);
  const boss = getBossConfig(loc.id);
  const chosen=!boss&&loc.enemies.includes(storyTarget)?storyTarget:null;
  const elite = !boss && !chosen && Math.random()<ELITE_CHANCE;
  const names = elite ? ELITE_NAMES[loc.id] : loc.enemies;
  const name = boss ? boss.name : chosen||names[Math.floor(Math.random()*names.length)];
  const style = {forest:"Берсерк",caves:"Уворотчик",graveyard:"Критовик",
    castle:"Танк",office:"Берсерк"}[loc.id];
  const level = boss ? loc.minLevel : Math.max(loc.minLevel, player.level);
  const stats = botStats(level,0,style);
  const factor = boss ? boss.levelMult : loc.statMult;
  for(const key of STAT_KEYS) stats[key]=Math.max(1,Math.round(stats[key]*factor));
  const bot = assembleBot(level,0,style,stats,level?"full":"bare",0,name,()=>0);
  if(elite){
    bot.hp=bot.maxHp=Math.floor(bot.maxHp*ELITE_HP_MULT);
    bot.dmgMin=Math.max(1,Math.round(bot.dmgMin*ELITE_DMG_MULT));
    bot.dmgMax=Math.max(2,Math.round(bot.dmgMax*ELITE_DMG_MULT));
  }
  if(boss) bot.bossEquipment=bot.equipMap;
  return Object.assign(bot,{location:loc.id,archetype:style,isElite:elite,isBoss:!!boss});
}
function makeBossEnemy() {
  return getBossConfig(currentLocation) ? locationEnemy() : null;
}
