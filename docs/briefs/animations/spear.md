# Спис (`spear`)

Робимо лише цей клас. Спільні правила й палітра: [README.md](README.md). Референс: аркуш **Spear** (прикріпити в чаті).

## Анімації (робляться в Studio)

| Слот | Дія | Тривалість, с | Animation ID |
|---|---|---|---|
| `attacks[0]` | удар 1 | 0,65 | |
| `attacks[1]` | удар 2 | 0,65 | |
| `attacks[2]` | фінішер | 1,3 | |
| `skill1` (Q) | Piercing Thrust, перезарядка 7 с | 0,4–0,7 | |
| `skill2` (E) | Wide Sweep, перезарядка 11 с | 0,4–0,7 | |
| `dash` (F) | ривок | 0,4 | |
| `backstep` | відскок назад, необов'язково | 0,4–0,5 | |

Атаки й ривок підганяються під цей час (швидкість 0,7–2,5×), скіли грають зі своєю швидкістю.
Маркери: `Charge` (скіли), `Swing`, `VFX`, `Hit`. У скілах `VFX` не пізніше 0,5 с: довше ефект влучання не чекає.
ID вписуються в [combat-animations.ts](../../../src/shared/config/animation/combat-animations.ts).

## VFX (робить Codex)

| Дія | Вигляд ефекту на сервері | Що взяти з аркуша |
|---|---|---|
| звичайні удари й фінішер | дуга удару | Короткий прямий укол, бічний фіолетовий півмісяць, спадний зріз. Кристал лише при підтвердженому важкому контакті. |
| Q Piercing Thrust (`pierce`) | `lunge`, палітра `spear:lunge` | Золоте вістря й фіолетове кільце рухаються вздовж осі уколу, як на skill_pierce. |
| E Wide Sweep (`sweep`) | `spin`, палітра `spear:spin` | Дуга обертається навколо бійця, нижнє кільце згасає. |
| ривок, влучання, крит | спільний шар | Відступ залишає дугу навіть із порожнім слотом backstep. Крит підсвічує ціль золотом. |

Маски spark_streak, crescent_slash_long і thin_shockwave_ring — [власні PNG проєкту, CC0](../../../assets/combat/README.md). Використано наявні ID.

## Промпт для Codex (проходка цього класу, після кроку 1)

```text
Per-class pass: Spear ONLY (class id "spear"). Follow docs/briefs/animations/README.md and
docs/briefs/animations/spear.md, and use the attached Spear reference sheet. Do not touch other classes or server
hitboxes, damage, waves or cooldowns. Animations are made by me in Studio: wire their IDs and markers, never fake
motion in code. Improve only this class's client VFX (swings, finisher, Q, E, dash, hit and crit), keep pools,
culling and "Fewer Effects". Keep build, lint and tests green. Stop and give a short report with a Play checklist.
```

## Перевірка в Play (1 моб)

1. Повне комбо (3 удари): кліп, слід і звук збігаються, фінішер помітно сильніший.
2. Q і E: ефект з'являється в момент `VFX`, числа шкоди на `Hit`.
3. Ривок вперед і назад: без смикання, ефект не лишається висіти.
4. Те саме з «Менше ефектів»: без тряски, спалахів і важких шарів; бій читається.
5. Output: без «not authorized» і «Failed to load animation».
