"use strict";
function pickOnlineName() {
  var roll = Math.random();
  if (roll < 0.55) {
    return ONLINE_PREFIXES[Math.floor(Math.random() * ONLINE_PREFIXES.length)] +
           "_" +
           ONLINE_SUFFIXES[Math.floor(Math.random() * ONLINE_SUFFIXES.length)];
  } else if (roll < 0.85) {
    return ONLINE_PREFIXES[Math.floor(Math.random() * ONLINE_PREFIXES.length)] +
           ONLINE_NUMERIC[Math.floor(Math.random() * ONLINE_NUMERIC.length)];
  } else {
    return ONLINE_PREFIXES[Math.floor(Math.random() * ONLINE_PREFIXES.length)] +
           "_" +
           ONLINE_SUFFIXES[Math.floor(Math.random() * ONLINE_SUFFIXES.length)] +
           ONLINE_NUMERIC[Math.floor(Math.random() * ONLINE_NUMERIC.length)];
  }
}

function generateOnlineList() {
  var list = [];
  var pLevel = player ? player.level : 1;
  var usedNames = {};

  /* Игрок первым */
  if (player) {
    list.push({
      name: player.name,
      level: player.level,
      arch: getPlayerBuild(),
      gender: player.gender,
      isMe: true
    });
  }

  var archKeys = ["fighter", "tank", "dodger", "crit"];
  for (var i = 1; i < ONLINE_SIZE; i++) {
    var lvl;
    var roll = Math.random();
    if (roll < 0.35) lvl = Math.max(1, pLevel - 2 + Math.floor(Math.random() * 3));
    else if (roll < 0.70) lvl = pLevel + Math.floor(Math.random() * 3);
    else if (roll < 0.90) lvl = Math.max(1, pLevel - 4 + Math.floor(Math.random() * 3));
    else lvl = Math.min(MAX_LEVEL, pLevel + 2 + Math.floor(Math.random() * 5));

    var name;
    var guard = 0;
    do {
      name = pickOnlineName();
      guard++;
    } while (usedNames[name] && guard < 20);
    usedNames[name] = true;

    list.push({
      name: name,
      level: lvl,
      arch: archKeys[Math.floor(Math.random() * archKeys.length)],
      gender: Math.random() < 0.75 ? "М" : "Ж",
      isMe: false
    });
  }

  /* Сортировка по уровню (по убыванию) */
  list.sort(function(a, b) {
    if (b.level !== a.level) return b.level - a.level;
    return a.name.localeCompare(b.name);
  });

  return list;
}

function saveOnlineList(list) {
  try {
    localStorage.setItem(ONLINE_STORAGE_KEY, JSON.stringify({
      ts: Date.now(),
      list: list
    }));
  } catch (e) {}
}

function loadOnlineList() {
  try {
    var raw = localStorage.getItem(ONLINE_STORAGE_KEY);
    if (!raw) return null;
    var data = JSON.parse(raw);
    if (!data || !data.list || !data.ts) return null;
    return data;
  } catch (e) { return null; }
}

function regenerateOnline() {
  var list = generateOnlineList();
  saveOnlineList(list);
  renderOnline();
}

function renderOnline() {
  var container = document.getElementById("onlineList");
  var countEl = document.getElementById("onlineCount");
  if (!container) return;

  var data = loadOnlineList();
  if (!data || (Date.now() - data.ts > ONLINE_REGEN_INTERVAL)) {
    var freshList = generateOnlineList();
    saveOnlineList(freshList);
    data = { ts: Date.now(), list: freshList };
  }

  var list = data.list || [];

  /* Обновляем имя/уровень игрока, если он изменился */
  list = list.map(function(p) {
    if (p.isMe && player) {
      return {
        name: player.name,
        level: player.level,
        arch: getPlayerBuild(),
        gender: player.gender,
        isMe: true
      };
    }
    return p;
  });

  list.sort(function(a, b) {
    if (b.level !== a.level) return b.level - a.level;
    return a.name.localeCompare(b.name);
  });

  if (countEl) countEl.textContent = list.length;

  if (list.length === 0) {
    container.innerHTML = "<div class='online-empty'>Никого нет онлайн</div>";
    return;
  }

  var archIcons = {
    fighter: "⚔",
    tank: "🛡",
    dodger: "💨",
    crit: "💀"
  };

  var html = "";
  list.forEach(function(p, i) {
    var icon = archIcons[p.arch] || "?";
    var gIcon = p.gender === "Ж" ? "♀" : "♂";
    html += "<div data-nick='"+esc(p.name)+"' class='online-row" + (p.isMe ? " me" : "") + "'>" +
      portrait(p.isMe?getPlayerAvatar():getBotAvatar(p.name,p.gender))+"<span class='online-rank'>[" + (i + 1) + "]</span>" +
      "<span class='online-arch'>" + icon + "</span>" +
      crest(p.name)+"<span class='online-name'>" + esc(p.name) + "</span>" +
      "<span class='online-lvl'>[" + p.level + "]</span>" +
      "<span class='online-gender'>" + gIcon + "</span>" +
      "</div>";
  });
  container.innerHTML = html;
}
/* === ЧАТ === */
var CHAT_STORAGE_KEY = "book_classic_chat";
var CHAT_MAX_MESSAGES = 200;
var CHAT_ACTIVE_TAB = "general";
var CHAT_OPEN = false;
var CHAT_FAKE_TIMER = null;

var CHAT_NPC_NAMES = ["Гром", "Лира", "Тень_Арены", "Мечник77", "Странник", "Капитан_Стражи", "Пилигрим", "Охотник"];

var CHAT_GENERAL_PHRASES = [
  "Кто сегодня в замок? Нужен напарник",
  "Продам секиру +3, недорого",
  "Как апнуть 5 уровень быстро?",
  "Король сегодня лёг с 4-го раза...",
  "У кого есть свиток заточки +3?",
  "На арене сегодня мясо",
  "В пещерах хороший дроп",
  "Кто-нибудь видел Директора?",
  "Заточка +4 вообще возможна?",
  "Собрал полный сет, иду в замок"
];

var CHAT_PM_PHRASES = [
  "Привет! Не хочешь помочь с боссом?",
  "Скинь скрин своей экипировки",
  "У тебя есть лишний T3?",
  "Давай в дуэль?",
  "Какой у тебя билд?",
  "Помоги с квестом в лесу, плз"
];

var CHAT_SYSTEM_PHRASES = [
  "🎉 Игрок {name} достиг 10-го уровня!",
  "⚔ Игрок {name} победил Короля Замка!",
  "💎 Игрок {name} нашёл легендарный остаток!",
  "🏆 Игрок {name} возглавил таблицу лидеров!",
  "🔥 Игрок {name} заточил оружие до +5!"
];

function chatLoad() {
  try {
    var raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    var data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (e) { return []; }
}

function chatSave(msgs) {
  try {
    if (msgs.length > CHAT_MAX_MESSAGES) {
      msgs = msgs.slice(-CHAT_MAX_MESSAGES);
    }
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(msgs));
  } catch (e) {}
}

function chatAdd(channel, from, text, opts) {
  if(player&&(player?.ignored||[]).includes(from))return;
  opts = opts || {};
  var msgs = chatLoad();
  var msg = {
    id: Date.now() + Math.random(),
    channel: channel,
    from: from,
    to: opts.to || null,
    text: text,
    ts: Date.now(),
    read: CHAT_OPEN && CHAT_ACTIVE_TAB === channel
  };
  msgs.push(msg);
  chatSave(msgs);
  if (CHAT_OPEN) chatRenderMessages();
  chatRenderMinibar();
  chatRenderTabs();
}

