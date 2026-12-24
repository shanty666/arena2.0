"use strict";
function renderLeaderboard() {
  var all = FAKE_PVP_LEADERS.slice();
  all.push({
    name: player.name,
    level: player.level,
    pvpWins: player.pvpWins || 0,
    pvpLosses: player.pvpLosses || 0,
    pvpRating: player.pvpRating || 0,
    isMe: true
  });

  // Сортировка: сначала по рейтингу, потом по победам
  all.sort(function(a, b) {
    if (b.pvpRating !== a.pvpRating) return b.pvpRating - a.pvpRating;
    return b.pvpWins - a.pvpWins;
  });

  var html = "";
  all.slice(0, 15).forEach(function(p, i) {
    var rank = i + 1;
    var medal = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : rank;
    var total = p.pvpWins + p.pvpLosses;
    var wr = total > 0 ? Math.round(p.pvpWins / total * 100) : 0;
    html += "<div class='leaderboard-row" + (p.isMe ? " me" : "") + "'>" +
      "<div>" +
        "<span class='leaderboard-rank'>" + medal + "</span> " +
        "<b data-nick='"+esc(p.name)+"'>" + esc(p.name) + "</b>" +
        "<div class='lb-pvp-sub'>Ур. " + p.level + " · " + wr + "% побед</div>" +
      "</div>" +
      "<div style='text-align:right;'>" +
        "<div class='lb-rating'>⚔ " + p.pvpRating.toLocaleString() + "</div>" +
        "<div class='lb-pvp-sub'>" + p.pvpWins + " / " + p.pvpLosses + "</div>" +
      "</div>" +
    "</div>";
  });
  const leaders=all.slice(0,3).map((p,i)=>{
    const avatar=p.isMe?getPlayerAvatar():getBotAvatar(p.name,typeof ENEMY_GENDERS!=="undefined"?ENEMY_GENDERS[p.name]:undefined);
    return '<article class="podiumCard">'+portrait(avatar)+'<div><small>Место '+(i+1)+'</small><h3 data-nick="'+esc(p.name)+'">'+esc(p.name)+' ['+p.level+']</h3><b>'+p.pvpWins+' побед · рейтинг '+p.pvpRating.toLocaleString('ru')+'</b><button data-nick="'+esc(p.name)+'">Паспорт</button></div></article>';
  }).join('');
  document.getElementById("leaderboardList").innerHTML = '<div class="podium">'+leaders+'</div><h3>Таблица бойцов</h3>'+html;
}
/* === ОНЛАЙН-СПИСОК === */
var ONLINE_STORAGE_KEY = "book_classic_online";
var ONLINE_SIZE = 45;
var ONLINE_REGEN_INTERVAL = 30 * 60 * 1000;

var ONLINE_PREFIXES = [
  "Тень", "Волк", "Клинок", "Гром", "Сталь", "Лед", "Огонь", "Ворон",
  "Сокол", "Медведь", "Тигр", "Змей", "Барон", "Рыцарь", "Лорд", "Мастер",
  "Стрелок", "Охотник", "Странник", "Паладин", "Ветеран", "Мститель", "Безумец"
];
var ONLINE_SUFFIXES = [
  "Арены", "Тени", "Света", "Ночи", "Дня", "Севера", "Юга", "Востока", "Запада",
  "Крови", "Клинка", "Щита", "Лука", "Топора", "Копья", "Судьбы", "Смерти",
  "Вечности", "Тумана", "Пепла", "_xX", "_Pro", "_Und", "_666", "999"
];
var ONLINE_NUMERIC = ["77", "88", "99", "01", "02", "007", "777", "123", "2024", "13"];

var ONLINE_ARCH_ICONS = {
  fighter: "SWORD",
  tank: "SHIELD",
  dodger: "WIND",
  crit: "SKULL"
};

