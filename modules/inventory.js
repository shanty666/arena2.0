"use strict";
function bagTarget(d,slot){
  if(/^ring[12]$/.test(d.slot)){
    if(/^ring[12]$/.test(slot))return slot;
    return player.equipment.ring1&&!player.equipment.ring2?'ring2':'ring1';
  }
  return slot==='shield'&&isWeapon(d)&&!d.twoHand?'shield':d.slot;
}
function bagBlock(d,slot){
  const right=player.equipment.weapon&&getTemplate(player.equipment.weapon.id);
  const req=checkRequirements(d);
  if(!req.ok)return 'Нужно: '+req.missing.join(', ');
  if(slot==='shield'&&right?.twoHand)return 'Сними двуручное оружие';
  if(slot==='shield'&&isWeapon(d)&&!right)return 'Сначала возьми оружие в правую руку';
  if(d.twoHand&&player.equipment.shield)return 'Освободи левую руку';
  return '';
}
function renderInv(){
  renderHousingResources();
  renderBagSupplies();
  const list=document.getElementById('invList');
  list.replaceChildren();
  if(!player.inventory?.length){list.textContent='Пусто.';return}
  player.inventory.forEach((inst,idx)=>{
    const d=getTemplate(inst.id);
    if(!d)return;
    const div=document.createElement('div');
    div.className='item';
    Object.assign(div.dataset,{index:idx,name:d.name,kind:isWeapon(d)?'arms':(['earring','ring1','ring2','amulet'].includes(d.slot)?'jewels':'armor')});
    const mult=getInstUpgMult(inst);
    const extra=isWeapon(d)?'Урон '+Math.round(d.dmgMin*mult)+'–'+Math.round(d.dmgMax*mult)+(d.twoHand?' · 2Р':''):bonusText(d.bonus)||SLOT_NAMES[d.slot];
    const power=inst.upg||inst.craft;
    div.innerHTML=gearImage(d)+'<div class="summary"><b>'+esc(d.name)+(power?' +'+power:'')+'</b>'+
      '<div class="meta">Ур. '+(d.minLvl||1)+' · '+esc(extra)+'</div><span class="bagDur">Прочность '+(inst.dur??getMaxDurability(d))+'/'+getMaxDurability(d)+' <meter min="0" max="'+getMaxDurability(d)+'" value="'+(inst.dur??getMaxDurability(d))+'"></meter></span><small class="reason"></small></div>'+
      '<button class="quick">Надеть</button><button type="button" class="arrow" aria-expanded="false" aria-label="Подробнее: '+esc(d.name)+'">⌄</button><div class="unfold" hidden></div>';
    list.appendChild(div);
  });
}
function renderBagSupplies(){
  const potions=document.getElementById("bagPotions"),scrolls=document.getElementById("bagScrolls"),materials=document.getElementById("bagMaterials");
  if(!potions||!scrolls||!materials||!player)return;
  const ownedPotions=POTIONS.filter(p=>player.potions?.[p.id]>0);
  potions.innerHTML=ownedPotions.length?'<p>Только вне боя.</p>'+ownedPotions.map(p=>'<div class="fishRow"><div><b>'+esc(p.name)+' ×'+player.potions[p.id]+'</b><br><small>'+esc(p.desc)+'</small></div><button onclick="usePotion(\''+p.id+'\')"'+(player.hp>=player.maxHp?' disabled':'')+'>Выпить</button></div>').join(""):'<p>Зелий пока нет.</p>';
  const ownedScrolls=SCROLLS.filter(p=>player.scrolls?.[p.id]>0);
  scrolls.innerHTML=ownedScrolls.length?ownedScrolls.map(p=>'<div class="fishRow"><div><b>'+esc(p.name)+' ×'+player.scrolls[p.id]+'</b><br><small>'+esc(p.desc)+'</small></div></div>').join(""):'<p>Свитков пока нет.</p>';
  materials.innerHTML=[["t1","Грубый материал"],["t2","Редкий материал"],["t3","Легендарный остаток"]].map(([id,name])=>'<span>'+name+' <b>'+(player.materials?.[id]||0)+'</b></span>').join("");
}
function stripGear(){
  if(!guardCombatChange())return;
  if(!confirm('Снять всю экипировку в рюкзак?'))return;
  for(const slot of SLOTS){
    if(player.equipment[slot])player.inventory.push(player.equipment[slot]);
    player.equipment[slot]=null;
  }
  resetHandSelection();recalcMaxHp();save();renderInv();renderEquip();renderHome();
}
function equipItem(idx, left, slot) {
  if(!guardCombatChange())return;

  var inst = player.inventory[idx];
  if (!inst) return;
  var d = getTemplate(inst.id);
  if (!d) return;
  if (!checkMinLevel(d)) return alert("Недостаточный уровень");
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
  var targetSlot = left ? "shield" : bagTarget(d,slot);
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
  if(d.dungeonRecipe){alert("Редкое оружие штольни нельзя продать: чертёж одноразовый.");return false;}
  player.money += Math.floor(d.price / 2);
  player.inventory.splice(idx, 1);
  save(); renderInv(); renderHome(); renderShop();
}
function renderEquip() {
  var list = document.getElementById("equipList");
  list.innerHTML = "";
  if (!player.equipment) player.equipment = {};
  list.insertAdjacentHTML("afterbegin",portrait(getPlayerAvatar()));
  SLOTS.forEach(function(s) {
    var inst = player.equipment[s];
    var d = inst ? getTemplate(inst.id) : null;
    var div = document.createElement("div");
    div.className = "item"; div.dataset.slot=s; div.style.gridArea=s;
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
    div.setAttribute("aria-label",handLabel(s,d)+(d?" · "+d.name:" · пусто"));
    list.appendChild(div);
  });
}
function resetHandSelection() {
  if (!enemy) return;
  attackZones = []; blockZones = [];
  renderCenter(); updateFightBtn();
}
function unequip(slot) {
  if(!guardCombatChange())return;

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
  var newMax = 50 + (player.end + b.end) * 6 + (b.hpFlat || 0);
  if (player.maxHp !== newMax) {
    var ratio = player.maxHp > 0 ? player.hp / player.maxHp : 1;
    player.maxHp = newMax;
    player.hp = Math.max(1, Math.min(player.maxHp, Math.floor(newMax * ratio)));
  }
}

function buyItem(id) {
  var d = getTemplate(id);
  if (!d || d.dungeonRecipe || player.money < d.price) return;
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
  if(player.hp>=player.maxHp){alert("Здоровье уже полное.");return;}
  player.potions[id]--;
  var healed = Math.min(p.heal, player.maxHp - player.hp);
  var beforeHeal = player.hp;
  player.hp = Math.min(player.maxHp, player.hp + p.heal);
  if(enemy && player.hp>beforeHeal) window.pulse?.(player,"Лечение",player.hp-beforeHeal);
  addLog("<span class='heal'>🧪 «" + p.name + "»: +" + healed + " HP.</span>", "heal");
  player.dailyProgress.heals = (player.dailyProgress.heals || 0) + 1;
  save(); renderHome(); renderBattleScreen();
  if(currentTab==="bag")renderBagSupplies();
}

