# Модуль ботов

План выделения по мере реализации. Сейчас исполняемый код расположен по [карте](../../PROJECT_MAP.md#bots).

- Этап 2 — power.js рассчитывает скрытую силу героя с equipment или кандидата с baseStats и equipMap. Проверка из корня — `node power.test.cjs 40`.
- Этап 3 — generator.js → `generateBot({level,ap}, {style,ap,outfit,upg})`. Второй аргумент необязателен. Проверка — `node generator.test.cjs`.
- Этап 4 — matchmaking.js подбирает соперников. Проверка — `node matchmaking.test.cjs`. Этап 5 — balancedGroup подбирает составы 2×2 и 3×3, тесты там же.
- Этап 6 — ai.js выбирает действие, personality.js задаёт характер, memory.js хранит завершённые размены. Проверка — `node ai.test.cjs`.

Расчёт ударов остаётся в combat. При подключении каждого файла сверить порядок скриптов в index.html и обновить карту. [План и ограничения](../../docs/BOT_AI.md)