# План для Codex (2026-12-02)

Ліміт Claude на цей тиждень закінчився, тому реалізацію веде Codex. Claude повернеться для огляду складних місць.
Перед стартом прочитай: `AGENTS.md`, `CLAUDE.md`, `AI_MEMORY.md`, `docs/archive/briefs/handoff-2026-12-02.md`,
`docs/briefs/codex-workflow.md`. Рішення гри: `docs/decisions.md` (шукай за номером, не читай цілком, останнє 134).

## Стан на старт

- Гілка **`codex/base`** містить усе незлите: PR #64 (частинки), гілки `feat/vfx-trails`, `feat/vfx-polish`
  (ефекти, рух тіла, нові слоти текстур, виправлення PvP) і PR #65 (`AGENTS.md`, цей порядок роботи). Починай з неї.
- `develop` захищена: злиття лише через PR із зеленим CI. GitHub Actions 2026-12-02 мав аварію; перевір `gh run list`.
- Перевірки перед кожним PR: `npm run build`, `npm run lint`, `npm test` (зараз 1005 тестів).
- На Windows PowerShell заборонені `.ps1`: викликай `npm.cmd`, `codex.cmd`, `npx.cmd`.

## Крок 0. Інструменти (один раз)

1. `npx.cmd skills install`: відновлює вже перевірені навички з `skills-lock.json` у `.agents/skills`
   (roblox-ui, roblox-networking, roblox-luau, roblox-datastores, roblox-simulator-economy, roblox-studio-workflow,
   roblox-physics, roblox-characters, game-ui-ux, performance-optimization, level-design, input-systems). Читай
   `SKILL.md` потрібної перед роботою в її темі. Навички проєкту для Claude лежать у `.claude/skills/` (наприклад
   `combat-animation`, `new-weapon`): це звичайні інструкції, їх теж можна читати.
2. **Нові плагіни, навички чи пакети без погодження розробника не ставити.** Вони працюють з повними правами. Якщо щось
   потрібне, запиши назву, джерело й причину в `docs/briefs/questions-for-developer.md` і чекай відповіді.
3. Roblox Studio MCP (якщо підключиш) лише для читання; правила в `CLAUDE.md`, розділ «Division of work».

## Крок 1. Злиття (коли CI працює)

1. Відкрий PR з `codex/base` у `develop` (або злий по черзі #64, #65 і гілки ефектів). Чекай зеленого CI.
2. Після злиття: `develop` в робочу папку, запусти `rojo serve` і `npm run watch` для розробника.

## Крок 2. Черга завдань (малими PR, гілка `codex/<назва>` від `develop`)

Позначки: **[сам]** можна робити повністю; **[огляд Claude]** зроби, але в PR напиши «потрібен огляд Claude» і не
зливай, поки розробник не скаже; **[чекає]** не починати.

| # | Завдання | Файли й документи | Готово, коли |
|---|---|---|---|
| 1 | **[сам]** `scripts/ask-codex.ps1`: у режимі `review` сам збирати вміст переданих файлів у запит (на цьому ПК пісочниця read-only блокує читання файлів) | `scripts/ask-codex.ps1`, `docs/briefs/codex-workflow.md` | параметр `-Files`, приклад у гайді |
| 2 | **[сам]** Ефекти, Play-правки від розробника: яскравість сліду, ширина віяла, кроки `LUNGE_STUDS`, якщо він скаже, що щось не так | `src/client/features/combat/effects/*`, `src/shared/config/animation/*` | build/lint/test, «Менше ефектів» вимикає все нове |
| 3 | **[сам]** Нові текстури, коли розробник їх дасть: очистити `docs/tools/clean_texture.py`, завантажити, вписати id у `combat-art.ts` (слоти `thin_shockwave_ring`, `crescent_slash_long`, `cross_slash`, `leaf_shard`, `crystal_shard`) | `src/shared/config/animation/combat-art.ts`, навичка `.claude/skills/combat-animation/SKILL.md` | тест `combat-art.test.ts` |
| 4 | **[огляд Claude]** Бонуси комплектів броні на сервері: здоров'я, шкода, крит, швидкість, перезарядка ривка, регенерація, шкода навичок, руда | `src/shared/features/armor/set-bonus.ts` (`armorBonuses`), сервіси armor/combat/movement/mining | чиста частина з тестами; ліміти не обходяться (DEFENSE_CAP, межі швидкості); рішення в `docs/decisions.md` |
| 5 | **[сам]** Руди O1: 56 руд даними, 6 старих id без змін, підняття схеми там, де руда зберігається | `docs/briefs/ores-catalog.md`, `src/shared/config/world/ores.ts`, `worlds.ts`, міграція профілю | тест «кожна руда в рівно одному світі й зоні», міграція з тестом |
| 6 | **[сам]** Спорядження G1–G2: назви в 4 мовах, поле `perk`, чиста функція «які фішки має гравець» | `docs/briefs/gear-catalog.md`, `src/shared/config/gear/*`, `src/shared/features/gear/perks.ts` | тести з поганим вводом |
| 7 | **[сам]** Улюбленці P1 і аури U1: дані, назви, межі бонусів | `docs/briefs/pets-catalog.md`, `docs/briefs/auras-catalog.md` | тести меж |
| 8 | **[сам]** Квести Q1–Q2: навчальний ланцюжок замість `c_*` | `docs/briefs/quests-catalog.md`, `src/shared/config/goals/quests.ts` | тест міграції; вкладається в 10 хвилин |
| 9 | **[огляд Claude]** Решта поведінок мобів: `healer`, `summoner`, `turret`, `ambush`, `burrow` | `src/shared/config/combat/enemies.ts`, `src/server/features/combat/battle.ts` | чиста логіка з тестами, попередження ≥ 0,5 с |
| 10 | **[сам]** Кожна нова 2D/3D річ: рядки в `docs/briefs/art-queue.md` у тому ж PR | | |
| 11 | **[чекає]** PvP P2 (сервер): потрібні карта й арена від друга (≈ 4 дні) і огляд Claude. Вимоги в кінці `docs/briefs/pvp-arena-plan.md` | | |
| 12 | **[чекає]** Баланс зброї (стіна на хвилі 40): лише після Play-тесту розробника | | |

## Правила, які не можна порушити

- Сервер вирішує все важливе (гроші, шкода, речі). Кожен RemoteEvent: перевірка типів, діапазонів, NaN, ліміт частоти.
- Зміна схеми профілю: нова версія + міграція + тест. Старі збереження не ламати.
- Не чіпати `.claude/settings.json`, `.env`, `out/`, `node_modules/`, файли `.rbxl`/`.rbxm`. Не публікувати гру.
- Розробнику відповідай українською, коротко. Не кажи «працює», поки він не перевірив у Studio; давай список «що
  перевірити в Play». Питання записуй у `docs/briefs/questions-for-developer.md`.
- Один PR = одне завдання. Не злий PR з позначкою «огляд Claude» без слова розробника.

## Перше повідомлення, яке розробник вставляє в Codex

```
Прочитай AGENTS.md і docs/archive/briefs/codex-plan.md. Перейди на гілку codex/base. Зроби крок 0, потім завдання 1 з черги.
Після кожного завдання: build, lint, test, коміт на гілці codex/<назва>, push, PR у develop і короткий звіт українською
з переліком, що перевірити в Play.
```
