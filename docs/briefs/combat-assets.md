# Бойові ассети: що завантажити і куди вписати

Усе робиться нами, без друга. Поки поле порожнє, гра малює ефекти кодом, як зараз, а порожній звук має запасний.

## 1. Звуки (Creator Store)

Шукай ТІЛЬКИ в ліцензованих бібліотеках (ProSoundEffects, RBLXEssentials). Звуки з ігор (Silksong, Xenoblade, JJS,
«Blox Fruits fan made» тощо) не бери: це порушує правило проєкту. id клади сюди:
[sounds.ts](../../src/shared/config/ui/sounds.ts), у `SOUNDS`, поле `assetId` (формат `"rbxassetid://123"`).

Порожній `assetId` = вільний слот, нічого не ламається: клієнт бере запасний звук (колонка «Якщо порожньо»).
Кожен слот сам трохи міняє висоту й гучність при кожному відтворенні (`speedSpread`, `volumeSpread`), тому
один звук на швидкій серії не звучить копією.

| Слот у SOUNDS | Коли грає | Що шукати (англійською) | Довжина | Якщо порожньо |
|---|---|---|---|---|
| `swingLight` | легкий удар (натискання) | sword swish quick, blade air slice light | 0,10–0,25 с | зараз: Aluminum Swishes 1 |
| `hitLight` | влучання легким ударом | light flesh hit, soft melee impact, small slash hit | 0,08–0,20 с | `hit` |
| `finisher` | замах останнього удару серії | heavy whoosh low, big blade swing, wide air sweep | 0,25–0,45 с | зараз: whoosh з пітчем 0,95 |
| `hitHeavy` | влучання фінішера та скілів | heavy impact punch, big hit boom short, slam hit | 0,2–0,4 с | `hit` |
| `crit` | будь-який крит | critical impact sharp, metal clang hit, power strike | 0,2–0,4 с | зараз: Metal Impacts 5 |
| `skillQ` | скіл Q (flurry) | rapid slashes flurry, multi swish fast, blade barrage | 0,3–0,6 с | звук вигляду скіла (`skillWide`) |
| `skillE` | скіл E (shadow step) | dash slash zip, teleport whoosh short, blink strike | 0,15–0,35 с | звук вигляду скіла (`skillWide`) |
| `dash` | ривок (F) | quick dash whoosh, air zip rush, dodge swish | 0,10–0,20 с | зараз: whoosh з пітчем 2 |

`skill`, `skillWide`, `skillHeavy` лишаються для інших класів зброї. Слота «1» в коді немає (це перемикач
хотбара), тому він без окремого звуку.

Як вставити після прослуховування: послухай у Studio (Toolbox → Audio → Creator Store → ProSoundEffects), скопіюй id,
встав у `assetId`. Висоту міняй полем `speed` (0,5–2), гучність `volume`. Розкид: `speedSpread` до 0,25 і
`volumeSpread` до 0,3 (тест це перевіряє). Якщо звук не подобається, залиш `""`.

Звуки не вимикаються перемикачем «Менше ефектів» (це не ефекти екрана), їх вимикає лише налаштування звуку.

## 2. Текстури ефектів (Meshy або інший генератор)

Прозорий PNG, білі або світло-сірі форми, 512×512, без тексту. Поклади файли в `docs/concept/ui-art/combat/` (ця папка
в .gitignore), назви точно як нижче. Завантажити як Image/Decal і взяти id; клади сюди:
[combat-art.ts](../../src/shared/config/animation/combat-art.ts), у `COMBAT_ART`.

### Вже підключено в код (з'являється, щойно вставиш id)

| Слот | Де в коді | Що малює | Пріоритет |
|---|---|---|---|
| `crescent_slash` | `slashSprite` в effects.ts, лише удари з дугою до 200° | плаский півмісяць перед гравцем, нахил залежить від боку удару | 1 (мінімум) |
| `spark_streak` | `feelImpact`, на кожному влучанні | промінь іскри, росте на фінішері | 1 (мінімум) |
| `hit_flash_glow` | `feelImpact`, на кожному влучанні | м'який спалах, 4,5 студа, на фінішері ×1,5 | 1 (мінімум) |
| `eight_point_starburst` | `feelImpact`, лише на крит | зірка 8 променів, золота | 2 |

Усі текстурні шари пропускаються при «Менше ефектів». Вони лежать ПОВЕРХ звичного коду, тому без текстури бій
виглядає як раніше.

### Ще НЕ підключено (id можна накопичувати, код додам окремим кроком)

`speed_lines` (ривок), `thin_shockwave_ring` (slam/spin на землі), `soft_smoke_puff` (приземлення, ривок),
`energy_swirl` (скіли Q/E, заряд). Для них немає місця в коді, і я не додавав його наосліп.

Якщо `crescent_slash` на відео виглядає дзеркально або повернутий, скажи: це одна зміна в `slashSprite`
(кут або `Rotation` декаля).

### Що є в Studio зараз

У `ServerStorage` немає ні `WeaponTemplates`, ні шаблонів бойових ефектів, емітерів чи трейлів. Є лише
`SimulatorIconPack` з частинами іконок (для UI, не для бою). Тож клинки це плейсхолдер у коді
(`weapon-visual.ts`), а текстури чекають твоїх PNG.

## 3. Що підкручувати у відчутті

- Сила кожного удару: [combat-fx.ts](../../src/shared/config/animation/combat-fx.ts), таблиця `FEEL` (тряска, хітстоп, поле зору, спалах).
  Загальна гучність тряски: `SHAKE_STUDS` в [effects.ts](../../src/client/features/combat/effects/effects.ts).
- Кути поз: [combat-poses.ts](../../src/shared/config/animation/combat-poses.ts), `POSE_SIGNS` (знаки по суглобах) і `POSE_STRENGTH`
  (загальна «розтягнутість»). Власні кути кожного руху в тому ж файлі. Плавність переходів між ключами:
  `EASE_AMOUNT` в [poses.ts](../../src/shared/features/combat/poses.ts) (0 = прямі лінії, 1 = старе гальмування на кожному ключі).

## 4. Звуки, підключені 2026-12-02 (треба послухати в Play)

Усі від ProSoundEffects (ліцензовані). Якщо слот не подобається, постав `""`, і спрацює запасний.

| Слот | Звук | id |
|---|---|---|
| `hitLight` | Shield Clang As Hit Metal Sword Hubcap 1, швидкість 1,5 | 9119072660 |
| `hitHeavy` | Shield Clang As Hit Metal Sword Hubcap 2, швидкість 0,85 | 9119072674 |
| `skillQ` | Wood Whoosh Slicing Air Quick Swings 4, швидкість 1,3 | 9120972321 |
| `skillE` | Swish Suck Reversed Metallic Swoosh Impact 2, швидкість 1,2 | 9119707271 |
| `dash` | Synth Air Whoosh Cheesy Karate Style Swishes 13 | 9126047581 |

## Status of texture slots (2026-12-02, decision 134)

Filled (uploaded): `crescent_slash`, `eight_point_starburst`, `speed_lines`, `soft_smoke_puff`, `spark_streak`,
`energy_swirl`, `hit_flash_glow`. Empty: `thin_shockwave_ring` (rings are code-drawn discs until it exists).
The weapon ribbon and every particle use these pictures; an empty slot falls back to the textures that ship with Roblox.

Still wanted (white or light grey on transparent, 512x512, no text, soft edges): a thin ring with a soft inner edge
(`thin_shockwave_ring`), a long tapered crescent slash with a feathered tail (`crescent_slash_long`), an X cut
(`cross_slash`), a leaf shape (`leaf_shard`) and a small hexagonal crystal shard (`crystal_shard`). Sounds: final hit and
skill sounds are still the shared placeholders.

### Prompts for the five wanted pictures (512x512, white on transparent, no text, soft feathered edges)

| Slot | Where it is used | Prompt |
|---|---|---|
| `thin_shockwave_ring` | ground ring under a crit or a finisher (grows and fades) | `a thin glowing ring seen from above, soft feathered outer and inner edge, slightly brighter at the outer rim, fine dust fading at the edges, pure white on transparent background, centered, no text` |
| `crescent_slash_long` | scythe and reap: wide lingering moon | `a long tapered crescent slash mark like a sharp anime sword cut, very thin bright core, wide soft glow, feathered tail fading to nothing, curved about 170 degrees, pure white on transparent background, no text` |
| `cross_slash` | dagger finisher: both blades cross | `two thin sharp slash marks crossing in an X, anime action style, bright thin core with soft glow, tapered ends, tiny spark specks at the crossing point, pure white on transparent background, centered, no text` |
| `leaf_shard` | nature particles | `a single stylized curved leaf, simple clean silhouette with a center vein, slightly glossy highlight, soft edges, pure white on transparent background, centered, no text` |
| `crystal_shard` | crystal and frost particles | `a single small hexagonal crystal shard, sharp facets with a bright inner highlight, simple clean silhouette, pure white on transparent background, centered, no text` |

Name each file exactly as its slot; the steps to clean and upload are in the combat-animation skill.
