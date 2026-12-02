# Каталог броні: 10 комплектів за світами (план, 2026-12-02)
> **Рішення 127 (опитування 2026-12-02) має перевагу над цим файлом:** таблиця «Відповіді на відкриті питання» у [weapons-mobs-plan.md](weapons-mobs-plan.md).

Дизайн-план для Meshy та коду, той самий підхід, що у [weapons-catalog.md](weapons-catalog.md). **У грі цього ще немає.**
Реалізація: розділ «Броня» в [weapons-mobs-plan.md](weapons-mobs-plan.md).

## Що є зараз і що змінюємо

Зараз (рішення 093–094): 4 комплекти (`miner`, `iron`, `crystal`, `magma`) по 3 частини (шолом, нагрудник, поножі),
кожна частина буває однієї з 5 рідкостей. Броня випадає з монстрів арени (безкоштовно) і продається на ринку за гроші.
Черевики це окреме спорядження з магазину (швидкість), вони лишаються окремими.

Пропозиція:
1. **10 комплектів, прив'язаних до світів**, як зброя: ступені 1–2 світ 1, 3–4 світ 2, 5 світ 3, 6 світ 4,
   7 світ 5, 8 світ 6, 9–10 Ядро.
2. **Сетовий бонус:** 2 частини одного комплекту дають малий бонус, 3 частини дають повний.
   Тепер є сенс збирати комплект, а не лише брати частину з найбільшим числом.
3. **Броня світу захищає від небезпеки світу** (GDD уже згадує «жар (спорядження)» у Магмі й ковзання на льоду).
   Небезпека лише заважає, а **ніколи не закриває** світ: без броні грати важче, з нею зручно.
4. **Трофеї босів:** кожен бос світу має свій унікальний шолом. Він рахується частиною комплекту свого світу.
   Це колекційна ціль, яку видно на персонажі.
5. Рідкості (5 штук) і правило «характеристики залежать лише від частини й рідкості» лишаються як є.

## Як броня отримується

- **Моби світу N** зрідка дають частину комплекту світу N, боси й міні-боси завжди (як зараз на арені).
- **Арена:** комплекти з тих світів, які гравець уже відкрив, кращі на дальніх хвилях (як зараз ваги за хвилею).
- **Ринок:** як зараз, за гроші, видимі пропозиції, без легендарних, з порогом прогресу (тепер поріг = відкритий світ).
- **Кування** (пропозиція, не обов'язково): на кузні з руди світу можна скувати частину **common** без випадковості,
  щоб невдачливий гравець не застряг. Кращу рідкість дає лише гра.
- Нічого не продається за Robux і не випадає з платних скринь, поки не буде окремого рішення (`COMPLIANCE.md`).

## Комплекти

Сила: числа здоров'я й захисту рахує формула від ступеня (як у зброї), загальна межа захисту 35 % лишається.
У стовпці «Бонус» спершу 2 частини, потім 3.

| # | id комплекту | Назва (UA / EN) | Світ | Ідея | Бонус (2 / 3 частини) | Захист від небезпеки |
|---|---|---|---|---|---|---|
| 1 | `miner` | Шахтарська роба / Miner's Rig | Шахти | Каска з ліхтарем, стьобана куртка, брезентові штани з наколінниками | +5 % руди / +10 % руди з видобутку | немає |
| 2 | `iron` | Рейкова броня / Railguard | Шахти | Пластини, склепані з рейок, наплічник з колеса вагонетки | +5 % здоров'я / +10 % здоров'я й відкидання слабших мобів | немає |
| 3 | `crystal` | Мерехтлива луска / Glimmerscale | Кристали | Срібна луска з вкрапленнями синіх кристалів | +3 % криту / +6 % криту | немає |
| 4 | `echo` | Шати відлуння / Echo Vestments | Кристали | Каптур із кажанячими вухами, плащ-крила з аметистовими пластинами | −10 % перезарядки ривка / −20 % перезарядки ривка | немає |
| 5 | `rootbark` | Коренекора / Rootbark | Живі глибини | Пластини кори, мох, світні гриби на плечах | +1 здоров'я/с поза боєм / +2 здоров'я/с завжди | **спори:** −50 % / імунітет до сповільнення від спор |
| 6 | `sentinel` | Бронза вартового / Sentinel Bronze | Цивілізація | Давня бронза з бірюзовими рунами, кільце рун за спиною | +8 % шкоди навичками / +15 % шкоди навичками | **руни-пастки:** −50 % / −100 % шкоди від рун на підлозі |
| 7 | `magma` | Горнова броня / Forgeheart Plate | Магма | Обсидіанові пластини з жаркими тріщинами, рогатий шолом власного дизайну | +5 % шкоди / +10 % шкоди й опір підпалу | **жар:** −50 % / імунітет до жару |
| 8 | `aurora` | Сяйво півночі / Aurora Ward | Крижана безодня | Біле хутро поверх крижаних пластин, стрічки полярного сяйва | +5 % швидкості / +10 % швидкості | **лід:** менше ковзання / не ковзаєш і не замерзаєш |
| 9 | `starforged` | Зорекута оболонка / Starforged Shell | Ядро | Темний метал з рожевими лініями енергії, сегменти ширяють над плечима | +5 % шкоди й швидкості / +10 % шкоди й швидкості | **енергія ядра:** −50 % / −100 % |
| 10 | `riftborn` | Регалії розлому / Riftborn Regalia | Ядро | Темний кристал із золотом, крізь тріщини б'є рожево-фіолетове світло, ореол уламків | +5 % усього / +10 % усього (здоров'я, шкода, швидкість) | усі небезпеки −50 % |

Сумісність: `miner`, `iron`, `crystal`, `magma` лишаються з тими самими id (старі збереження не ламаються).
`magma` переїжджає з рівня 4 на рівень 7: старі частини стають сильнішими, ніхто нічого не втрачає.
Нові id потребують підняття версії схеми (див. коментар у `config/gear/armor.ts`).

## Трофеї босів (шоломи)

Завжди легендарні. Рахуються частиною комплекту свого світу. Випадають з боса світу з невеликим шансом
(не на кожній перемозі), щоб це була ціль, а не подарунок.

| id | Трофей (UA / EN) | Бос | Комплект | Особливість |
|---|---|---|---|---|
| `trophy_gorks_crown` | Корона Ґоркса / Gorks' Crown | Король гоблінів | `iron` | +5 % грошей з мобів |
| `trophy_golem_crest` | Гребінь голема / Golem Crest | Кришталевий голем | `echo` | кристали з мобів більші |
| `trophy_root_antlers` | Корінні роги / Root Antlers | Прадавній коренезвір | `rootbark` | лікування від бонусу комплекту ×1,5 |
| `trophy_sentinel_halo` | Ореол вартового / Sentinel Halo | Прадавній страж | `sentinel` | рунний ореол світиться за головою |
| `trophy_titan_horns` | Роги титана / Titan Horns | Магмовий титан | `magma` | удари лишають іскри жару |
| `trophy_colossus_crown` | Крижаний вінець / Frost Crown | Крижаний колос | `aurora` | сніжинки довкола персонажа |
| `trophy_core_visor` | Візор ядра / Core Visor | Страж ядра | `riftborn` | +3 % криту |

## Meshy

Броня на персонажі Roblox це **аксесуари** (тверді деталі на частинах тіла), не одяг. Кожна частина окремо.
Шолом кріпиться до `Head`, нагрудник до `UpperTorso` (наплічники можна окремо до `UpperArm`), поножі до
`LowerTorso` та `UpperLeg`. До 1 200 трикутників на частину, світні частини матеріалом `Neon`.
Розміри під стандартного персонажа (≈ 5 studs), надішли скриншот на персонажі, і код підправить посадку.

> **Стиль:** `stylized low poly fantasy armor piece for a game character, hand-painted texture, chunky readable shapes,
> bright colors, single object, front view, plain background, no character, no text, no logo`

| Комплект | Шолом | Нагрудник | Поножі |
|---|---|---|---|
| `miner` | `dented miner helmet with a big round headlamp, leather chin strap` | `padded quilted miner jacket with leather straps and pockets, small lantern clip` | `canvas work trousers with leather knee pads and tool belt` |
| `iron` | `iron helmet riveted from flat rail pieces, cart-wheel shaped side plates` | `chest plate made of riveted iron rail pieces, one shoulder guard shaped like a mine cart wheel` | `iron leg guards made of rail plates with big rivets` |
| `crystal` | `silver scale helmet with blue crystal shards like a crown` | `silver scale mail chest piece with glowing blue crystal inlays` | `silver scale leg armor with small blue crystals on the knees` |
| `echo` | `hood with bat-ear shapes and amethyst plates, glowing violet eyes slit` | `chest armor with a short cape shaped like bat wings, purple amethyst plates` | `dark leg armor with amethyst knee plates and wing-shaped edges` |
| `rootbark` | `helmet made of curved tree bark with moss and small glowing mushrooms` | `bark plate chest armor with moss, vines and glowing mushroom shoulder pads` | `bark leg armor wrapped in roots, small leaves and moss` |
| `sentinel` | `ancient bronze helmet with turquoise glowing runes and a geometric crest` | `ancient bronze breastplate with turquoise runes and a floating rune ring behind the back` | `bronze leg plates with turquoise rune lines` |
| `magma` | `black obsidian helmet with glowing lava cracks and two original curved horns` | `obsidian chest plate with glowing orange lava cracks, ember glow from the seams` | `obsidian leg armor with lava cracks on the knees` |
| `aurora` | `white fur hood over a clear ice helmet, aurora ribbon on top` | `ice plate chest armor covered with white fur, green and violet aurora ribbons` | `ice leg plates with white fur trim` |
| `starforged` | `sleek dark metal helmet with a glowing pink visor line, floating segments` | `dark metal chest armor with pink energy lines, shoulder segments floating above` | `dark metal leg armor with glowing pink energy lines` |
| `riftborn` | `dark crystal crown helmet with gold trim, pink-violet light pouring from cracks, orbiting shards` | `dark crystal and gold chest armor with bright pink-violet light from cracks, small halo of shards` | `dark crystal leg armor with gold trim and glowing cracks` |

| Трофей | Meshy |
|---|---|
| `trophy_gorks_crown` | `crown made of bent mine rails and gold nuggets, slightly crooked, goblin style` |
| `trophy_golem_crest` | `helmet crest made of big blue crystal shards, glowing core in the middle` |
| `trophy_root_antlers` | `circlet of twisted roots with deer-like antlers made of branches, glowing green buds` |
| `trophy_sentinel_halo` | `bronze circlet with a large floating turquoise rune halo behind it` |
| `trophy_titan_horns` | `obsidian helmet with huge curved horns and erupting tiny volcano tips, lava glow` |
| `trophy_colossus_crown` | `crown of glacier ice spikes with aurora light inside, snowflake jewel` |
| `trophy_core_visor` | `futuristic fantasy visor of pink light with a gold frame and tiny orbiting rings` |

Порядок генерації: спершу `miner`, `iron`, `crystal`, `echo` (12 частин, світи 1–2) і корона Ґоркса.

## Відкриті питання

1. Небезпеки світів (спори, руни, жар, лід, енергія) і броня як захист: так?
2. Бонус шахтарської роби «+10 % руди»: броня може давати бонус до видобутку, чи лише бойові бонуси?
3. Кування common-частин на кузні: робимо чи лише випадіння й ринок?
4. Трофеї: шанс випадіння з боса (пропоную 5–10 %) і чи видно їх на персонажі одразу, коли будуть моделі.
