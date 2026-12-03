# CLAUDE.md: Shaft to Millions (робоча назва)

Roblox-гра: видобуток + idle-фабрика на ділянці + підземні світи + бої й рейди + колекція. Читай на початку сесії.

## Спершу прочитай

1. `AI_MEMORY.md`: стан, поточна задача, блокери.
2. `docs/TASK_BACKLOG.md`: задачі за пріоритетом (`/next` бере верхню).
3. Дизайн: `docs/GAME_DESIGN_DOCUMENT.md` (GDD v2, головний опис гри; **[РІШЕННЯ]** ще не підтверджені).
   Інші документи: `docs/README.md` (зміст). Читай лише потрібне.

Редизайн 2026-11-30 почався після відгуку тестерів: «нудно, повільно, довго бігти». Наявний код описує стару гру
(вертикальні шари); його змінюємо поступово за `docs/TECHNICAL_ARCHITECTURE.md`, а не переписуємо.

## Як працюємо разом

- Розробник вміє TypeScript/React, але це **перша гра** на Roblox. Друг робить карту й моделі (Blender → Studio).
- Відповідай **українською**. Код, імена й коментарі в коді **англійською**.
- Малі кроки. Після кожного: що перевірити в Studio (Play-тест) і що має бути видно.
- **Не стверджуй, що щось працює**, поки це не перевірено в Studio. Кажи «має працювати, перевір так: ...».
- Не додавай функцій поза поточною задачею; корисну ідею запропонуй окремо.
- Перед великою фічею або зміною структури: короткий план і згода. Короткі опитування вітаються.
- Пояснюй неочевидні рішення коротко, щоб розробник вивчав Roblox.
- Якщо вимога суперечить правилу безпеки, зупинись і запитай.
- Порядок фаз: `docs/DEVELOPMENT_ROADMAP.md`. Не починай наступну, доки попередня не перевірена.
- **Черга арту:** кожна фіча, якій потрібна 2D- чи 3D-річ (модель, іконка, текстура), додає рядки в
  `docs/briefs/art-queue.md` у тому ж PR: id і шлях, розмір, кольори, стиль, промпт для Meshy чи генератора.
- Задачі: `docs/TASK_BACKLOG.md` (позначки [код] / [модель] / [разом]), рішення: `docs/decisions.md`,
  теги й атрибути моделей: `docs/map-contract.md`.

## Ігрові правила архітектури

- **Сервер вирішує все важливе:** гроші, шкода, видобуток, виробництво, скрині, нагороди. Клієнт лише показує ефекти й надсилає наміри.
- **Усе налаштовується даними** в `src/shared/config`: новий світ, руда, машина чи меч це запис у конфігу. Без «магічних чисел» у логіці.
- **Фабрика:** сервер рахує час і вартість; предмети на стрічці це клієнтський візуальний ефект.
- **Ефекти** на клієнті з object pool. **Мобільні пристрої насамперед** (StreamingEnabled, `docs/MOBILE_PERFORMANCE.md`).
- **Збереження:** прогрес не повинен губитися.

## Обмеження

- **Права:** лише власні назви, персонажі й дизайни. Аніме-стиль можна, чуже аніме, ігри, бренди чи людей ні.
  Не використовуй чужі моделі, аудіо чи зображення без права на це.
- **Платні випадкові предмети** (`docs/chests.md`, `docs/COMPLIANCE.md`, рішення 057): шанси показуються завжди.
  Скрині й обертання за кристали теж платні випадкові для тих, хто купує кристали; для гравців з
  `ArePaidRandomItemsRestricted` набори кристалів приховані й відхиляються. Гроші ніколи не купують випадкове.
  Гра проходиться без Robux.
- Гра зрозуміла з перших секунд: одна чітка підказка «що далі», складне відкривається поступово.

---

# Technical rules

## Division of work

- The developer owns all code. Models, map and design are made by the friend in Blender / Roblox Studio.
- Scripts live in Git and sync through Rojo. Map and models are NOT edited through this repo's code.
- Never edit binary place files (.rbxl / .rbxm). Models are consumed through documented paths only
  (agree on the Workspace path / names with the map author and record them in `docs/`).
- Roblox Studio MCP (if registered) is READ-ONLY for Claude: inspect the game tree, scripts and Output.
  Tools that change the place or the account are denied in `.claude/settings.json`.
  Exception, chosen by the developer: `user_mouse_input`, `user_keyboard_input` and `character_navigation` need
  confirmation (`ask`), so Claude can click through the game UI in Play mode to test it. Use them only in Play mode, on
  the game's own UI, never on Studio's own windows, publish or settings dialogs.

## Stack

roblox-ts 3.0.0 (TypeScript exactly 5.5.3), Rojo 7.7.1, Lune 0.11.1 (via Rokit), @rbxts/lunit for tests,
ESLint + Prettier, GitHub Actions + Dependabot. Editor: VS Code. Node ≥ 24.

## Commands (keep this list current)

- `rokit install`: install pinned CLI tools from `rokit.toml` (rojo, lune). Once per machine / after changes.
- `npm ci`: install npm dependencies exactly as locked.
- `npm run build`: `rbxtsc` (TypeScript → Luau in `out/`)
- `npm run watch`: `rbxtsc -w`
- `npm run lint`: `eslint . && prettier --check .`
- `npm run format`: Prettier write + ESLint autofix
- `npm test`: build, then run unit tests headless under Lune
- `npm run audit`: `npm audit --audit-level=moderate`
- `npx skills install`: restore third-party agent skills from `skills-lock.json` (pinned commits) into `.agents/skills` and link them for Claude Code. Review a skill before adding it: it runs with full agent permissions.
- `rojo serve`: live sync to Studio (run together with `npm run watch`), Studio Rojo plugin → Connect (port 34872)
- Before finishing any task: build, lint and tests must all pass.

## Architecture: feature slices, adapted to Roblox

Roblox has three runtimes (server, client, shared), so the top level is split by runtime and each runtime is split by feature.

    src/
      shared/   config/  features/<feature>/  lib/   # both sides: NO secrets, NO trust decisions
      server/   app/  features/<feature>/  lib/       # authoritative logic, data, validation
      client/   app/  features/<feature>/  lib/       # input, camera, UI, effects only

Rules:

1. A feature exposes only its `index.ts`. Never import another feature's internals (ESLint enforces it).
2. Dependency direction: `app` → `features` → `lib`. Features talk through their public API or events.
3. Pure game logic (formulas, prices, production timing, state machines, validation) lives in `shared/features/*`
   with NO Roblox API calls, so it can be unit tested without Studio.
4. Game content (layers, ores, machines, pickaxes, bags, shoes, chests) is DATA in `src/shared/config/*`,
   not hard-coded in logic. Balance numbers of a feature live in its `tuning.ts`.
5. Small files, clear names, no clever tricks. Readability beats brevity. Comments explain WHY.
6. No `any`, no non-null assertions without a comment, strict TypeScript.
7. `app/` only starts services/controllers in a fixed order (`main.server.ts`, `main.client.ts`).
8. A feature with more than about 12 files groups them into subfolders by meaning (`combat/fight`, `combat/arena`, `combat/mobs`).
   `index.ts`, `network.ts` and `tuning.ts` stay at the feature root, tests stay next to their code. A file in a subfolder
   imports only inside its own feature (`../x`), never `../../other` (ESLint enforces it).

Features: one folder per feature under `src/*/features/` (list the folders; don't rely on a list here).
Details: `docs/architecture.md`, numbers: `docs/economy.md`.

## Security rules (highest priority)

### Authority

- The SERVER decides everything: mining yield, ore value, sales, currency, inventory/bag, production, chest rolls, progression.
- The client sends intent only and renders results. Never trust client-supplied values (amounts, prices, position, cooldowns, IDs).

### Every RemoteEvent / RemoteFunction handler MUST

- Validate argument count and types at runtime with `typeIs` / `@rbxts/t` (TypeScript types do not exist at runtime).
- Validate ranges, enums, NaN/inf, and that referenced instances/IDs exist and belong to the player.
- Check game-state legality (in range of the ore/machine, bag not full, owns the machine, cooldown ready, can afford).
- Be rate limited per player (`shared/lib/rate-limiter.ts`); reject and log abuse (UserId only, rate-limited logging).
  Never throw on bad input from a client, just drop it.
- Never return data the player must not see.

### Player data

- ProfileStore with SESSION LOCKING. One live session per player, no raw DataStore writes for profiles.
- Data schema is versioned. Every schema change ships with a migration and a test. Never break old saves.
- Profile writes happen only on the server. Release the profile on leave and on server shutdown (BindToClose).
- Operations that move value (sell, buy, craft/produce, chest open, store/withdraw from camp storage) must be atomic, to prevent duplication.
- Robux purchases go through `MarketplaceService.ProcessReceipt`, granted exactly once and saved before returning `PurchaseGranted`.
- Store the minimum data needed. No personal information beyond the Roblox user ID. Do not log personal data.

### Secrets and supply chain

- No keys, cookies or tokens in the repo, ever. `.env` is git-ignored; GitHub Actions secrets in CI.
- Do not read, print or commit `.env` or any secrets file.
- Pin dependencies with the lockfile. Add a new package only with a stated reason.
- Run `npm audit` in CI. Dependabot and GitHub secret scanning are enabled.

## Testing

- Pure logic in `shared/features/*` and `shared/lib/*` must have unit tests, including BAD input (wrong types, out of range, NaN, `math.huge`, spam, duplicates).
- Every bug fix gets a regression test.
- Runner: `@rbxts/lunit` under Lune via `scripts/run-tests.luau`. Test files: `*.test.ts` next to the code,
  one class per file, `export = ClassName`. Rojo ignores `*.test.luau`, so tests never ship in the game.
- Code that needs Roblox (DataStore, Players) is tested through ports (interfaces) with fakes.
- CI runs build, lint, tests, `rojo build` and audit on every pull request.

## Git workflow

- `main` = stable releases, `develop` = integration. Short-lived branches `feat/...`, `fix/...`, `chore/...` from `develop`, merged by PR.
- `main` and `develop` are protected: PR only, CI must pass.
- Small commits, clear messages (`feat(mining): add ore node hit`). Do not commit `out/`, `node_modules/`, `.env`, `.rbxl`.
- Game decisions are recorded in `docs/decisions.md` (numbered log: what and why).

## Token efficiency

- Never read or search `docs/archive/` (old reports, research, plans) unless the developer asks.

- Never read `node_modules/`, `out/`, `include/` or `package-lock.json` (blocked in `.claude/settings.json`).
- `docs/decisions.md` is large: grep it by number or keyword, never read it whole. Read other docs only when the task needs them.
- Show only failing lines of build/lint/test output. `/pre-pr` does this for the four gates.
- Project skills: `/pre-pr`, `/new-feature <name>`, `/next` (one full task cycle with the agent team), `/trends` (monthly trend review),
  `/new-weapon` (add a weapon, skill or enemy end to end), `/combat-animation` (poses, effects, textures, hit reactions,
  sounds and Play-video review; tools in `docs/tools/`).
  Third-party (reviewed, pinned in `skills-lock.json`): `roblox-ui`, `roblox-networking`, `roblox-luau`, `roblox-datastores`,
  `roblox-simulator-economy`, `roblox-studio-workflow`, `roblox-physics`, `roblox-characters`, `game-ui-ux`,
  `performance-optimization`, `level-design`, `input-systems`, `find-skills`.
  They are advice; where they disagree with this file (e.g. `execute_luau`, plain-Luau examples), this file wins.
- A hook formats edited files with Prettier automatically; do not spend turns on formatting.
- Subagents: `security-reviewer` (read-only; run after changes to remotes, player data, inventory, currency,
  mining, production or chests, and before a PR) and `test-writer` (lunit tests incl. bad input for pure logic).
  Also: `exploit-hunter` (cheater mindset, before PRs on value/movement), `balance-analyst` (after price/config changes),
  `game-designer` (ideas only), `ui-reviewer` (after any src/client/**/*.tsx change: phone fit, touch, glyphs, ui-kit),
  `studio-verifier` (when Studio is open: Rojo sync, Output errors, screenshots; read-only MCP),
  `playtest-planner` (the Ukrainian "what to check in Studio" list after each step), `docs-keeper` (updates docs/ only, after a feature).
  Redesign team: `producer` (next task, splitting, backlog/AI_MEMORY), `trend-analyst` (web research → docs/research/),
  `art-brief-writer` (model briefs for the map author → docs/briefs/), `ui-designer` (builds phone-first UI),
  `compliance-reviewer` (Roblox policy, PolicyService, regions, IP; before store/random/social PRs and publishing),
  `perf-auditor` (mobile performance, read-only Studio MCP).

## Roblox / roblox-ts pitfalls

- Luau reserved words cannot be TS identifiers: `next`, `until`, `end`, `repeat`, `then`. Rename (`updated`, `endsAt`).
- Use `.size()` on arrays, `typeIs(x, "number")` instead of `typeof`, `x === x` to reject NaN.
- Float error: `10 + 1.2 - 10 !== 1.2`. Compare with tolerance in tests.
- Network ownership: the client moves its own character, so everything fairness-critical (money, bag, cooldowns) stays on the server.
- Wrap per-player work in `Heartbeat` in `pcall`, so one failure does not stop everyone.
- Only animations owned by the experience owner/group play; plan animation ownership with the map author.

## First step in a new session

Read `AI_MEMORY.md`, check `git status` and propose the next small task. Do not jump into a large implementation.
