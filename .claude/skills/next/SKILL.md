---
name: next
description: Run one full development cycle on the next backlog task - pick, plan, get consent, implement, test, review with the right agents, play-test checklist, docs and memory. Use when the developer says "/next", "далі", "наступна задача" or wants the team to continue the roadmap.
disable-model-invocation: true
---

One task per run. Stop and ask whenever a step needs the developer.

1. **Стан.** Read `AI_MEMORY.md` and `docs/TASK_BACKLOG.md`. Run `git status` and `git branch --show-current`.
   Uncommitted work that is not yours: stop and ask.
2. **Вибір.** Take the first unchecked task. If it is blocked by a **[РІШЕННЯ]** in `docs/GAME_DESIGN_DOCUMENT.md`,
   ask the developer with AskUserQuestion (options + your recommendation) instead. If it is too big, run the `producer`
   agent to split it, then continue with the first piece.
3. **Модель потрібна?** If the task needs new models, run `art-brief-writer` first and tell the developer the brief
   path for the friend. Code may go ahead with placeholders only if `docs/map-contract.md` allows it.
4. **План.** Objective, files, approach, risks, tests (5-10 lines, Ukrainian). For a big feature or a schema/persistence
   change: wait for consent. Small task: continue.
5. **Гілка.** From `develop`: `feat/...`, `fix/...` or `chore/...`. Never commit on `develop` or `main`.
6. **Реалізація.** Pure logic in `shared/features/*` with tests first (`test-writer` for bad-input cases). Config in
   `src/shared/config/*`. UI through `ui-designer` when the panel is new.
7. **Перевірка.** Run `/pre-pr` gates (build, lint, test, audit). Fix until green.
8. **Рев'ю агентами** (only the relevant ones, in parallel):
   - money, bag, remotes, profile, chests, raids → `security-reviewer` + `exploit-hunter`
   - prices/config → `balance-analyst`
   - `src/client/**/*.tsx` → `ui-reviewer`
   - store, random rewards, player text, social → `compliance-reviewer`
   - new world/zone/arena, loops, effects → `perf-auditor`
   Fix real findings; list the rest.
9. **Studio.** If Studio is connected, run `studio-verifier`. Then `playtest-planner` for the Ukrainian checklist.
10. **Документи.** `docs-keeper` (roadmap, decisions draft, contract), tick the task in `docs/TASK_BACKLOG.md`,
    add a line to `docs/CHANGELOG.md`, update `AI_MEMORY.md` (current task, next task, blockers).
11. **Коміт.** Small commit with a clear message. Push and PR only if the developer asked for it in this session.
12. **Звіт.** Ukrainian, short: what changed, what passed, what is NOT verified, the Studio checklist, the next task.
