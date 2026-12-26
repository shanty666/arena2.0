"use strict";
// 6 established one-handed profile paths, 5 tiers; no changes to the store or random drop pool.
const dungeonProfiles=[
 ["Танк","Булава глубин",["w_bulava_zlodeya","w_bulava_zlodeya2","w_dubina_gladiatora","w_dubina_golema","bb_5_0_m"]],
 ["Берсерк","Секира обвала",["w_sekira_bezumca","bb_2_5_s","w_sekira_aristokrata","w_sekira_monstra","w_sekira_voenachalnika"]],
 ["Уворотчик","Кинжал эха",["w_kinjal_demona","w_kinjal_geroya","w_zhalo_puteshestvennika","w_kinjal_varvara","w_zhalo_strannika"]],
 ["Критовик","Меч чёрного камня",["w_mech_prohodimca","w_klinok_zlodeya","w_mech_voitelya","w_klinok_ubiicy","pilot_swords_2"]],
 ["Ловкач","Нож сумрака",["w_nozh_starca","w_ostrie_predka","w_nozh_podzemelya","w_kinjal_lazutchika","w_ostrie_starca"]],
 ["Универсал","Клинок шахтёра",["bb_1_3_s","bb_2_3_s","bb_3_3_s","bb_4_3_s","pilot_swords_5"]]
];
const dungeonWeaponRecipes=dungeonProfiles.flatMap(([profile,name,ids],i)=>ids.map((sourceId,j)=>{
 const base=SHOP_TABLE.find(t=>t.id===sourceId),level=j+1;
 // Combat rolls use integer limits. Round the sum first, distributing error between bounds.
 const dmgMin=Math.round(base.dmgMin*1.15),dmgMax=Math.round((base.dmgMin+base.dmgMax)*1.15)-dmgMin;
 const id="mine_weapon_"+i+"_"+level,fee=Math.ceil(base.price*.25);
 return {...base,id,name:(sourceId==="bb_2_5_s"?"Клинок обвала":name)+" "+["I","II","III","IV","V"][j],sourceId,level,profile,dungeonRecipe:true,
  group:"Подземелье",dmgMin,dmgMax,price:Math.ceil(base.price*1.15),fee,ore:level+1,material:level};
}));
function dungeonWeapon(id){return dungeonWeaponRecipes.find(r=>r.id===id)||null}
function dungeonKnown(p=player){return Array.isArray(p?.dungeonRecipes)?p.dungeonRecipes:[]}
function dungeonCrafted(p=player){return Array.isArray(p?.dungeonCrafted)?p.dungeonCrafted:[]}
function dungeonRecipeTargets(p=player){return dungeonWeaponRecipes.filter(r=>r.level<=Math.min(5,p.level)&&!dungeonKnown(p).includes(r.id))}
function dungeonBaseIndex(r,p=player){
 return p.inventory.findIndex(i=>i.id===r.sourceId&&!i.upg&&!i.craft&&i.dur===getMaxDurability(getTemplate(i.id)));
}
function dungeonCraftLock(r,p=player){
 if(!r||!p||p.level<r.level)return "Недостаточный уровень";
 if(!dungeonKnown(p).includes(r.id))return "Чертёж не найден";
 if(dungeonCrafted(p).includes(r.id))return "Уже изготовлено";
 if(dungeonBaseIndex(r,p)<0)return "Нужен целый незаточенный образец в рюкзаке";
 if(housingAmount("ore",p)<r.ore||(p.materials?.t1||0)<r.material)return "Не хватает материалов";
 if(p.money<r.fee)return "Не хватает серебра";
 return "";
}
function craftDungeonWeapon(id){
 const r=dungeonWeapon(id);
 if(!player||currentTab!=="forge"||!guardCombatChange()||dungeonCraftLock(r))return false;
 if(!confirm("Перековать "+getTemplate(r.sourceId).name+" в «"+r.name+"»? Обычный предмет, "+r.fee+" серебра и материалы будут израсходованы."))return false;
 const index=dungeonBaseIndex(r);
 if(index<0||dungeonCraftLock(r))return false;
 player.inventory.splice(index,1,makeItemInstance(r.id));
 player.money-=r.fee;player.materials.t1-=r.material;addHousingResource("ore",-r.ore);
 player.dungeonCrafted=[...dungeonCrafted(),id];
 save();renderForge();renderHome();return true;
}
function renderDungeonRecipes(){
 const el=document.getElementById("dungeonForgeRecipes");if(!el)return;
 const known=dungeonKnown();
 el.innerHTML='<details '+(known.length?'open':'')+'><summary>Чертежи подземелья · '+known.length+' / '+dungeonWeaponRecipes.length+'</summary>'+
  '<p>Борислав перекует обычное профильное оружие по добытому у финального стража чертежу. Требуется целый незаточенный образец того же уровня, руда, грубый материал и серебро.</p>'+
  (known.length?'<div class="dungeonRecipeGrid">'+dungeonWeaponRecipes.filter(r=>known.includes(r.id)).map(r=>{
   const base=getTemplate(r.sourceId),lock=dungeonCraftLock(r);
   return '<article>'+gearImage(r)+' <b>'+esc(r.name)+'</b><p>'+r.profile+' · ур. '+r.level+'</p><p>Урон '+base.dmgMin+'–'+base.dmgMax+' → <b>'+r.dmgMin+'–'+r.dmgMax+'</b></p><p>'+esc(base.name)+' · руда '+housingAmount("ore")+'/'+r.ore+' · грубый материал '+(player.materials.t1||0)+'/'+r.material+' · '+r.fee+' серебра</p><button data-dungeon-craft="'+r.id+'" onclick="craftDungeonWeapon(\''+r.id+'\')" '+(lock?'disabled':'')+'>'+(lock||"Перековать оружие")+'</button></article>'
  }).join("")+'</div>':'<p>Пока нет чертежей. Их можно вынести живым из Заброшенной штольни.</p>')+'</details>';
}
