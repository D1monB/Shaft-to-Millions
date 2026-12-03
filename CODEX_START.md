# CODEX_START (2026-12-03)

Спершу `AGENTS.md` (правила й економія токенів) і `AI_MEMORY.md` (стан). Більше нічого не читай, доки не знаєш задачі.
Стара довга версія в `docs/archive/` і не потрібна.

## Середовище

Node 24, `npm ci`, `rokit install` (rojo, lune). Перед PR: `npm run build`, `npm run lint`, `npm test`. Studio й
Play-тест перевіряє розробник: пиши «має працювати, перевір так: ...».

## Порядок

- Поточна гілка бою: `codex/combat-impact` (PR #67). Нові задачі: `codex/<назва>` і PR у `develop`.
- Задачу з позначкою **[огляд Claude]** не зливай без слова розробника.
- Звіт коротко: файли, результати перевірок, 3–4 дії для Play.

## Черга (повні вимоги в названих брифах)

| Задача | Бриф |
|---|---|
| [огляд Claude] бонуси комплектів броні на сервері | `src/shared/features/armor/set-bonus.ts` |
| руди O1 (56 руд даними, міграція з тестом) | `docs/briefs/ores-catalog.md` |
| спорядження G1–G2 | `docs/briefs/gear-catalog.md` |
| улюбленці P1, аури U1 | `docs/briefs/pets-catalog.md`, `docs/briefs/auras-catalog.md` |
| квести Q1–Q2 | `docs/briefs/quests-catalog.md` |
| [огляд Claude] поведінки мобів healer, summoner, turret, ambush, burrow | `src/shared/config/combat/enemies.ts` |
| [чекає карту] PvP на сервері | `docs/briefs/pvp-arena-plan.md` |

Кроки A, O, G, P, U, Q: розділи в `docs/briefs/weapons-mobs-plan.md` (шукай потрібний, не читай цілком).
