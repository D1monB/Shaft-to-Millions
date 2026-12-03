# CODEX_START: усе, що треба Codex, щоб вести проєкт (2026-12-02)

**2026-12-03: анімації тепер робимо лише в Studio. Спершу прочитай [codex-animations.md](../briefs/codex-animations.md):
гілка, стан і слоти. Те, що нижче говорить про `codex/base` для бою, пози `combat-poses.ts` і номер рішення, застаріло.**

Цей файл для Codex у застосунку ChatGPT, який працює з репозиторієм `D1monB/Shaft-to-Millions` на GitHub.
Розробник пише українською й чекає відповіді українською. Код, імена й коментарі англійською.

## 1. Що це за проєкт

Roblox-гра «Shaft to Millions»: видобуток руди, idle-фабрика на ділянці, підземні світи, бої на арені й рейди,
колекція (зброя, броня, улюбленці, аури). Стек: roblox-ts 3.0.0 (TypeScript 5.5.3 компілюється в Luau), Rojo 7.7.1,
юніт-тести під Lune 0.11.1 через `@rbxts/lunit`, ESLint і Prettier, React UI (`@rbxts/react`).
Розробник уперше робить гру на Roblox. Карту й моделі робить друг у Blender і Studio.

Обов'язково прочитай перед першою зміною (у такому порядку):
1. `CLAUDE.md`: усі правила проєкту (архітектура, безпека, тести, git). Це головний документ правил.
2. `AGENTS.md`: короткий підсумок правил.
3. `AI_MEMORY.md` і `docs/archive/briefs/handoff-2026-12-02.md`: що зроблено і що ні.
4. `docs/decisions.md`: журнал рішень. Шукай за номером чи словом, не читай цілком (останнє рішення 134).

## 2. Середовище (хмарний Codex)

Встановлення, як у CI (`.github/workflows/ci.yml`):
- Node 24 і `npm ci`.
- Rokit (`rokit install`) ставить `rojo` і `lune` з `rokit.toml`. Без Lune тести не запустяться.

Перевірки, які мають пройти перед кожним PR:
```
npm run build
npm run lint
npm test
```
Зараз 1005 тестів зелені. Якщо Lune чи Rokit у середовищі недоступні, скажи про це розробнику прямо, не пропускай тести мовчки.

Studio і Play-тест тобі недоступні: перевіряє розробник. Тому ніколи не пиши «працює», пиши «має працювати, перевір так: ...».

## 3. Стан репозиторію

- `main` стабільні релізи, `develop` інтеграція. Обидві захищені: лише PR і зелений CI. Не пуш у них напряму.
- Гілка **`codex/base`** містить усе ще не злите. Починай з неї:
  - PR #64: шар частинок для ударів (`client/features/combat/effects/particles.ts`, `config/animation/particle-kinds.ts`, `element-looks.ts`);
  - `feat/vfx-trails`, `feat/vfx-polish`: двошаровий слід зброї, палітра кинджалів (фіолетовий і бірюзовий), підписи скілів Q/E/F, пил ривка, віяло смуг і кільцеві імпульси на сильних моментах, сяйво влучання, візуальний крок тіла в ударі (`LUNGE_STUDS` у `combat-poses.ts`), 5 порожніх слотів текстур, виправлення логіки PvP;
  - PR #65: `AGENTS.md`, `docs/briefs/codex-workflow.md`, `docs/briefs/delegation.md`.
- 2026-12-02 GitHub Actions мав аварію, тому нічого з цього ще не злито.

## 4. Порядок роботи

- Одне завдання = одна гілка `codex/<коротка-назва>` (від `develop`, а поки вона не містить `codex/base`, від `codex/base`) = один PR у `develop`.
- Малі коміти, повідомлення як `feat(armor): apply set bonuses to health`.
- PR з позначкою **«потрібен огляд Claude»** не зливай без слова розробника.
- Нова річ, якій потрібна модель, іконка чи текстура: рядки в `docs/briefs/art-queue.md` у тому ж PR.
- Нове рішення гри: запис у `docs/decisions.md` (наступний номер 135).
- Питання до розробника записуй у `docs/briefs/questions-for-developer.md` і пиши їх у звіті.
- Після кожного завдання короткий звіт українською: що змінено (файли), результати build, lint, test, і список «що перевірити в Play» (3–4 дії на 15 секунд).

## 5. Правила, які не можна порушувати (повністю в `CLAUDE.md`)

- **Сервер вирішує все важливе**: гроші, шкода, видобуток, речі, нагороди. Клієнт лише показує й надсилає наміри.
- Кожен RemoteEvent: перевірка кількості й типів аргументів, діапазонів, NaN і нескінченності, що річ належить гравцеві, ліміт частоти (`shared/lib/rate-limiter.ts`). На поганий ввід не кидати помилку, просто відкинути.
- Контент це **дані** в `src/shared/config`. Чиста логіка в `src/shared/features/*` без Roblox API і з тестами, зокрема на поганий ввід.
- Функція (feature) імпортує іншу лише через її `index.ts`. Файл у підпапці імпортує лише в межах своєї функції.
- Зміна схеми профілю: нова версія `CURRENT_SCHEMA_VERSION` (зараз 11), міграція і тест. Старі збереження не ламати.
- Зарезервовані слова Luau не можна як імена: `end`, `next`, `local`, `repeat`, `until`, `then`, `self`. На масивах `.size()`, не `.length`; немає `lastIndexOf`; `typeIs(x, "number")`; без `any` і `LuaTuple`.
- Не чіпати `.claude/settings.json`, `.env`, `out/`, `node_modules/`, файли `.rbxl` і `.rbxm`. Не публікувати гру. Жодних ключів у репозиторії.
- Платні випадкові предмети: шанси показуються завжди, `PolicyService` для обмежених гравців (`docs/COMPLIANCE.md`).
- **Нові пакети, плагіни чи навички не ставити без погодження розробника** (вони працюють з повними правами). Вже перевірені навички описані в `skills-lock.json` (roblox-ui, roblox-networking, roblox-luau, roblox-datastores, roblox-simulator-economy, roblox-physics, roblox-characters, game-ui-ux, performance-optimization, input-systems): якщо вони є в `.agents/skills`, читай їхній `SKILL.md` перед роботою в темі. Навички проєкту лежать у `.claude/skills/` (наприклад `combat-animation`, `new-weapon`): це звичайні інструкції.

## 6. Черга завдань (по порядку)

Позначки: **[сам]** роби й відкривай PR; **[огляд Claude]** роби, але в PR напиши «потрібен огляд Claude»; **[чекає]** не починай.

| # | Завдання | Де | Готово, коли |
|---|---|---|---|
| 1 | **[сам]** Злиття: PR з `codex/base` у `develop`, коли CI запрацює (`gh run list`) | | CI зелений, PR злито |
| 2 | **[сам]** Правки ефектів за Play-відгуком розробника: яскравість сліду, ширина віяла, кроки `LUNGE_STUDS`. Серверну логіку шкоди, хитбоксів, хвиль і кулдаунів не чіпати | `src/client/features/combat/effects/*`, `src/shared/config/animation/*` | «Менше ефектів» вимикає все нове; тести зелені |
| 3 | **[сам]** Нові текстури, коли розробник їх дасть (id `rbxassetid://...`): вписати в `src/shared/config/animation/combat-art.ts`, слоти `thin_shockwave_ring`, `crescent_slash_long`, `cross_slash`, `leaf_shard`, `crystal_shard`. Промпти для генерації в `docs/briefs/combat-assets.md` | | тест `combat-art.test.ts` |
| 4 | **[огляд Claude]** Бонуси комплектів броні на сервері: здоров'я, шкода, крит, швидкість, перезарядка ривка, регенерація, шкода навичок, руда | `src/shared/features/armor/set-bonus.ts` (`armorBonuses` вже є й протестована), сервери armor, combat, movement, mining | тести; межі не обходяться (`DEFENSE_CAP`, межі швидкості); рішення в журналі |
| 5 | **[сам]** Руди O1: 56 руд даними; 6 старих id без змін; там, де руда зберігається, нова версія схеми | `docs/briefs/ores-catalog.md`, `docs/briefs/weapons-mobs-plan.md` (розділ руди), `src/shared/config/world/ores.ts`, `worlds.ts` | тест «кожна руда в рівно одному світі й зоні»; міграція з тестом |
| 6 | **[сам]** Спорядження G1–G2: назви в 4 мовах (en, uk, ru, pl), поле `perk`, чиста функція «які фішки має гравець» | `docs/briefs/gear-catalog.md`, `src/shared/config/gear/*`, `src/shared/features/gear/perks.ts` | тести з поганим вводом |
| 7 | **[сам]** Улюбленці P1 і аури U1: дані, назви, межі бонусів | `docs/briefs/pets-catalog.md`, `docs/briefs/auras-catalog.md` | тести меж |
| 8 | **[сам]** Квести Q1–Q2: навчальний ланцюжок (5–8 кроків) замість `c_*` | `docs/briefs/quests-catalog.md`, `src/shared/config/goals/quests.ts` | тест міграції |
| 9 | **[огляд Claude]** Решта поведінок мобів: `healer`, `summoner`, `turret`, `ambush`, `burrow` | `src/shared/config/combat/enemies.ts`, `src/server/features/combat/battle.ts` | чиста логіка з тестами; попередження атаки не менше 0,5 с |
| 10 | **[чекає]** PvP на сервері (P2): потрібні карта й арена від друга і огляд Claude. Вимоги в кінці `docs/briefs/pvp-arena-plan.md` | | |
| 11 | **[чекає]** Баланс зброї (стіна на хвилі 40) після Play-тесту розробника | | |

Деталі кожного кроку (A, O, G, P, U, Q) у `docs/briefs/weapons-mobs-plan.md`.

## 7. Перше, що зробити

1. Прочитай файли з розділу 1.
2. Перейди на `codex/base`, `npm ci`, `rokit install`, запусти build, lint, test і скажи розробнику результат.
3. Почни з завдання 1 (або 2, якщо CI ще лежить).
