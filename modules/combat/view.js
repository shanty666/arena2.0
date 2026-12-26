"use strict";
function maxAttackZones() { return weaponHands(player).length; }

function pickAttack(z) {
  var i = attackZones.indexOf(z);
  if (i >= 0) attackZones.splice(i, 1);
  else if (attackZones.length < maxAttackZones()) attackZones.push(z);
  renderCenter();
  updateFightBtn();save();
}
function toggleBlockZone(z) {
  var i = blockZones.indexOf(z);
  if (i >= 0) blockZones.splice(i, 1);
  else if (blockZones.length < maxBlockZones()) blockZones.push(z);
  renderCenter();
  updateFightBtn();save();
}
function updateFightBtn() {
  if(exchanges.active)return exchanges.paint();
  document.getElementById("fightBtn").disabled = !(
    attackZones.length === maxAttackZones() &&
    blockZones.length === maxBlockZones()
  );
}
// Player-facing guide: descriptive difficulty, actual enemy examples and possible loot.
function locationGuide(loc){
  const info={
    forest:["Лес · сравнительно лёгкий","Берсерки"],
    caves:["Пещеры · средняя сложность","Уворотчики"],
    graveyard:["Кладбище · высокая сложность","Критовики"],
    office:["Директор · босс","Берсерк, сильные удары"],
    castle:["Король Замка · босс","Танк, прочная защита и выносливость"]
  }[loc.id];
  if(!info)return "";
  const boss=getBossConfig(loc.id);
  const maxGear=Math.max(...SHOP_TABLE.map(item=>item.minLvl||0));
  const first=Math.max(1,loc.minLevel),last=Math.min(maxGear,boss?loc.minLevel+1:maxGear);
  const gear=first<=last?"экипировка своего уровня (ур. "+(first===last?first:first+"–"+last)+")":"экипировка этого уровня пока отсутствует";
  const enemies=boss?"Уровень "+loc.minLevel+" · "+info[1]+". Повторный вызов через "+(boss.cooldownMs/3600000)+" ч после победы.":info[1]+": "+loc.enemies.slice(0,3).join(", ")+". Элита — "+(ELITE_NAMES[loc.id]||[]).slice(0,2).join(", ")+".";
  const loot=(boss?"Легендарный остаток":locationAllowsT2(loc.id)?"Грубый и редкий материалы":"Грубый материал")+"; серебро; "+gear+"."+(loc.id==="forest"?" Со зверей также шкуры и клыки.":"");
  return '<aside class="locationGuide" aria-label="Сведения о локации"><header>'+esc(info[0])+'</header><p><b>Кто ждёт: </b>'+esc(enemies)+'</p><p><b>Возможная добыча: </b>'+esc(loot)+'</p>'+ (['forest','caves'].includes(loc.id)?'<p><b>Мирный сбор с уровня 3:</b> '+(loc.id==='forest'?'сосна, берёза, дуб':'руда и камень')+'</p><button type="button" '+(player.level<3?'disabled':'onclick="switchTab(\''+(loc.id==='forest'?'lumber':'mine')+'\')"')+'>'+(loc.id==='forest'?'Лесозаготовки':'Безопасная шахта')+'</button>':'')+(loc.id==='caves'&&typeof expedition!=='undefined'?expedition.entry():'')+'</aside>';
}
function renderLocationTabs() {
  var box = document.getElementById("locationTabs");
  if (!box) return;
  var html = "";
  box.classList.toggle('outside',currentLocation!=='arena');
  if(typeof expedition!=="undefined"&&expedition.active()&&!enemy){box.innerHTML=expedition.html();return;}
  if(currentLocation==='arena'){if(enemy)box.innerHTML='';return}
  const locations=LOCATIONS.filter(l=>l.id!=='arena');
  function card(loc){
    const locked=player.level<loc.minLevel, active=currentLocation===loc.id;
    const scene=LOCATIONS.indexOf(loc), tip=loc.isBoss?"Фиксированный уровень · повторный бой после восстановления доступа.":"Обычные и элитные противники твоего уровня.";
    return '<div class="locationRow"><article class="locationCard'+(active?' selected':'')+'"><div class="locationArt" style="--scene-x:'+(scene%2*100)+'%;--scene-y:'+(Math.floor(scene/2)*100/3)+'%"></div><div class="locationText"><h4>'+loc.name+'</h4><small>С уровня '+loc.minLevel+'</small><p>'+tip+'</p><button class="shop-tab'+(active?' active':'')+'" aria-pressed="'+active+'" '+(locked?'disabled':'onclick="switchLocation(\''+loc.id+'\')"')+'>'+(locked?'Требуется уровень '+loc.minLevel:active?'Выбрано':'Выбрать локацию')+'</button>'+
      (active&&!locked?'<button class="locationStart" '+(loc.isBoss&&(player.bossCooldowns?.[loc.id]||0)>Date.now()?'disabled':'onclick="document.getElementById(&quot;newEnemyBtn&quot;).click()"')+'>'+(loc.isBoss?'Вызвать босса':'Найти противника')+'</button>':'')+'</div></article>'+locationGuide(loc)+'</div>';
  }
  box.innerHTML='<header class="locationHeading"><h3>Городские ворота</h3><button onclick="switchTab(&quot;city&quot;)">Вернуться в город</button></header>'+
   (typeof livingCity!=="undefined"?livingCity.mysteryGate():"")+(typeof cityStories2!=="undefined"?cityStories2.gates():"")+(typeof expedition!=="undefined"?expedition.html():"")+'<div class="locationGuideHeading"><b>Локации и доступ</b><span>Путевые заметки · угрозы и трофеи</span></div><div class="locationCards">'+locations.filter(l=>!l.isBoss).map(card).join('')+'</div><h3 class="bossHeading">Особые противники</h3><div class="locationCards bossCards">'+locations.filter(l=>l.isBoss).sort((a,b)=>a.minLevel-b.minLevel).map(card).join('')+'</div>';
}
function switchLocation(id) {
  if(typeof expedition!=="undefined"&&expedition.active()&&id!=="caves")return;
  if (enemy) { alert("Сначала закончи текущий бой!"); return; }
  var loc = LOCATIONS.find(function(l) { return l.id === id; });
  if (!loc || player.level < loc.minLevel) return;
  currentLocation = id;
  renderLocationTabs();
  renderBattleScreen();   // <-- перерисовываем, чтобы обновить видимость кнопки «Дуэль»
}
function renderCenter() {
  if(window.stage)window.stage();
  ArenaUI.sync();
  var c = document.getElementById("centerCol");
  document.getElementById("fight").classList.toggle("in-round",!!enemy);
  if (!enemy) {
    var place = LOCATIONS.find(function(loc){ return loc.id === currentLocation; });
    c.innerHTML = "<div class='turn-indicator'></div><div class='turn-timer'></div>";
    c.firstChild.textContent = place ? place.name : "Арена";
    c.lastChild.textContent = currentLocation === "arena" ? "Сразись со случайным противником или выбери бота для дуэли." : "Подготовь экипировку перед боем.";
    return;
  }
  var mz = maxBlockZones();
  var ma = maxAttackZones();
  var rows=ZONES.map(function(z,i){
    var order=attackZones.indexOf(z), blocked=blockZones.includes(z);
    return '<tr><th scope="row">'+z+'</th><td><button type="button" class="aim" aria-label="Удар в зону '+z+'" aria-pressed="'+(order>=0)+'" onclick="pickAttack(ZONES['+i+'])">'+(ma>1 && order>=0?order+1:'')+'</button></td>'+
      '<td><button type="button" class="guard" aria-label="Блок зоны '+z+'" aria-pressed="'+blocked+'" onclick="toggleBlockZone(ZONES['+i+'])"></button></td></tr>';
  }).join("");
  c.innerHTML='<div class="duelName">❧ '+arena13.label()+' ☙</div>'+arena13.roster()+
    '<div class="roundLine"><b>Раунд '+(battleRounds+1)+'</b><b id="turnTimer" title="До пропуска хода"></b></div>'+
    '<table class="targets"><thead><tr><th>Часть тела</th><th>Удар '+attackZones.length+'/'+ma+'</th><th>Блок '+blockZones.length+'/'+mz+'</th></tr></thead><tbody>'+rows+'</tbody></table>'+
    (ma===2?'<small>1 — правая рука · 2 — левая</small>':'')+
    '<div id="skillPanel"></div>'+arena13.drinks();
  renderSkillPanel();
  if(exchanges.active)return exchanges.center();
  updateTurnTimer();
  updateFightBtn();
}
function renderBattleScreen() {
  if(exchanges.resolving)return;
  if (!player) return;
  updateFolio();
  tickHpRegen();
  renderLocationTabs();
  document.getElementById("pHeader").innerHTML = crest(player.name)+ "<span style='color:#862d19'>" + esc(player.name) + "</span> [" + player.level + "] <span class='hp-num'>(" + player.hp + "/" + player.maxHp + ")</span>";
  document.getElementById("pHpBar").style.width = Math.max(0, player.hp / player.maxHp * 100) + "%";
  document.getElementById("pHpText").textContent = player.hp + "/" + player.maxHp;
  document.getElementById("pDoll").innerHTML = dollHtml(gearOf(player), player.name, false, getPlayerAvatar(), "player");
  document.getElementById("pStats").innerHTML = statsSideHtml("player");
  document.getElementById("pSide").className = "fighter-side active";

  var eSide = document.getElementById("eSide");
  if (enemy) {
    eSide.className = "fighter-side active" + (isDuel ? " duel" : "") + (enemy.isElite ? " elite" : "") + (enemy.isBoss ? " boss" : "");
    var headerBadges = "";
    if (isDuel) headerBadges += "<span class='duel-badge'>⚔ PVP</span> ";
    if (enemy.isBoss||enemy.dungeonBoss) headerBadges += "<span class='boss-badge'>👑 БОСС</span> ";
    if (enemy.isElite) headerBadges += "<span class='elite-badge'>⭐ ЭЛИТА</span> ";
    document.getElementById("eHeader").innerHTML = crest(enemy.name)+ (headerBadges ? headerBadges + "<br>" : "") + "<span style='color:#205678'>" + esc(enemy.name) + "</span> [" + (enemy.level??player.level) + "] <span class='hp-num'>(" + Math.max(0, enemy.hp) + "/" + enemy.maxHp + ")</span>";
    document.getElementById("eHpBar").style.width = Math.max(0, enemy.hp / enemy.maxHp * 100) + "%";
    document.getElementById("eHpText").textContent = Math.max(0, enemy.hp) + "/" + enemy.maxHp;
    var eEquip = enemy.bossEquipment || enemy.equipMap || (isDuel ? player.equipment : null);
    var eG = ENEMY_GENDERS[enemy.name] || "М";
    document.getElementById("eDoll").innerHTML = dollHtml(eEquip, enemy.name, false, getBotAvatar(enemy.name, eG), "enemy");
    document.getElementById("eStats").innerHTML = statsSideHtml("enemy");
  } else {
    eSide.className = "fighter-side";
    document.getElementById("eHeader").innerHTML = "<span style='color:#725333'>— нет —</span>";
    document.getElementById("eHpBar").style.width = "0%";
    document.getElementById("eHpText").textContent = "";
    document.getElementById("eDoll").innerHTML = dollHtml(null, "empty", true);
    document.getElementById("eStats").innerHTML = "";
  }
  renderCenter();
  var duelBtn = document.getElementById("duelBtn");
  window.battleFx?.health();
  var newEnemyBtn = document.getElementById("newEnemyBtn");
  var isArena = (currentLocation === "arena");
  var isBossLoc = (!!getBossConfig(currentLocation));

  if (enemy) {
    document.getElementById("fightBtn").classList.remove("hidden");
    newEnemyBtn.classList.add("hidden");
    duelBtn.classList.add("hidden");
    duelBtn.disabled = true;
    duelBtn.title = "";
  } else {
    document.getElementById("fightBtn").classList.add("hidden");
    newEnemyBtn.classList.remove("hidden");

    if (isBossLoc) {
      var bossCfg = getBossConfig(currentLocation);
      var cdUntil = (player.bossCooldowns && player.bossCooldowns[currentLocation]) || 0;
      var left = cdUntil - Date.now();
      var shortName = bossCfg ? bossCfg.name.replace(/^👑\s*/, "") : "Босс";
      if (left > 0) {
        var hh = Math.floor(left / 3600000);
        var mm = Math.floor((left % 3600000) / 60000);
        newEnemyBtn.textContent = "⏳ " + shortName + " восстанавливается (" + hh + "ч " + mm + "м)";
        newEnemyBtn.disabled = true;
      } else {
        newEnemyBtn.textContent = "👑 Вызвать: " + shortName;
        newEnemyBtn.disabled = false;
      }
    } else {
      newEnemyBtn.textContent = "Найти противника";
      newEnemyBtn.disabled = false;
    }

    if (isArena && player.level >= DUEL_MIN_LEVEL) {
      duelBtn.classList.remove("hidden");
      duelBtn.disabled = false;
      duelBtn.title = "";
    } else {
      duelBtn.classList.add("hidden");
      duelBtn.disabled = true;
      duelBtn.title = "";
    }
    if(typeof expedition!=="undefined"&&expedition.active())newEnemyBtn.classList.add("hidden");
    skillState = null;
    if(isArena){arena13.lobby(document.getElementById("centerCol"));ArenaUI.lobby()}
  }
}
function renderFightTop() { renderBattleScreen(); }

function renderSkillPanel() {
  if(isUnarmedBattle())return;
  var panel = document.getElementById("skillPanel");
  if (!panel) return;
  if (!skillState || !enemy) { panel.innerHTML = ""; panel.classList.add("hidden"); return; }
  panel.classList.remove("hidden");
  const deck=moveDeck(player);
  panel.innerHTML=deck.map((id,i)=>{
    const m=TECHNIQUES[id], wait=waitForMove(player,id,battleRounds+1);
    const label=wait===Infinity?'Использован':wait?'Через '+wait:'Готов';
    return '<button type="button" class="move" title="'+esc(m.desc)+'" aria-pressed="'+(skillState.selectedSkill===id)+'" onclick="usePlayerSkill('+i+')" '+(wait?'disabled':'')+'>'+m.name+'<b>'+label+'</b></button>';
  }).join('')||'<small>'+(player.level<2?'Приёмы со 2 уровня':'Выбор приёмов в паспорте героя')+'</small>';
}
