"use strict";
// Чертежи персонального домовладения: отдельно от боевой экипировки.
const furnitureRecipes = [
  {id:"bed",name:"Простая кровать",level:3,price:10,materials:"Сосна ×6 · берёза ×4",craft:20,bonus:10},
  {id:"table",name:"Деревянный стол",level:3,price:8,materials:"Сосна ×4 · дуб ×2",craft:10},
  {id:"chair",name:"Мягкое кресло",level:3,price:8,materials:"Берёза ×3 · шкуры ×2",craft:10,bonus:2},
  {id:"chest",name:"Дубовый сундук",level:3,price:12,materials:"Дуб ×4 · руда ×2",craft:15},
  {id:"rug",name:"Ковёр из шкур",level:3,price:10,materials:"Шкуры ×4",craft:10},
  {id:"bed2",name:"Улучшенная кровать",level:4,price:14,materials:"Берёза ×4 · дуб ×3 · шкуры ×2",craft:25,bonus:12,requires:"bed"},
  {id:"chair2",name:"Улучшенное кресло",level:4,price:12,materials:"Дуб ×3 · шкуры ×3",craft:18,bonus:3,requires:"chair"},
  {id:"bed3",name:"Роскошная кровать",level:5,price:18,materials:"Дуб ×6 · шкуры ×4",craft:35,bonus:15,requires:"bed2"},
  {id:"chair3",name:"Роскошное кресло",level:5,price:16,materials:"Дуб ×4 · шкуры ×4",craft:25,bonus:5,requires:"chair2"}
];
function learnedFurniture(p=player) {
  return Array.isArray(p?.furnitureRecipes) ? p.furnitureRecipes : [];
}
function furnitureRecipeLock(r,p=player) {
  if (!p || p.level < r.level) return "С уровня " + r.level;
  if (learnedFurniture(p).includes(r.id)) return "Изучено";
  if (r.requires && !learnedFurniture(p).includes(r.requires)) return "Нужен предыдущий чертёж";
  if (p.money < r.price) return "Не хватает серебра";
  return "";
}
function buyFurnitureRecipe(id) {
  const r = furnitureRecipes.find(x=>x.id===id);
  if (!player || enemy !== null || exchanges.active || currentTab !== "carpenter" || !r || furnitureRecipeLock(r)) return false;
  if (!confirm("Изучить рецепт «"+r.name+"» за "+r.price+" серебра?")) return false;
  player.money -= r.price;
  player.furnitureRecipes = [...learnedFurniture(), r.id];
  save();
  renderCarpenter();
  return true;
}
function renderCarpenter() {
  const list = document.getElementById("carpenterRecipes");
  document.getElementById("carpenterMoney").textContent=player.money+" серебра";
  document.getElementById("carpenterKnown").textContent=learnedFurniture().length+" / "+furnitureRecipes.length;
  list.innerHTML=furnitureRecipes.map(r=>{
    const locked=furnitureRecipeLock(r), owned=locked==="Изучено";
    return '<article class="recipeCard'+(owned?' learned':'')+'"><h3>'+r.name+'</h3><small>Уровень '+r.level+(r.requires?' · улучшение':'')+'</small><p>'+r.materials+'</p><p>Чертёж: <b>'+r.price+' серебра</b></p><p>Изготовление: <b>'+r.craft+' серебра</b></p><p class="furnitureEffect">'+(r.bonus?'Будущая мебель: −'+r.bonus+'% времени восстановления HP':'Украшение дома')+'</p><button type="button" data-recipe="'+r.id+'" onclick="buyFurnitureRecipe(\''+r.id+'\')" '+(locked?'disabled':'')+'>'+ (locked||('Изучить · '+r.price+' серебра'))+'</button></article>';
  }).join("");
}
