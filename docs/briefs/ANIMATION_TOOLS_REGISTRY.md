# Інструменти анімації та VFX

Навички встановлено локально для Codex у `~/.agents/skills` і Claude Code у `~/.claude/skills`.
Інсталятор копіює інструкції, довідники, пресети й статичні матеріали. Виконувані допоміжні файли та плагіни
залишаються за межами інсталяції.

| Джерело | Перевірений коміт | Навички |
| --- | --- | --- |
| [Scenario Labs](https://github.com/scenario-labs/skills) | `90a863e445c8db41c580fd489842c4e905474efe` | `scenario-roblox-animation`, `scenario-roblox-vfx-audio`, `scenario-roblox-performance` |
| [KanzeroG](https://github.com/KanzeroG/roblox-vfx-animation) | `b8beb10bda5a20054a7b901ab119acbbd5a5d80c` | `roblox-vfx-animation` |
| [Cinematic UI](https://github.com/nipanop/Cinematic-UI-skill) | `c941a66f02c9ea3b887d0295b4662ef1b5757f54` | `cinematic-ui-vfx` |
| [Flatbedj](https://github.com/flatbedj/roblox-skills) | `2472fb1d8aae72630a6a03ddfe1882ff4fb97790` | `roblox-animations` |
| [Keywright](https://github.com/Barenton/keywright) | `4b49e4b46b23da01f6d6493c6f92040a07bb77df` | Перевірено вимоги. Плагін Studio і процес Node.js очікують окремого дозволу. |

Для роботи в Studio використовуй наявний Roblox Studio MCP. Для руху й блендингу починай із
`scenario-roblox-animation`, а `roblox-animations` відкривай лише для додаткової довідки.
Для бойових ефектів починай із `scenario-roblox-vfx-audio`, для текстур і фліпбуків використовуй
`roblox-vfx-animation`, для UI-переходів використовуй `cinematic-ui-vfx`.
Профілювання завантажуй лише за потреби. Запуск сторонніх генераторів і підключення платних API погоджуються окремо.

Інсталятор `scripts/install-animation-skills.ps1` використовує перевірені копії в `.codex-out/skill-review`
і пропускає вже наявні каталоги. Для оновлення перевір зміни джерела й зафіксуй новий коміт в інсталяторі.
Щоб відкотити інсталяцію, перемісти відповідний новий каталог навички за межі обох профілів і перезапусти сесії.
Для двох репозиторіїв без явного LICENSE матеріали залишаються в локальних профілях.
