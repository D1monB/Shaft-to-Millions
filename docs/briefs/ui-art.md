# Картинки та 3D для інтерфейсу: повний список

Мета: щоб вікна виглядали як на макетах. Рамками й градієнтами в Roblox не зробити різьблення, візерунки та
намальовані іконки, тому потрібні картинки.

Список складено з коду. У Studio не перевірено, чи картинки з Creator Store завантажуються і які 3D-моделі є на карті.

Файл має дві незалежні частини: **[A. 2D-картинки](#частина-a-2d-картинки)** (генератор зображень) і
**[B. 3D-моделі](#частина-b-3d-моделі)** (Meshy або Blender). Спочатку подивись на огляд, щоб не робити те саме двічі.

Пріоритети: **P1** найбільший ефект, **P2** далі, **P3** потім, **P4** необов'язково.

## Огляд: що 2D, а що 3D

| Що | К-сть | Формат | Чому | Де |
|---|---|---|---|---|
| Рамки, кнопки, плашки | 28 | **тільки 2D** | це елементи екрана | A1 |
| Іконки меню, валют, станів, квестів, карти, звань, бою | 113 | **тільки 2D** | малі значки, мають читатися на 48 px | A2 |
| Іконки фабрики | 17 | **2D** | машини на карті можуть бути 3D, але в меню зараз стоять значки | A2.2 |
| Порожні слоти, сумки, взуття, аури | 37 | **2D** | код не показує їх окремими моделями | A3 |
| Броня | 12 | **спершу 2D, потім 3D** | 2D потрібна для інвентаря вже зараз; 3D потрібна, щоб бачити броню на персонажі, і вимагає нового коду | A3.2 і B2 |
| Зброя | 24 | **3D** | гравець тримає її в руці; у меню вистачає 8 іконок класів | B3 |
| Кирки | 10 | **3D** | гра сама робить з моделі картинку в меню | B4 |
| Руди | 6 | **3D** | те саме | B5 |
| Улюбленці | 5 | **3D** | те саме | B6 |
| П'єдестал | 1 | **3D** | стоїть під персонажем в інвентарі та профілі | B1 |
| Скрині | 3 | **2D зараз, 3D пізніше** | 2D-іконки є в A2.4; моделі потрібні лише для анімації відкриття | B1 |
| Арка за персонажем | 1 | **2D** (`alcove_arch`) | дешевша для телефона, ніж модель | A1 |
| Вороги (не інтерфейс) | 5 | **3D** | ходять в арені | B7 |

**Разом:** 207 обов'язкових 2D-картинок (28 + 130 + 49) і до 66 3D-моделей. Частина 3D вже може бути на карті, тому
спершу запитай друга.

## Частина A. 2D-картинки

### A0. Правила для 2D

**Чим генерувати**

| Інструмент | Для чого | Ліцензія (перевір на сайті перед використанням) |
|---|---|---|
| Генератор зображень, яким зроблені макети | рамки, кнопки, іконки | умови не перевірені |
| Leonardo AI, Ideogram | рамки та іконки | за стороннім оглядом, безкоштовний тариф дозволяє комерційне використання |
| Recraft | іконки | за тим самим оглядом, **на безкоштовному тарифі комерційно не можна** |

- Тільки власний дизайн. Не проси стиль чужої гри, аніме чи бренду.
- Зроби скриншот сторінки з умовами на день генерації.

**Вимоги до кожної картинки**

- PNG з **прозорим фоном** (якщо генератор не вміє, прибери фон окремо).
- Без тексту та цифр: тексти малює гра, чотирма мовами.
- Не більше 1024 пікселів по стороні.
- Назва файлу точно як у списку, з розширенням `.png`.

**Типи рамок**

| Тип | Як поводиться в грі |
|---|---|
| `9S` | розтягується в ширину й висоту: кути не змінюються, краї та центр тягнуться |
| `3S` | розтягується тільки в ширину: кінці не змінюються, середина тягнеться |
| `FIX` | не нарізається, пропорції зберігаються |

«Край» у таблиці це смуга в пікселях, яка не розтягується. Для `9S` і `3S` центр і прямі краї мають бути
рівними, без візерунка.

**Спільні частини запитів**

Запит = **STYLE** + опис зі списку. Для `9S` і `3S` додай **SLICE**, для іконок **ICON**.

**STYLE** (до кожного запиту):

```text
dark fantasy RPG game UI, deep amethyst purple and obsidian glass, thin engraved lilac metal trim, small purple gems, soft inner glow, painterly but clean, original design, transparent background, no text, no letters, no numbers, no watermark
```

**SLICE** (для `9S` і `3S`):

```text
front view, perfectly symmetrical, ornaments only in the corners or end caps, straight uniform edges, flat plain centre with no pattern, no perspective, no outer drop shadow, frame fills the whole canvas
```

**ICON** (для іконок):

```text
single game icon, centred, readable at 48 px, thick dark outline, even margin, 256x256
```

### A1. Рамки, кнопки й контейнери (28)

| P | Файл | Розмір | Тип / край | Де | Опис для генератора |
|---|---|---|---|---|---|
| P1 | `window_frame` | 1024×1024 | 9S / 160 | інвентар, профіль, фабрика, квести, карта, магазин, інші панелі | large window frame, ornate corners, near-black purple centre |
| P1 | `panel_frame` | 512×512 | 9S / 64 | колонки інвентаря й профілю, вікно машини, HUD-картка | inner panel, thin trim, small corner ornaments, dark centre |
| P1 | `slot_frame` | 256×256 | FIX | слоти персонажа, рюкзак, hotbar | square item slot frame, small gem in the middle of each side, plain dark centre |
| P1 | `slot_frame_gold` | 256×256 | FIX | вибраний слот | the same square item slot frame in glowing brushed gold |
| P1 | `title_plate` | 1024×192 | 3S / 180 | заголовки вікон | horizontal title plaque, gem ornaments on the end caps |
| P1 | `button_gold` | 512×192 | 9S / 56 | отримати, купити | wide glossy brushed gold button |
| P1 | `button_purple` | 512×192 | 9S / 56 | другорядна дія | wide glowing amethyst button |
| P1 | `card_frame` | 512×640 | 9S / 80 | картки магазинів, машин і карти | vertical item card frame, neutral grey violet trim, plain dark centre |
| P2 | `button_green` | 512×192 | 9S / 56 | підтвердити, одягнути | wide glossy emerald button |
| P2 | `button_red` | 512×192 | 9S / 56 | небезпечна дія | wide glossy crimson button |
| P2 | `button_cyan` | 512×192 | 9S / 56 | дії за кристали | wide glossy ice cyan button |
| P2 | `button_dark` | 512×192 | 9S / 56 | неактивна кнопка | wide matte dark slate button, no glow |
| P2 | `button_close` | 128×128 | FIX | усі вікна | square crimson close button with an engraved X symbol |
| P2 | `rarity_glow` | 256×256 | FIX | колір рідкості (фарбує код) | pure white soft radial glow fading to transparent, nothing else |
| P2 | `row_frame` | 768×128 | 9S / 40 | налаштування, «Ще», квести, фабрика, тости, рейтинг | wide slim list row frame |
| P2 | `pill_frame` | 512×128 | 3S / 64 | валюти, рівень, таймери, нагороди | horizontal capsule frame |
| P2 | `tab_active` | 384×128 | 9S / 40 | вкладки магазину, зброярні, рейтингу | lit amethyst tab with a gold bottom edge |
| P2 | `tab_idle` | 384×128 | 9S / 40 | невибрана вкладка | dim dark tab |
| P2 | `nav_tile` | 320×240 | FIX | бокове меню | square-cornered menu tile, empty centre |
| P2 | `nav_tile_active` | 320×240 | FIX | натиснута або з нагородою | the same menu tile with a gold glow |
| P2 | `progress_track` | 512×64 | 3S / 32 | квести, XP, сумка, скрині, продаж | empty dark bar channel |
| P2 | `progress_fill` | 512×64 | 3S / 32 | заповнення (фарбує код) | white and light grey glossy bar fill, no other colours |
| P3 | `window_crest` | 512×128 | FIX | прикраса над вікном | centred top crest ornament with one large gem |
| P3 | `round_button` | 256×256 | FIX | кнопки бою | round skill button ring, empty centre |
| P3 | `boss_bar_frame` | 1024×128 | 3S / 128 | HP боса | boss health bar frame, hollow centre |
| P3 | `badge_medallion` | 256×256 | FIX | звання, карта | round engraved medallion, empty centre |
| P3 | `notify_dot` | 64×64 | FIX | бейдж на кнопках | small red glowing gem dot |
| P3 | `alcove_arch` | 512×768 | FIX | фон за персонажем | gothic stone arch niche, dark purple stone, faint runes |

Для `rarity_glow` і `progress_fill` не додавай у STYLE фіолетові кольори: вони мають бути білими, колір задає гра.

### A2. Іконки інтерфейсу (130)

Формат: `файл = що намалювати`. Кожна іконка 256×256, окремим файлом.

#### A2.1. P1: меню, валюти, характеристики (18)

```text
nav_profile = hooded miner portrait
nav_inventory = leather satchel
nav_upgrades = gear with upward arrow
nav_quests = quest scroll
nav_shop = market stall with coins
nav_settings = single cog
nav_more = three round gems in a row
hud_friends = two adventurer silhouettes
hud_gift = wrapped gift box
cur_cash = green banknote stack
cur_crystal = purple crystal
cur_essence = blue diamond-shaped essence shard
stat_health = red heart
stat_defense = shield
stat_damage = crossed swords
stat_speed = winged boot
stat_xp_star = gold star
stat_crown = gold crown
```

#### A2.2. P1: фабрика (17)

```text
factory = small fantasy ore factory
machine_M01 = hydro ore washer
machine_M02 = jaw crusher
machine_M03 = magnetic separator
machine_M04 = blast furnace
machine_M05 = cryo cooler
machine_M06 = rolling mill
machine_M07 = hydraulic press
machine_M08 = laser cutter
machine_M09 = chemical bath
machine_M10 = robotic welding arm
machine_M11 = plasma injector
machine_M12 = quantum assembler
track_speed = gear with motion lines
track_duplicate = two identical ingots
track_quality = ingot with sparkles
track_storage = ore storage silo
```

#### A2.3. P2: стани й системні панелі (15)

```text
sys_lock = padlock
sys_check = green check mark
sys_cross = red cross mark
sys_upgrade_arrow = bold upward arrow
sys_energy = lightning bolt
sys_timer = stopwatch
sys_calendar = calendar page with a gem
sys_rebirth = circular rebirth arrows around a flame
sys_titles = rank medal on ribbon
sys_language = globe
sys_promo = blank ticket
sys_leaderboard = trophy cup
sys_event = party popper
sys_bell = notification bell
sys_warning = warning triangle with exclamation symbol
```

#### A2.4. P2: магазин і скрині (13)

Для малих пакетів валют підійдуть `cur_cash` і `cur_crystal`. Для вкладок сумок і взуття: `slot_bag` і
`slot_boots` з розділу A3.

```text
boost_money = gold potion with coin
boost_ore = blue potion with ore chunk
boost_line = green potion with cog
boost_all = purple potion with three sparks
cash_pile = pile of banknotes
cash_chest = chest full of banknotes
crystal_pile = pile of purple crystals
crystal_chest = chest full of purple crystals
shop_armor_market = armor stand at a market
shop_pickaxes = mining pickaxe
chest_pet = treasure chest with paw emblem
chest_speed = treasure chest with wing emblem
chest_pickaxe = treasure chest with pickaxe emblem
```

#### A2.5. P2: квести (12)

Квести на заробіток (`cur_cash`), покращення (`sys_upgrade_arrow`), скриню (`chest_pet`), машини (`factory`) та
спорядження (`nav_shop`) беруть уже перелічені іконки.

```text
quest_mine = pickaxe striking ore
quest_blocks = broken stone blocks
quest_crit = spark burst impact
quest_treasure = buried treasure box
quest_sell = sack of coins
quest_line = ore on conveyor
quest_waves = sword with wave rings
quest_slay = monster skull
quest_layer = cave descent hole
quest_belt = conveyor belt
quest_drill = mining drill
quest_log = rolled parchment with seal
```

#### A2.6. P2: карта світу (8)

У `src/shared/config/world/worlds.ts` є ще 7 нових світів. Теперішнє вікно карти їх не показує, тому тут їх немає.

```text
map_home = miner house on a floating rock
map_shops = market district on a floating rock
map_surface = green mountain mine entrance
layer_1 = grey cave with copper veins
layer_2 = red rusty cave with dripping water and iron ore
layer_3 = black basalt cave with silver glints
layer_4 = warm rocky cave with gold veins
layer_5 = blue titanium cave with violet glow
```

#### A2.7. P3: звання (6)

```text
rank_novice = simple pickaxe badge
rank_seeker = compass badge
rank_tunneller = crossed pickaxes badge
rank_veteran = reinforced shield badge
rank_great_tunneller = crown badge
rank_deep_lord = radiant deep crystal badge
```

#### A2.8. P3: бій (41)

```text
class_sword = sword
class_greatsword = huge two-handed sword
class_daggers = pair of daggers
class_spear = spear
class_hammer = war hammer
class_scythe = scythe
class_gauntlets = armored fist gauntlets
class_staff = magic staff
act_dodge = dashing boot with wind trail
boss_skull = horned skull
skill_whirl = spinning blade ring
skill_blade_wave = flying crescent slash
skill_cleave = heavy axe-like arc slash
skill_earthsplit = glowing ground crack
skill_flurry = rapid multiple slashes
skill_shadow_step = shadow figure lunge
skill_pierce = piercing spear thrust
skill_sweep = wide wind sweep
skill_ground_slam = ground shockwave impact
skill_meteor = falling meteor
skill_reap = crescent scythe cut
skill_soul_harvest = ghostly souls spiral
skill_uppercut = rising fist
skill_rapid_fists = many flaming fists
skill_orb_burst = bursting magic orbs
skill_star_rain = rain of stars
blessing_power = flexed glowing arm
blessing_haste = twin speed bolts
blessing_reach = elongated blade with range arrows
blessing_precision = target with arrow
blessing_leech = heart draining red wisps
blessing_guard = glowing guard shield
blessing_focus = looping arcane arrows
blessing_greed = coin sack with sparkle
mod_calm = quiet stone arena
mod_gold_rush = golden coin burst
mod_essence_storm = storm of blue shards
mod_frenzy = raging flame
mutation_golden = golden monster head
mutation_giant = oversized monster head
mutation_swift = monster head with speed lines
```

### A3. Іконки предметів (49)

256×256, кожна окремо.

#### A3.1. P1: порожні слоти (9)

Додай до запиту `muted monochrome lilac silhouette`.

```text
slot_helmet = helmet silhouette
slot_chest = chestplate silhouette
slot_legs = leggings silhouette
slot_boots = boots silhouette
slot_pickaxe = pickaxe silhouette
slot_weapon = sword silhouette
slot_bag = backpack silhouette
slot_speed_aura = wind swirl silhouette
slot_pickaxe_aura = pickaxe with halo silhouette
```

#### A3.2. P1: броня (12)

```text
armor_miner_helmet = leather miner helmet with lamp
armor_miner_chest = leather miner vest
armor_miner_legs = reinforced leather miner leggings
armor_iron_helmet = iron helmet
armor_iron_chest = iron chestplate
armor_iron_legs = iron leg armor
armor_crystal_helmet = crystal helmet
armor_crystal_chest = crystal chestplate
armor_crystal_legs = crystal leg armor
armor_magma_helmet = magma helmet with glowing cracks
armor_magma_chest = magma chestplate with glowing cracks
armor_magma_legs = magma leg armor with glowing cracks
```

#### A3.3. P2: сумки (9)

```text
bag_sack = canvas sack
bag_leather = leather bag
bag_miner = miner backpack
bag_riveted = riveted backpack
bag_reinforced = reinforced backpack
bag_silver = steel backpack
bag_cargo = large cargo backpack
bag_obsidian = dark titanium ore container
bag_gravity = levitating gravity container
```

#### A3.4. P2: взуття (9)

```text
shoes_old = worn old boots
shoes_miner = miner sneakers
shoes_light = light boots
shoes_riveted = riveted boots
shoes_spring = boots with springs
shoes_silver = steel sneakers
shoes_jet = jet powered sneakers
shoes_gold = golden winged striding boots
shoes_gravity = levitating gravity boots
```

#### A3.5. P2: аури (10)

`aura_*` це аури швидкості, `paura_*` аури кирки.

```text
aura_breeze = soft wind swirl ring
aura_spark = small electric spark ring
aura_comet = comet trail ring
aura_lightning = lightning ring
aura_storm = violent storm vortex ring
paura_glint = small glint around a pickaxe
paura_ember = ember glow around a pickaxe
paura_quake = rock shockwave around a pickaxe
paura_prism = prismatic halo around a pickaxe
paura_core = molten energy core around a pickaxe
```

### A4. Запасні 2D (не потрібні, якщо є 3D)

Для зброї, кирок, руд і улюбленців **2D не генеруй**: зроби моделі з частини B. Якщо моделей не буде, ті самі описи з
B3–B6 годяться для іконок (з **ICON**), але підключення таких картинок вимагатиме коду.

## Частина B. 3D-моделі

### B0. Правила для 3D

- **Інструмент:** Meshy або Blender (друг). Meshy: 3D на безкоштовному тарифі під CC BY 4.0 (треба вказати Meshy в
  описі гри), на платному твої. Перевір умови на сайті в день генерації та зроби їх скриншот.
- Тільки власний дизайн, без чужих ігор, аніме та брендів.
- **Спершу запитай друга, що вже є на карті.** Він робить карту та моделі.
- Мало трикутників і маленькі текстури: `docs/ASSET_OPTIMIZATION_GUIDELINES.md`. Моделі з Meshy зазвичай треба
  спростити в Blender перед імпортом.
- Один предмет на модель, без підставки, персонажа та тексту. Скрипти всередині моделей не потрібні.
- Імпорт у Studio та місце в дереві узгодь із другом, щоб не змішати з його картою. Claude місце не змінює.
- Назви тек і моделей **точно** як нижче: за ними їх шукає код.

**STYLE 3D** (до кожного опису):

```text
stylized low poly game asset, dark fantasy RPG, chunky readable shapes, hand painted texture, single object, no base, no character, no text, original design
```

Для руд і улюбленців прибери `dark fantasy RPG`, якщо виходить надто похмуро.

### B1. Моделі для вікон

| P | Модель | Опис для генератора | Стан у коді |
|---|---|---|---|
| P1 | `pedestal` | round dark stone pedestal with an amethyst rim and faint runes | зараз складений із простих частин; щоб поставити модель, потрібен код |
| P3 | `chest_pet`, `chest_speed`, `chest_pickaxe` | treasure chest with a paw, wing or pickaxe emblem, lid as a separate part | окремих моделей у панелі скринь не знайдено; потрібен код |

### B2. Броня (12), P2

Потрібен окремий код: створення вигляду броні на персонажі не знайдено. **Перш ніж генерувати всі 12, узгоджуємо
спосіб кріплення** та перевіряємо один шолом. Нагрудник і поножі повинні повторювати рухи тіла, тому це найскладніша
група.

```text
armor_miner_helmet = leather miner helmet with lamp
armor_miner_chest = leather miner vest
armor_miner_legs = reinforced leather miner leggings
armor_iron_helmet = iron helmet
armor_iron_chest = iron chestplate
armor_iron_legs = iron leg armor
armor_crystal_helmet = crystal helmet
armor_crystal_chest = crystal chestplate
armor_crystal_legs = crystal leg armor
armor_magma_helmet = magma helmet with glowing cracks
armor_magma_chest = magma chestplate with glowing cracks
armor_magma_legs = magma leg armor with glowing cracks
```

### B3. Зброя (24), P3

Куди: `ServerStorage/WeaponTemplates/<id>` (id без `weapon_`, наприклад `sword_rusty`). Model, `PrimaryPart` =
`Handle` у місці хвату, лезо вгору (+Y), вперед −Z. Код уже підтримує шаблони; без них складає зброю з деталей.
Розміри та подробиці: [for-designer.md](for-designer.md).

```text
weapon_sword_rusty = rusty old sword
weapon_sword_crystal = sharp cyan crystal sword
weapon_sword_dawn = golden sunrise sword with warm flame glow
weapon_daggers_copper = pair of fang-shaped copper daggers
weapon_daggers_emberfang = pair of ember fang daggers with fire glow
weapon_daggers_night = pair of dark violet crystal shard daggers
weapon_greatsword_stone = heavy stone greatsword
weapon_greatsword_frost = icy greatsword with frost glow
weapon_greatsword_titan = colossal titan greatsword with ancient runes
weapon_gauntlets_leather = leather miner gauntlets
weapon_gauntlets_ember = ember knuckle gauntlets with fire glow
weapon_gauntlets_comet = gauntlets with comet trails
weapon_hammer_miner = heavy mining maul
weapon_hammer_magma = magma war hammer with glowing cracks
weapon_hammer_worldcore = war hammer holding a glowing planet core
weapon_spear_iron = iron pike
weapon_spear_tide = sea blue tide spear
weapon_spear_thunder = lightning lance
weapon_scythe_bone = bone scythe
weapon_scythe_frostmoon = frost crescent moon scythe
weapon_scythe_void = dark violet void scythe
weapon_staff_spark = rod with an electric spark tip
weapon_staff_glacier = ice crystal staff
weapon_staff_prism = staff with a rainbow prism crystal
```

### B4. Кирки (10), P2

Куди: `ServerStorage/PickaxeTemplates/<назва Tool>`. Це Tool, який гравець тримає. Назва з другого стовпчика.

| id | Назва Tool |
|---|---|
| `pickaxe_wood` | `WoodPickaxe` |
| `pickaxe_copper` | `CopperPickaxe` |
| `pickaxe_iron` | `IronPickaxe` |
| `pickaxe_silver` | `SilverPickaxe` |
| `pickaxe_obsidian` | `ObsidianPickaxe` |
| `pickaxe_gold` | `GoldPickaxe` |
| `pickaxe_lava` | `LavaPickaxe` |
| `pickaxe_titanium` | `TitaniumPickaxe` |
| `pickaxe_luck` | `LuckPickaxe` |
| `pickaxe_iridium` | `IridiumPickaxe` |

```text
pickaxe_wood = wooden pickaxe
pickaxe_copper = copper pickaxe
pickaxe_iron = iron pickaxe
pickaxe_silver = silver pickaxe
pickaxe_obsidian = obsidian pickaxe
pickaxe_gold = golden pickaxe
pickaxe_lava = lava pickaxe with glowing cracks
pickaxe_titanium = blue titanium pickaxe
pickaxe_luck = pickaxe with a four-leaf clover charm
pickaxe_iridium = violet iridium pickaxe
```

### B5. Руди (6), P3

Куди: `ServerStorage/ItemTemplates/<id>` (id без `ore_`, наприклад `copper`). Сиру руду код бере з дочірньої
моделі з атрибутом етапу 0 (назва атрибута: `PLOT_ATTRIBUTES.Stage` у `src/shared/config/world/map-contract.ts`). **Наявну
теку друга не замінюй:** там можуть бути й інші етапи для конвеєра.

```text
ore_copper = raw copper ore chunk
ore_iron = raw iron ore chunk
ore_silver = raw silver ore chunk
ore_gold = raw gold ore chunk
ore_titanium = raw blue titanium ore chunk
ore_iridium = raw violet iridium ore chunk
```

### B6. Улюбленці (5), P3

Куди: код шукає `ReplicatedStorage/PetModels/<id>` (id повністю, наприклад `pet_mole`).

```text
pet_mole = cute little mole companion
pet_beetle = ore beetle companion with a crystal shell
pet_moth = glowing lantern moth companion
pet_lizard = crystal lizard companion
pet_golem = small golden golem companion
```

### B7. Вороги (5), P4, не інтерфейс

Куди: `ServerStorage/EnemyTemplates/<id>`: Model, `PrimaryPart` = `Root` у центрі тулуба, усе приварене, дивиться
в −Z. Описи та розміри вже є в [for-designer.md](for-designer.md): `crawler`, `brute`, `spitter`, `golem`,
`crystal_tyrant`. Без шаблону код ставить кольорову заглушку.

## Що вже є і чого бракує

| Група | Зараз у грі | Що робити |
|---|---|---|
| Рамки, кнопки, плашки | градієнти й обводки в коді | **своїх картинок немає**, генерувати |
| Гроші, кристали, зілля, купи й скрині валют | пакет «Simulator Icon Pack» (`src/shared/config/ui/icons.ts`) | працює, але мультяшний стиль варто замінити |
| Сумка, квести, магазин, налаштування, HP, швидкість, XP, замок, портал та інші | частково той самий пакет | замінити для єдиного стилю |
| Кнопка «Покращення», захист, шкода, есенція | емодзі | **бракує** |
| Машини, класи й навички зброї, бонуси арени, квести | здебільшого емодзі | **бракує** |
| Звання, карта світу | емодзі, подекуди картинки пакета | замінити |
| 12 предметів брони | 3 емодзі за типом слота | **бракує**, набори виглядають однаково |
| 9 сумок і 9 пар взуття | по одній загальній картинці | **бракує** окремих |
| 10 аур | емодзі | **бракує** |
| Кирки, руди, улюбленці | 3D з карти або запасна іконка | 2D не терміново |
| Аватар у HUD | мініатюра гравця Roblox | уже є |

Записи `ART`, які код не бере за назвою: `strength`, `power`, `kills`, `playtime`, `potionRed`, `lock`, `player`,
`pets`, `rebirth`, `box`, `gift`, `luck`, `trophy`, `portal`, `teleport`. Частину тих самих картинок гра показує
через емодзі (`ICON_IMAGES`).

## Порядок роботи

1. **2D, пробна партія** (16 файлів нижче). Перевіряємо стиль і нарізання в грі.
2. **2D, решта P1:** `card_frame`, іконки A2.1 та A2.2, порожні слоти й броня.
3. **3D:** запитати друга, що вже є. Потім `pedestal` і кирки.
4. **2D P2**, далі 3D зброя, руди, улюбленці.
5. **3D броня** після узгодження коду, потім усе P3–P4.

**Пробна партія 2D:**

```text
window_frame
panel_frame
slot_frame
slot_frame_gold
title_plate
button_gold
button_purple
nav_profile
nav_inventory
nav_upgrades
nav_quests
nav_shop
nav_settings
nav_more
cur_cash
cur_crystal
```

## Як віддати

### 2D-картинки

1. Поклади PNG у теку `docs/concept/ui-art/` (створи її) з назвами зі списку.
2. Завантаж їх **сам**: create.roblox.com → Creator Dashboard → Development items → Decals → Upload, під тим самим
   власником, що й гра. Картинка проходить модерацію; відхилена в грі не з'явиться.
3. Візьми ID картинки. **Decal ID зазвичай відрізняється від Image ID**, який потрібен коду. Бери ID через Asset
   Manager у Studio → Copy ID. Спершу надішли один-два на перевірку, а тоді збирай решту.
4. Надішли список у такому форматі:

```text
window_frame = rbxassetid://
panel_frame = rbxassetid://
nav_profile = rbxassetid://
```

Claude нічого не завантажує на твій акаунт: інструменти Studio MCP, які змінюють акаунт чи місце, в проєкті
заборонені.

### 3D-моделі

1. Імпортуйте модель у Studio разом із другом і покладіть у теку з назвою з частини B.
2. Напиши мені, які моделі додано. Я перевірю назви та структуру (лише читанням), а ви зробите Play-тест.
3. Для `pedestal`, скринь і броні спочатку напиши мені: для них потрібен код.

## Що ще треба зробити в коді

- **9-slice готовий для** `window_frame`, `panel_frame`, `title_plate`, `row_frame`, `pill_frame`: впиши Image ID у
  `src/shared/config/ui/ui-frames.ts` (там же розмір, кут і масштаб). `panel_frame` ще не прив’язаний до жодного вікна,
  решта рамок із таблиці потребує коду.
- **Зроблено для спорядження, зброї, предметів і броні:** впиши ID у `CONTENT_ICONS` (`src/shared/config/ui/icons.ts`), ключ
  `тип:id`, типи `gear`, `weapon`, `item`, `armor`.
- Прив'язати іконки машин і навичок до їхніх ID. Зараз заміна йде за емодзі, і, наприклад, `💎`
  означає кристали, руду iridium та шар карти одночасно.
- Інші іконки підключити в `src/shared/config/ui/icons.ts`.
- Для `pedestal`, скринь і броні додати підтримку 3D-моделей.
