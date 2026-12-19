"use strict";
function switchShopTab(tab) {
  currentShopTab = tab;
  document.querySelectorAll(".shop-tab").forEach(function(t) { t.classList.toggle("active", t.dataset.shopTab === tab); });
  renderShop();
}

function switchShopLevel(lvl) {
  currentShopLevel = lvl;
  renderShop();
}

function renderShopLevelTabs(cat) {
  var box = document.getElementById("shopLevelTabs");
  if (!box) return;
  if (cat.isPotions || cat.isScrolls || !cat.filter) { box.innerHTML = ""; return; }
  var pool = SHOP_TABLE.filter(cat.filter);
  var levelsSet = {};
  pool.forEach(function(it) { if (it.minLvl) levelsSet[it.minLvl] = true; });
  var levelList = Object.keys(levelsSet).map(Number).sort(function(a, b) { return a - b; });
  if (levelList.length === 0) { box.innerHTML = ""; return; }
  if (levelList.indexOf(currentShopLevel) < 0) currentShopLevel = levelList[0];
  var html = "";
  levelList.forEach(function(lvl) {
    var active = currentShopLevel === lvl;
    html += "<button type='button' aria-pressed='" + active + "' class='level-tab" + (active ? " active" : "") + "' onclick='switchShopLevel(" + lvl + ")'>" + lvl + " ур.</button>";
  });
  box.innerHTML = html;
}
function renderShop() {
  if(window.vendor)window.vendor();
  document.getElementById("shopMoney").textContent = player.money;
  var cat = SHOP_CATEGORIES[currentShopTab];
  var container = document.getElementById("shopContent");
  container.innerHTML = "";
  renderShopLevelTabs(cat);
  var header = document.createElement("div");
  header.innerHTML = "<div class='shop-category-title'>" + cat.title + "</div><div class='shop-category-desc'>" + cat.desc + "</div>";
  container.appendChild(header);
  if (cat.isPotions) {
    var list = document.createElement("div");
    POTIONS.forEach(function(p) {
      var locked = player.level < p.minLvl;
      var owned = (player.potions && player.potions[p.id]) || 0;
      var div = document.createElement("div");
      div.className = "item" + ((locked || player.money < p.price) ? " locked" : "");
      div.innerHTML = "<div><span style='font-size:20px'>" + p.icon + "</span> <b>" + p.name + "</b> " + (owned > 0 ? "<span class='meta'>(есть: " + owned + ")</span>" : "") + "<div class='meta'>" + p.desc + " · " + p.price + " монет · только вне боя" + (locked ? " · <span style='color:#205678'>нужен " + p.minLvl + " ур.</span>" : "") + "</div></div><div><button onclick='buyPotion(\"" + p.id + "\")'" + ((locked || player.money < p.price) ? " disabled" : "") + ">Купить</button></div>";
      div.insertAdjacentHTML("afterbegin",gearImage({slot:"potion"})); div.dataset.potion=p.id;
    list.appendChild(div);
    });
    container.appendChild(list); return;
  }
  if (cat.isScrolls) {
    var list = document.createElement("div");
    SCROLLS.forEach(function(s) {
      var owned = (player.scrolls && player.scrolls[s.id]) || 0;
      var div = document.createElement("div");
      div.className = "item" + (player.money < s.price ? " locked" : "");
      div.innerHTML = "<div><span style='font-size:20px'>" + s.icon + "</span> <b>" + s.name + "</b> " + (owned > 0 ? "<span class='meta'>(есть: " + owned + ")</span>" : "") + "<div class='meta'>" + s.desc + " · " + s.price + " монет</div></div><div><button onclick='buyScroll(\"" + s.id + "\")'" + (player.money < s.price ? " disabled" : "") + ">Купить</button></div>";
      div.insertAdjacentHTML("afterbegin",gearImage({slot:"scroll"})); div.dataset.scroll=s.id;
    list.appendChild(div);
    });
    container.appendChild(list); return;
  }
  var items = SHOP_TABLE.filter(function(d) {
    if (!cat.filter(d)) return false;
    if (d.minLvl !== currentShopLevel) return false;
    return true;
  });
  var list = document.createElement("div");
  items.forEach(function(d) {
    var reqCheck = checkRequirements(d);
    var lvlOk = checkMinLevel(d);
    var available = reqCheck.ok && lvlOk;
    var div = document.createElement("div");
    div.className = "item" + (available ? "" : " locked");
    var reqHtml = ""; div.dataset.goods=d.id;
    if (d.req) reqHtml = reqCheck.ok ? "<div class='req-ok'>✓ " + reqText(d) + "</div>" : "<div class='req-fail'>✗ Нужно: " + reqCheck.missing.join(", ") + "</div>";
    if (!lvlOk) reqHtml += "<div class='req-fail'>🔒 Требуется " + d.minLvl + " уровень</div>";
    var extra = "";
    if (d.slot === "weapon") {
  extra = "Урон " + d.dmgMin + "-" + d.dmgMax + " · Прочность " + d.dur + (d.twoHand ? " · <span class='twohand-tag'>ДВУРУЧНОЕ (1 зона блока)</span>" : "");
  extra += " · " + weaponNote(d);
  var weaponBonus = bonusText(d.bonus);
  if (weaponBonus && weaponBonus !== "—") extra += " · " + weaponBonus;
}
    else if (d.slot === "shield") {
  extra = "Прочность " + d.dur + " · <span class='shield-tag'>+1 зона блока</span>";
  var shieldBonus = bonusText(d.bonus);
  if (shieldBonus && shieldBonus !== "—") extra += " · " + shieldBonus;
}
    else extra = bonusText(d.bonus);
    var slotName = SLOT_NAMES[d.slot];
    if (d.slot === "ring1" || d.slot === "ring2") slotName = "💍 Кольцо";
    div.innerHTML = "<div><b>" + d.name + "</b><div class='meta'>" + slotName + " · " + extra + " · " + d.price + " монет</div>" + reqHtml + "</div><div><button onclick='buyItem(\"" + d.id + "\")'" + ((!available || player.money < d.price) ? " disabled" : "") + ">Купить</button></div>";
    div.insertAdjacentHTML("afterbegin",gearImage(d));
    list.appendChild(div);
  });
  container.appendChild(list);
}
function bonusText(b) {
  if (!b) return "—";
  var p = [];
  if (b.str) p.push("+" + b.str + " силы");
  if (b.agi) p.push("+" + b.agi + " ловк.");
  if (b.intu) p.push("+" + b.intu + " инту.");
  if (b.end) p.push("+" + b.end + " вын.");
  if (b.crit) p.push("+" + b.crit + "% крит");
  if (b.critDmg) p.push("+" + Math.round(b.critDmg * 100) + "% крит.урон");
  if (b.dodge) p.push("+" + b.dodge + "% уворот");
  if (b.counter) p.push("+" + b.counter + "% контрудар");
  if (b.block) p.push("+" + b.block + "% блок");
  if (b.antiCrit) p.push("+" + b.antiCrit + "% анти-крит");
  if (b.antiDodge) p.push("+" + b.antiDodge + "% анти-уворот");
  if (b.hpFlat) p.push("+" + b.hpFlat + " HP");
  return p.join(", ");
}
function reqText(item) {
  if (!item.req) return "";
  var parts = [];
  for (var stat in item.req) parts.push(STAT_NAMES[stat] + " ≥ " + item.req[stat]);
  return parts.join(", ");
}

