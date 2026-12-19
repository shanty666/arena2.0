"use strict";
function renderInv() {
  var list = document.getElementById("invList");
  list.innerHTML = "";
  if (!player.inventory || player.inventory.length === 0) { list.innerHTML = "<p style='color:#725333'>Пусто.</p>"; return; }
  player.inventory.forEach(function(inst, idx) {
    var d = getTemplate(inst.id);
    if (!d) return;
    var reqCheck = checkRequirements(d);
    var div = document.createElement("div");
    div.className = "item" + (reqCheck.ok ? "" : " locked");
    var reqHtml = ""; div.dataset.index=idx;
    div.dataset.kind=isWeapon(d)?'arms':(['earring','ring1','ring2','amulet'].includes(d.slot)?'jewels':'armor');
    div.dataset.name=d.name;
    if (d.req) reqHtml = reqCheck.ok ? "<div class='req-ok'>✓ Требования: " + reqText(d) + "</div>" : "<div class='req-fail'>✗ Нужно: " + reqCheck.missing.join(", ") + "</div>";
    var extra = d.slot === "weapon" ? ("Урон " + d.dmgMin + "-" + d.dmgMax + " · Прочность " + d.dur + (d.twoHand ? " · 2Р" : "")) : bonusText(d.bonus);
    if (isWeapon(d)) extra += " · " + weaponNote(d);
    var slotName = SLOT_NAMES[d.slot];
    if (d.slot === "ring1" || d.slot === "ring2") slotName = "💍 Кольцо";
    var upg = inst.upg || 0;
    var craftLv = inst.craft || 0;
    var upgTag = upg > 0 ? " <span class='upg'>+" + upg + "</span>" : "";
    var craftTag = (d.slot !== "weapon" && craftLv > 0) ? " <span class='upg'>[Крафт +" + craftLv + "/3]</span>" : "";
    div.innerHTML = "<div><b>" + d.name + "</b>" + upgTag + craftTag + "<div class='meta'>" + slotName + " · " + extra + "</div>" + reqHtml + "</div><div><button onclick='equipItem(" + idx + ")'" + (reqCheck.ok ? "" : " disabled") + ">" + (isWeapon(d) ? "В правую" : "Надеть") + "</button> " + (isWeapon(d) && !d.twoHand ? "<button onclick='equipItem(" + idx + ",true)'>В левую</button> " : "") + "<button onclick='sellItem(" + idx + ")'>Продать</button></div>";
    div.insertAdjacentHTML("afterbegin",gearImage(d));
    list.appendChild(div);
  });
}
function equipItem(idx, left) {

  var inst = player.inventory[idx];
  if (!inst) return;
  var d = getTemplate(inst.id);
  if (!d) return;
  var reqCheck = checkRequirements(d);
  if (!reqCheck.ok) { alert("Не хватает характеристик: " + reqCheck.missing.join(", ")); return; }
  if (!player.equipment) player.equipment = {};
  var eq = player.equipment;
  var right = eq.weapon && getTemplate(eq.weapon.id);
  if (left && (!isWeapon(d) || d.twoHand || !right || right.twoHand)) {
    return alert("Сначала возьми одноручное оружие в правую руку.");
  }
  if (d.slot === "shield" && right && right.twoHand) return alert("Сначала сними двуручное оружие.");
  if (d.twoHand && eq.shield) return alert("Сначала освободи левую руку.");
  if (!player.materials) player.materials = { t1: 0, t2: 0, t3: 0 };
  var targetSlot = left ? "shield" : d.slot;
  if (targetSlot === "ring1" && player.equipment["ring1"] && !player.equipment["ring2"]) targetSlot = "ring2";
  var old = player.equipment[targetSlot];
  if (old) player.inventory.push(old);
  player.equipment[targetSlot] = inst;
  player.inventory.splice(idx, 1);
  resetHandSelection();
  recalcMaxHp(); save();
  renderInv(); renderEquip(); renderHome();
}
function sellItem(idx) {
  var inst = player.inventory[idx];
  if (!inst) return;
  var d = getTemplate(inst.id);
  if (!d) return;
  player.money += Math.floor(d.price / 2);
  player.inventory.splice(idx, 1);
  save(); renderInv(); renderHome(); renderShop();
}
function renderEquip() {
  var list = document.getElementById("equipList");
  list.innerHTML = "";
  if (!player.equipment) player.equipment = {};
  SLOTS.forEach(function(s) {
    var inst = player.equipment[s];
    var d = inst ? getTemplate(inst.id) : null;
    var div = document.createElement("div");
    div.className = "item"; div.dataset.slot=s;
    var content = "<div><b>" + handLabel(s,d) + "</b>";
    if (d && inst) {
      var maxDur = getMaxDurability(d);
      var curDur = inst.dur !== undefined ? inst.dur : maxDur;
      var lv = inst.upg || 0;
      var broken = curDur <= 0;
      var extra = d.slot === "weapon" ? ("Урон " + d.dmgMin + "-" + d.dmgMax + (d.twoHand ? " · <span class='twohand-tag'>2Р</span>" : "")) : bonusText(d.bonus);
      var craftLv2 = inst.craft || 0;
      var upgTag = lv > 0 ? " <span class='upg'>+" + lv + "</span>" : "";
      var craftTag2 = (s !== "weapon" && craftLv2 > 0) ? " <span class='upg'>[Крафт +" + craftLv2 + "/3]</span>" : "";
      content += "<div class='meta'><span>" + d.name + "</span>" + upgTag + craftTag2 + " — " + extra + "<br><span class='dur " + durColor(curDur, maxDur) + "'>" + (broken ? "💔 СЛОМАНО" : "Прочность: " + curDur + "/" + maxDur) + "</span></div>";
      content += "</div><div><button onclick='unequip(\"" + s + "\")'>Снять</button> " + (lv < 5 && d.slot !== "shield" ? "<button onclick='tryUpgrade(\"" + s + "\",false)'>⚒️ Заточить</button> <button onclick='tryUpgrade(\"" + s + "\",true)' style='background:#eed7a9;border-color:#16604d'>🛡 С защитой</button>" : "") + "</div>";
    } else content += "<div class='meta'>пусто</div></div><div></div>";
    div.innerHTML = content;
    div.insertAdjacentHTML("afterbegin",gearImage(d || {slot:s}));
    div.classList.toggle("vacant",!inst);
    div.setAttribute("role","button");
    div.setAttribute("aria-label",div.innerText || div.textContent);
    list.appendChild(div);
  });
}
function resetHandSelection() {
  if (!enemy) return;
  attackZones = []; blockZones = [];
  renderCenter(); updateFightBtn();
}
function unequip(slot) {

  var inst = player.equipment[slot];
  if (!inst) return;
  player.inventory.push(inst);
  player.equipment[slot] = null;
  if (slot === "weapon" && player.equipment.shield && isWeapon(getTemplate(player.equipment.shield.id))) {
    player.equipment.weapon = player.equipment.shield;
    player.equipment.shield = null;
  }
  resetHandSelection();
  recalcMaxHp(); save();
  renderInv(); renderEquip(); renderHome();
}
function recalcMaxHp() {
  var b = getEquipBonus();
  var newMax = 20 + player.end * 6 + (b.hpFlat || 0);
  if (player.maxHp !== newMax) {
    var ratio = player.hp / player.maxHp;
    player.maxHp = newMax;
    player.hp = Math.max(1, Math.min(player.maxHp, Math.floor(newMax * ratio)));
  }
}

function buyItem(id) {
  var d = getTemplate(id);
  if (!d || player.money < d.price) return;
  if (!checkMinLevel(d)) { alert("Нужен " + d.minLvl + " уровень!"); return; }
  var reqCheck = checkRequirements(d);
  if (!reqCheck.ok) { alert("Не хватает характеристик: " + reqCheck.missing.join(", ")); return; }
  if (d.slot === "shield") {
    var wInst = getEquippedWeapon();
    var wT = wInst ? getTemplate(wInst.id) : null;
    if (wT && wT.twoHand) { alert("Нельзя надеть щит с двуручным оружием! Сними оружие или замени на одноручное."); return; }
  }
  var slotName = SLOT_NAMES[d.slot];
  if (d.slot === "ring1" || d.slot === "ring2") slotName = "кольцо";
  if (!confirm("Купить «" + d.name + "» (" + slotName + ") за " + d.price + " монет?")) return;
  player.money -= d.price;
  if (!player.inventory) player.inventory = [];
  var inst = makeItemInstance(id);
  if (!inst) return;
  player.inventory.push(inst);
  ensureFields();
  player.questProgress.buys = (player.questProgress.buys || 0) + 1;
  player.dailyProgress.purchases = (player.dailyProgress.purchases || 0) + 1;
  alert("✅ «" + d.name + "» куплен!");
  save(); renderShop(); renderHome();
}
function buyPotion(id) {
  var p = POTIONS.find(function(x) { return x.id === id; });
  if (!p || player.money < p.price || player.level < p.minLvl) return;
  if (!confirm("Купить «" + p.name + "» за " + p.price + " монет?")) return;
  player.money -= p.price;
  if (!player.potions) player.potions = {};
  player.potions[id] = (player.potions[id] || 0) + 1;
  player.dailyProgress.purchases = (player.dailyProgress.purchases || 0) + 1;
  alert("✅ «" + p.name + "» куплено!");
  save(); renderShop(); renderHome();
}
function usePotion(id,approved=false) {
  if (enemy !== null&&!approved) { alert("Зелья нельзя использовать в бою!"); return; }
  var p = POTIONS.find(function(x) { return x.id === id; });
  if (!p || !player.potions || !player.potions[id] || player.potions[id] <= 0) return;
  player.potions[id]--;
  var healed = Math.min(p.heal, player.maxHp - player.hp);
  player.hp = Math.min(player.maxHp, player.hp + p.heal);
  addLog("<span class='heal'>🧪 «" + p.name + "»: +" + healed + " HP.</span>", "heal");
  player.dailyProgress.heals = (player.dailyProgress.heals || 0) + 1;
  save(); renderHome(); renderBattleScreen();
}

