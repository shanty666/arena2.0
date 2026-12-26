"use strict";
// A readable, independent chat size; preferences do not modify hero data.
const CHAT_FONT_MIN=14,CHAT_FONT_MAX=24;
let chatFontSize=16;
try{const n=Number(localStorage.getItem("classicChatFont"));if(Number.isFinite(n)&&n>=CHAT_FONT_MIN&&n<=CHAT_FONT_MAX)chatFontSize=n;}catch{}
function applyChatFont(){
  const box=document.getElementById("chatOverlay"),list=document.getElementById("chatMessages");
  if(!box)return;
  const atBottom=list&&list.scrollHeight-list.clientHeight-list.scrollTop<24;
  box.style?.setProperty("--chat-font-size",chatFontSize+"px");
  const size=document.getElementById("chatFontSize"),down=document.getElementById("chatFontDown"),up=document.getElementById("chatFontUp");
  if(size)size.textContent=String(chatFontSize);
  if(down)down.disabled=chatFontSize<=CHAT_FONT_MIN;
  if(up)up.disabled=chatFontSize>=CHAT_FONT_MAX;
  if(atBottom)list.scrollTop=list.scrollHeight;
}
function changeChatFont(delta){
  if(![-2,2].includes(delta))return;
  chatFontSize=Math.min(CHAT_FONT_MAX,Math.max(CHAT_FONT_MIN,chatFontSize+delta));
  try{localStorage.setItem("classicChatFont",String(chatFontSize));}catch{}
  applyChatFont();
}
function chatRenderMinibar() {
  var msgs = chatLoad();
  var badge = document.getElementById("chatFloatBadge"); // Новый ID
  if (!badge) return;

  var unread = msgs.filter(function(m) { return !(player?.ignored||[]).includes(m.from) && m.channel!=="system" && !m.read; }).length;
  if (unread > 0) {
    badge.textContent = unread > 99 ? "99+" : unread;
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }
  const collapse=document.getElementById("chatCollapse");
  if(collapse)collapse.textContent=pinnedChatCollapsed?"Развернуть"+(unread?" · "+(unread>99?"99+":unread):"")+" ▴":"Свернуть ▾";
}

function chatRenderTabs() {
  var box = document.getElementById("chatTabs");
  if (!box) return;
  var msgs = chatLoad();
  var tabs = [
    { id: "general", label: "Общий" },
    { id:"trade",label:"Торговля" }, { id:"clan",label:"Клан" },
    { id: "pm", label: "Личные" }
  ];
  if(!exchanges.active)tabs.splice(2,0,{id:"tavern",label:"Таверна"});
  var html = "";
  if(exchanges.active)tabs.splice(1,2,{id:exchanges.channel(),label:"Команда"});
  tabs.forEach(function(t) {
    var unread = msgs.filter(function(m) { return !(player?.ignored||[]).includes(m.from) && m.channel === t.id && !m.read; }).length;
    var active = CHAT_ACTIVE_TAB === t.id;
    html += "<button type='button' aria-pressed='" + active + "' class='chat-tab" + (active ? " active" : "") + "' onclick='switchChatTab(\"" + t.id + "\")'>" +
      t.label +
      (unread > 0 ? " <span class='chat-badge'>" + unread + "</span>" : "") +
      "</button>";
  });
  box.innerHTML = html;
}

  function toggleChatWindow() {
  if (CHAT_OPEN) closeChatForce();
  else openChat();
}
  
function chatRenderMessages() {
  var box = document.getElementById("chatMessages");
  if (!box) return;
  var msgs = chatLoad();
  var filtered = msgs.filter(function(m) {
    if((player?.ignored||[]).includes(m.from))return false;
    if (CHAT_ACTIVE_TAB === "pm") return m.channel === "pm";
    return m.channel === CHAT_ACTIVE_TAB;
  });

  if (filtered.length === 0) {
    box.innerHTML = "<div class='chat-empty'>Пока пусто</div>";
    return;
  }

  var html = "";
  filtered.forEach(function(m) {
    var time = new Date(m.ts);
    var hh = time.getHours(), mm = time.getMinutes();
    var tstr = (hh < 10 ? "0" + hh : hh) + ":" + (mm < 10 ? "0" + mm : mm);
    var isMe = m.from === player.name;
    var cls = "chat-message";
    if (m.channel === "system") cls += " system";
    if (m.channel === "pm") cls += " pm";
    var author = (m.channel==="system"?"":crest(m.from)) + (isMe ? "Ты" : esc(m.from));
    var prefix = (m.channel === "pm" && m.to) ? ("→ " + esc(m.to) + ": ") : "";
    html += "<div class='" + cls + "'>" +
      "<span data-nick='"+esc(m.from)+"' class='cm-author" + (isMe ? " me" : "") + "'>" + author + "</span>" +
      "<span class='cm-time'>" + tstr + "</span> " +
      "<span class='cm-text'>" + prefix + (window.richChat?window.richChat(m.text):esc(m.text)) + "</span>" +
      "</div>";
  });
  box.innerHTML = html;
  box.scrollTop = box.scrollHeight;
}

function switchChatTab(tab) {
  CHAT_ACTIVE_TAB = tab;
  // помечаем как прочитанные
  var msgs = chatLoad();
  var changed = false;
  msgs.forEach(function(m) {
    if (m.channel === tab && !m.read) { m.read = true; changed = true; }
  });
  if (changed) chatSave(msgs);

  // показать/скрыть select получателя в ЛС
  var sel = document.getElementById("chatPmSelect");
  if (sel) {
    if (tab === "pm") {
      sel.classList.remove("hidden");
      if (sel.options.length === 0) {
        CHAT_NPC_NAMES.forEach(function(n) {
          var opt = document.createElement("option");
          opt.value = n;
          opt.textContent = "→ " + n;
          sel.appendChild(opt);
        });
      }
    } else {
      sel.classList.add("hidden");
    }
  }

  chatRenderTabs();
  chatRenderMessages();
  chatRenderMinibar();
}

// Desktop exploration has one pinned chat; the arena keeps its existing dedicated layout.
let pinnedChatCollapsed=false;
try{pinnedChatCollapsed=localStorage.getItem("classicChatCollapsed")==="1";}catch{}
function pinnedChat(){return !!player&&currentTab!=="fight"&&window.innerWidth>=1100;}
function docked() {
  return pinnedChat()||((currentTab==="fight" || currentTab==="city" || currentTab==="tavern") && !!player && window.innerWidth>(document.getElementById("fight").matches(".multi,.solo")?1099:800));
}
function syncPinnedChat(){
  const box=document.getElementById("chatOverlay"),game=document.getElementById("game"),btn=document.getElementById("chatCollapse"),pinned=pinnedChat();
  game.classList.toggle("chatPinned",pinned);game.classList.toggle("chatCollapsed",pinned&&pinnedChatCollapsed);
  box.classList.toggle("pinned",pinned);btn.setAttribute("aria-expanded",String(!pinnedChatCollapsed));
}
function setPinnedChatCollapsed(value){
  if(!pinnedChat())return;
  pinnedChatCollapsed=!!value;try{localStorage.setItem("classicChatCollapsed",pinnedChatCollapsed?"1":"0");}catch{}
  syncPinnedChat();CHAT_OPEN=!pinnedChatCollapsed;
  if(CHAT_OPEN){switchChatTab(CHAT_ACTIVE_TAB);renderChatOnlineList();}else chatRenderMinibar();
}
function togglePinnedChat(){setPinnedChatCollapsed(!pinnedChatCollapsed);}

function syncDock(){
  var box=document.getElementById("chatOverlay");
  if(!box)return;
  applyChatFont();
  var on=docked();
  syncPinnedChat();
  if(on){
    const parent=document.getElementById(pinnedChat()&&currentTab!=="city"?"game":currentTab);
    if(box.parentNode!==parent)parent.appendChild(box);
    box.classList.add("dock");
    box.classList.remove("hidden");
    CHAT_OPEN=!pinnedChat()||!pinnedChatCollapsed;
    if(CHAT_OPEN){switchChatTab(CHAT_ACTIVE_TAB);renderChatOnlineList();}else chatRenderMinibar();
  } else if(box.classList.contains("dock")){
    document.body.appendChild(box);
    box.classList.remove("dock");
    closeChatForce();
  }
}
function openChat() {
  if(!player)return;
  if(pinnedChat()&&pinnedChatCollapsed)setPinnedChatCollapsed(false);
  CHAT_OPEN = true;
  document.getElementById("chatOverlay").classList.remove("hidden");
  
  switchChatTab(CHAT_ACTIVE_TAB);
  
  // 👇 ЭТА СТРОКА ОБЯЗАТЕЛЬНА ДЛЯ МГНОВЕННОГО ПОЯВЛЕНИЯ СПИСКА
  renderChatOnlineList(); 
  
  setTimeout(function() {
    var input = document.getElementById("chatInput");
    if (input) input.focus();
  }, 100);
}

function closeChat(e) {
  // Закрываем только если клик был по фону (overlay), а не по окну
  if (e && e.target === document.getElementById("chatOverlay")) {
    closeChatForce();
  }
}

function closeChatForce() {
  if(docked())return;
  CHAT_OPEN = false;
  document.getElementById("chatOverlay").classList.add("hidden");
}
// Новая функция: переключает чат (открыть/закрыть)
function toggleChatWindow() {
  if (CHAT_OPEN) {
    closeChatForce(); // Если открыт — закрываем
  } else {
    openChat();       // Если закрыт — открываем
  }
}
function sendChatMessage() {
  var input = document.getElementById("chatInput");
  if (!input) return;
  var text = input.value.trim();
  if (!text) return;

  if (CHAT_ACTIVE_TAB === "pm") {
    var sel = document.getElementById("chatPmSelect");
    var to = sel && sel.value ? sel.value : CHAT_NPC_NAMES[0];
    chatAdd("pm", player.name, text, { to: to });
    // имитация ответа через 3-6 сек
    setTimeout(function() {
      chatAdd("pm", to, CHAT_PM_PHRASES[Math.floor(Math.random() * CHAT_PM_PHRASES.length)]);
    }, 3000 + Math.random() * 3000);
  } else if (["general","trade","clan","tavern",exchanges.channel()].includes(CHAT_ACTIVE_TAB)) {
    chatAdd(CHAT_ACTIVE_TAB, player.name, text);
  } else {
    // в системном канале писать нельзя
    return;
  }

  input.value = "";
  input.focus();
}

function startFakeChat() {
  if (CHAT_FAKE_TIMER) clearInterval(CHAT_FAKE_TIMER);
  function scheduleNext() {
    var delay = 30000 + Math.random() * 30000; // 30-60 сек
    CHAT_FAKE_TIMER = setTimeout(function() {
      if(!saveSessionActive())return;
      var roll = Math.random();
      if (roll < 0.75) {
        // общий чат
        var name = CHAT_NPC_NAMES[Math.floor(Math.random() * CHAT_NPC_NAMES.length)];
        var phrase = CHAT_GENERAL_PHRASES[Math.floor(Math.random() * CHAT_GENERAL_PHRASES.length)];
        chatAdd("general", name, phrase);
      } else if (roll < 0.92) {
        // системное событие
        var pname = CHAT_NPC_NAMES[Math.floor(Math.random() * CHAT_NPC_NAMES.length)];
        var phrase2 = CHAT_SYSTEM_PHRASES[Math.floor(Math.random() * CHAT_SYSTEM_PHRASES.length)];
        chatAdd("system", "Система", phrase2.replace("{name}", pname));
      } else {
        // личное сообщение игроку
        var npc = CHAT_NPC_NAMES[Math.floor(Math.random() * CHAT_NPC_NAMES.length)];
        var phrase3 = CHAT_PM_PHRASES[Math.floor(Math.random() * CHAT_PM_PHRASES.length)];
        chatAdd("pm", npc, phrase3, { to: player.name });
      }
      scheduleNext();
    }, delay);
  }
  scheduleNext();
}

/* Горячие клавиши */
document.addEventListener("keydown", function(e) {
  var tag = (e.target.tagName || "").toLowerCase();
  var isInput = (tag === "input" || tag === "textarea" || tag === "select");

  // T — открыть чат (если не в поле ввода)
  if (!isInput && (e.key === "t" || e.key === "T" || e.key === "е" || e.key === "Е")) {
    e.preventDefault();
    if (!CHAT_OPEN) openChat();
    return;
  }

  // Esc — закрыть чат
  if (e.key === "Escape" && CHAT_OPEN) {
    closeChatForce();
    return;
  }

  // Enter в поле чата — отправить
  if (e.key === "Enter" && e.target.id === "chatInput" && CHAT_OPEN) {
    e.preventDefault();
    sendChatMessage();
    return;
  }
});
// === ФУНКЦИИ ДЛЯ СПИСКА ОНЛАЙН В ЧАТЕ ===

// Эта функция берет данные из твоего существующего кода online и рисует их в правой колонке
function renderChatOnlineList() {
  var container = document.getElementById("chatOnlineList");
  var countEl = document.getElementById("chatOnlineCount");
  
  if (!container || !countEl) {
    console.warn("Не найдены элементы чата онлайн");
    return;
  }

  // Безопасная попытка получить данные
  var list = [];
  try {
    var data = loadOnlineList(); 
    
    // Если данных нет или они старые — генерируем новые
    if (!data || !data.list || (Date.now() - data.ts > ONLINE_REGEN_INTERVAL)) {
       // Проверяем, существует ли функция regenerateOnline перед вызовом
       if (typeof regenerateOnline === 'function') {
          regenerateOnline(); 
          data = loadOnlineList();
       }
    }
    
    if (data && data.list) {
      list = data.list;
    }
  } catch (e) {
    console.error("Ошибка при загрузке списка онлайн:", e);
    list = []; // Пустой список при ошибке
  }

  countEl.textContent = list.length;

  var html = "";
  if (list.length === 0) {
    html = "<div style='padding:10px;color:#725333;text-align:center;font-size:11px;'>Нет активных игроков</div>";
  } else {
    list.forEach(function(p) {
      var icon = '?';
      if (p.arch === 'fighter') icon = '⚔';
      else if (p.arch === 'tank') icon = '🛡';
      else if (p.arch === 'dodger') icon = '💨';
      else if (p.arch === 'crit') icon = '☠';
      
      // Используем esc(), чтобы экранировать спецсимволы в имени
      var safeName = typeof esc === 'function' ? esc(p.name) : p.name;
      
      html += "<div class='online-player-row" + (p.isMe ? " me" : "") + "' " +
              "data-nick='"+safeName+"'>" +
              crest(p.name) +
              "<span class='online-player-name'>" + safeName + " [" + p.level + "]</span>" +
              "</div>";
    });
  }
  
  container.innerHTML = html;
}

// Эта функция запускается, когда игрок кликает по имени в списке справа
function startPMWith(playerName) {
  // 1. Переключаемся на вкладку "Личные сообщения"
  switchChatTab("pm");
  
  // 2. Находим селект получателя и выбираем нужного игрока
  var sel = document.getElementById("chatPmSelect");
  if (sel) {
    // Проверяем, есть ли такой игрок в списке опций
    var found = false;
    for(var i=0; i<sel.options.length; i++) {
      if(sel.options[i].value === playerName) {
        sel.selectedIndex = i;
        found = true;
        break;
      }
    }
    // Если игрока нет в списке NPC (например, это реальный игрок), добавляем его динамически
    if(!found) {
      var opt = document.createElement("option");
      opt.value = playerName;
      opt.textContent = "→ " + playerName;
      sel.appendChild(opt);
      sel.value = playerName;
    }
  }
  
  // 3. Ставим курсор в поле ввода, чтобы можно было сразу писать
  var input = document.getElementById("chatInput");
  if(input) input.focus();
}

// Автообновление списка онлайн каждые 30 секунд, пока чат открыт
setInterval(function() {
  if(CHAT_OPEN) {
    renderChatOnlineList();
  }
}, 30000);
(function init() {
  startSaveSession(()=>{
  try {
    var saved = loadSave();
    if (saved && saved.name) {
      const battle=saved._arenaBattle;delete saved._arenaBattle;
      player = saved; updateFolio();
      ensureFields();
      isDuel = false; skillState = null; combatState = { dodgeBoost: 0 };
      battleRecording = false; battleEvents = []; battleRounds = 0;
      if(battle){
        try{restoreBattle(battle);}catch(error){
          saveNotice("Не удалось восстановить бой. Сохранение не изменено; попробуй обновить страницу.");
          console.error(error);return;
        }
      }
      renderBattleScreen(); renderHome(); switchTab(battle?"fight":requestedTab(),!!battle);
      if(battle&&enemy&&!exchanges.active&&Date.now()>=turnDeadline)timeoutSkip();
    } else {
      if(saveExpected!==null&&saveExpected!==undefined&&saveExpected!=="null"){
        saveNotice("Не удалось прочитать сохранение. Данные не изменены; не создавай нового героя.");
        return;
      }
      openCreateModal();
    }
    // инициализация чата
    if (player) {
      chatRenderMinibar();
      startFakeChat();
    }
  } catch (e) {
    saveNotice("Не удалось загрузить героя. Сохранение не изменено; попробуй обновить страницу.");
    window.reportArenaIssue("Ошибка запуска игры: " + e.message, "", 0, e);
  }
  });
})();
