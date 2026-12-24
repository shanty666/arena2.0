"use strict";
// Чертежи персонального домовладения: отдельно от боевой экипировки.
const furnitureRecipes = [
 {id:"bed",slot:"bed",name:"Простая кровать",level:3,price:10,materials:{pine:6,birch:4},craft:20,bonus:10},
 {id:"table",slot:"table",name:"Деревянный стол",level:3,price:8,materials:{pine:4,oak:2},craft:10},
 {id:"chair",slot:"chair",name:"Мягкое кресло",level:3,price:8,materials:{birch:3,hide:2},craft:10,bonus:2},
 {id:"chest",slot:"chest",name:"Дубовый сундук",level:3,price:12,materials:{oak:4,ore:2},craft:15},
 {id:"rug",slot:"rug",name:"Ковёр из шкур",level:3,price:10,materials:{hide:4},craft:10},
 {id:"bed2",slot:"bed",name:"Улучшенная кровать",level:4,price:14,materials:{birch:4,oak:3,hide:2},craft:25,bonus:12,requires:"bed"},
 {id:"chair2",slot:"chair",name:"Улучшенное кресло",level:4,price:12,materials:{oak:3,hide:3},craft:18,bonus:3,requires:"chair"},
 {id:"bed3",slot:"bed",name:"Роскошная кровать",level:5,price:18,materials:{oak:6,hide:4},craft:35,bonus:15,requires:"bed2"},
 {id:"chair3",slot:"chair",name:"Роскошное кресло",level:5,price:16,materials:{oak:4,hide:4},craft:25,bonus:5,requires:"chair2"}
];
const trophyRecipes=Object.entries(trophySpecies).map(([species,name])=>({
 id:"trophy_"+species,slot:"trophy_"+species,name:"Трофей "+name,level:3,price:10,materials:{["fang_"+species]:10,hide:1},craft:5,trophy:species
}));
function allFurnitureRecipes(){return furnitureRecipes.concat(trophyRecipes);}
function learnedFurniture(p=player){
 return Array.isArray(p?.furnitureRecipes)?p.furnitureRecipes:[];
}
function furnitureRecipeLock(r,p=player){
 if(!p||p.level<r.level)return "С уровня "+r.level;
 if(learnedFurniture(p).includes(r.id))return "Изучено";
 if(r.requires&&!learnedFurniture(p).includes(r.requires))return "Нужен предыдущий чертёж";
 if(r.trophy&&housingAmount("fang_"+r.trophy,p)<10)return "Нужно 10 клыков";
 if(p.money<r.price)return "Не хватает серебра";
 return "";
}
function buyFurnitureRecipe(id){
 const r=allFurnitureRecipes().find(x=>x.id===id);
 if(!player||enemy!==null||exchanges.active||currentTab!=="carpenter"||!r||furnitureRecipeLock(r))return false;
 if(!confirm("Изучить рецепт «"+r.name+"» за "+r.price+" серебра?"))return false;
 player.money-=r.price;
 player.furnitureRecipes=[...learnedFurniture(),r.id];
 save();renderCarpenter();return true;
}
function furnitureCraftLock(r,p=player){
 if(!p||p.level<r.level)return "С уровня "+r.level;
 if(!learnedFurniture(p).includes(r.id))return "Сначала изучи чертёж";
 if(!ownsHouse(p))return "Сначала купи дом";
 const old=currentFurniture(r.slot,p);
 if(old?.id===r.id)return "Уже изготовлено";
 if(r.requires?old?.id!==r.requires:!!old)return r.requires?"Нужна предыдущая мебель":"Уже есть улучшенная вещь";
 if(Object.entries(r.materials).some(([id,n])=>housingAmount(id,p)<n))return "Не хватает ресурсов";
 if(p.money<r.craft)return "Не хватает серебра";
 return "";
}
function craftFurniture(id){
 const r=allFurnitureRecipes().find(x=>x.id===id);
 if(!player||enemy!==null||exchanges.active||currentTab!=="carpenter"||!r||furnitureCraftLock(r))return false;
 if(!confirm("Изготовить «"+r.name+"» за "+r.craft+" серебра и указанные материалы?"))return false;
 resetHousingRegen();
 for(const [key,n] of Object.entries(r.materials))addHousingResource(key,-n);
 player.money-=r.craft;
 player.homeFurniture={...player.homeFurniture,[r.slot]:r.id};
 save();renderCarpenter();return true;
}
function recipeCard(r){
 const locked=furnitureRecipeLock(r),owned=locked==="Изучено",craftLock=furnitureCraftLock(r);
 const materials=Object.entries(r.materials).map(([id,n])=>'<span class="'+(housingAmount(id)>=n?"enough":"missing")+'">'+housingResources[id]+' '+housingAmount(id)+'/'+n+'</span>').join(" · ");
 return '<article class="recipeCard'+(owned?' learned':'')+'"><h3>'+r.name+'</h3><small>Уровень '+r.level+(r.requires?' · улучшение':'')+'</small><p>'+materials+'</p><p>Чертёж: <b>'+r.price+' серебра</b></p><p>Изготовление: <b>'+r.craft+' серебра</b></p><p class="furnitureEffect">'+(r.bonus?'−'+r.bonus+'% времени восстановления HP после установки':'Украшение дома')+'</p>'+
 '<button type="button" data-recipe="'+r.id+'" onclick="buyFurnitureRecipe(\''+r.id+'\')" '+(locked?'disabled':'')+'>'+(locked||('Изучить · '+r.price+' серебра'))+'</button>'+
 '<button type="button" data-craft="'+r.id+'" onclick="craftFurniture(\''+r.id+'\')" '+(craftLock?'disabled':'')+'>'+(craftLock||('Изготовить · '+r.craft+' серебра'))+'</button></article>';
}
function renderCarpenter(){
 document.getElementById("carpenterMoney").textContent=player.money+" серебра";
 document.getElementById("carpenterKnown").textContent=learnedFurniture().filter(id=>furnitureRecipes.some(r=>r.id===id)).length+" / "+furnitureRecipes.length;
 document.getElementById("carpenterResources").innerHTML=housingResourceChips();
 document.getElementById("carpenterRecipes").innerHTML=furnitureRecipes.map(recipeCard).join("");
 document.getElementById("trophyRecipes").innerHTML=trophyRecipes.map(recipeCard).join("");
}
