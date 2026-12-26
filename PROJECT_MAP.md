# Карта кода

<a id="bots"></a>
## Боты и арена

Пути в таблице относительно modules/combat/, кроме корневого arena.js. [План выделения](modules/bots/README.md) · [Аудит](docs/BOT_AI.md)

| Задача | С чего начать | Когда расширить поиск |
|---|---|---|
| БС | ../bots/power.js → battlePower, powerComponents | weapons.js → getWeaponRange, weaponHands, damage.js → combatBonus, skills.js → availableMoves |
| Генерация | ../bots/generator.js → generateBot, botStats, botEquipment | opponents.js → makeEnemy, makePvPEnemy, makeBossEnemy · требования в modules/core.js |
| Подбор по БС | ../bots/matchmaking.js → matchOpponent, duelBand | opponents.js → makePvPEnemy, makeEnemy, locationEnemy |
| Дуэль по заявке | arena.js → launch | match.js → startPvPFight и отдельный поиск duelBtn |
| Тренировка и кулаки | arena.js → prepare, training, end | match.js → newEnemyBtn |
| Группа и хаос | arena.js → prepare, teams · ../bots/matchmaking.js → balancedGroup | exchanges.js → start, tick, exchange |
| Цели и зоны | ../bots/ai.js → botAction, botSkill, botTarget | exchanges.js → tick, match.js, clock.js |
| Характер и память | ../bots/personality.js → botMind | ../bots/memory.js → rememberExchange, abilities.js → resolveMoves |
| Приёмы | skills.js → moveMissing, moveDeck | abilities.js → prepareMove, resolveMoves |
| Урон и награды | damage.js → strike, hurt | results.js → victory, defeat |

## Остальные системы

- [Квесты 1.0](docs/QUESTS.md) — каталог `data/balance.js`, подбор и смена дня `modules/progress.js`, выдача и получение `modules/quests.js`.

- `index.html` — точка входа. Модули используют общее состояние и порядок загрузки скриптов. Сборка не требуется.
- `modules/combat/` — бой, `arena.js` — заявки и составы, `data/` — предметы и баланс.
- `modules/ui/` — общие стили и компоненты. `modules/profile.js`, `modules/home.js`, `life.js`, `side.js` — профиль, паспорт и боковая панель.
- `modules/inventory.js`, `modules/equipment.js`, `modules/shop.js`, `modules/quests.js`, `modules/chat.js` — соответствующие разделы.
- Образы героя: `assets/avatars/` (18 прозрачных фигур, 6 лиц), `modules/combat/opponents.js` (ID, состояние и единый выбор арта), `modules/profile.js` (создание), `life.js` (паспорт и смена), `modules/ui/components.js` (бой и лобби), `modules/ui/interface2.css` (отображение); `avatar.test.cjs`.
- Индивидуальные иконки экипировки — `data/item-icons.js` (ID → атлас и ячейка), `assets/items/` (15 WebP-атласов), общий `gearImage` в `modules/combat/opponents.js`; проверка `item-icons.test.cjs`. Общие иконки пустых слотов, зелий и свитков остаются в `kit.webp`.
- Сохранение основной игры — `book_classic_save` в localStorage. Архив `archive/legacy/` использует отдельное сохранение `arena_save`.

- Интерфейс 2.0 — `modules/ui/interface2.css` (единство цвета, компоновка и адаптация), `index.html` (структура); профильные функции по строкам выше. Ратуша — `town.js` + `modules/profile.js`; локации — `modules/combat/view.js`; история и XP — `modules/profile.js`.

- Рост — modules/progress.js. Город — town.js. Эффекты — modules/combat/effects.js.
- Проверки боя — combat.test.cjs, баланса — balance.test.cjs, симуляции — simulate.cjs.
- [Подробности по модулям](modules/README.md)

- Живой город — `modules/living-city.js` (районы, хроника, разовые поручения и репутация, мини-игры, локальный розыгрыш); `modules/ui/living-city.css`, `assets/city/` (включая зимние варианты). Навигация: `index.html`, `switchTab` в `modules/profile.js`; сезонные настройки и титулы — `life.js`. Целевые тесты: `living-city.test.cjs`, `city-stories.test.cjs`. Пять самостоятельных сюжетов — `modules/city-stories.js` (состояния, выбор, счётчик уникальных историй и победа), интеграция с `modules/combat/results.js`, `modules/combat/match.js`, `modules/combat/opponents.js`, `arena.js` (обычный сюжетный противник), `modules/housing.js` (обновление после сбора).

- Домовладение — `modules/housing.js` (сбор, отдельные ресурсы, трофеи, дом, размещение, бонус HP), `modules/carpenter.js` (каталог, изучение, изготовление/улучшение); `modules/ui/housing.css`, `assets/housing/`, разделы в `index.html`. Входы: `modules/combat/view.js` (ворота), `modules/living-city.js` (Жилая улица), `modules/inventory.js` (ресурсы). Ограничения сбора в `arena.js`, `modules/combat/match.js` и `modules/progress.js` (работа); выдача по времени `modules/combat/clock.js`, трофеи `modules/combat/results.js`. Регрессии: `housing.test.cjs`, `carpenter.test.cjs`, `regen.test.cjs`.

- «Заброшенная штольня» 2.1 — `modules/expedition.js`, вход/карточка `modules/combat/view.js`, пометка боя `modules/combat/match.js`, обычный подбор `modules/combat/opponents.js`, исход `modules/combat/results.js`, хроника `modules/living-city.js`, `expedition.test.cjs`. Выпущена вместе с пятью городскими историями 26.12.2026. С трёхэтажной версии 2.0: карта и временная сумка в `modules/expedition.js`, закрытый от магазина каталог в `modules/dungeon-weapons.js`, изготовление через `modules/forge.js`; проверки `expedition.test.cjs`, `expedition-layout.test.cjs` (10 000 случайных планов), `simulate-dungeon.cjs`, `simulate-dungeon-team.cjs`. Генерация тайников/необязательных стражей — `dungeonLayout` в `modules/expedition.js`, отступление `expedition.retreat`.

- Рыбалка и кухня: `modules/fishing.js`, снасти в `modules/shop.js`, вход на Трактирной улице, таймер в `modules/combat/clock.js`, общая блокировка занятости в `modules/housing.js`, стили `modules/ui/fishing.css`, `fishing.test.cjs`.

- Удобный интерфейс и жизнь города (выпуск 27.12.2026): вкладки `modules/profile.js`, `modules/inventory.js`, `modules/shop.js`, компактные сюжеты `modules/city-stories.js`, `modules/ui/interface2.css`. Дневник, заказы, коллекционные титулы и памятные знаки — `modules/hero-journal.js`, `modules/ui/hero-journal.css`, `hero-journal.test.cjs`; открытие разделов в `modules/profile.js`, награды за реальное действие в `modules/fishing.js`, `modules/housing.js`, `modules/combat/results.js`, `modules/expedition.js`. Обзор и недельный локальный учёт — `modules/city-highlights.js`, `modules/ui/city-highlights.css`, `city-highlights.test.cjs`.

- Закреплённый чат и компактная доска — `modules/chat.js` (перенос, сворачивание и уведомления), `town.js` (размер и масштаб), `modules/ui/chat-dock.css`, `modules/city-highlights.js`, `modules/ui/city-highlights.css`; `chat-dock.test.cjs` (док и размер шрифта чата).
