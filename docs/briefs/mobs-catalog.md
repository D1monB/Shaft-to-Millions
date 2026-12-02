# Каталог мобів: 7 світів × 5 видів × 3 підвиди (план, 2026-12-02)
> **Рішення 127 (опитування 2026-12-02) має перевагу над цим файлом:** таблиця «Відповіді на відкриті питання» у [weapons-mobs-plan.md](weapons-mobs-plan.md).

Дизайн-план для Meshy та коду. **У грі цього ще немає.** Реалізація описана в [weapons-mobs-plan.md](weapons-mobs-plan.md).

Рішення розробника 2026-12-02:
- У кожному світі 5 видів, у кожного виду 3 підвиди: **15 мобів + міні-бос + бос на світ, ≈ 120 разом**.
- **Підвид = та сама базова модель** з іншою зброєю, кольором чи деталлю. У Meshy генеруємо 1 базу на вид
  (35 баз), підвиди робимо перефарбуванням або іншим предметом у руці.
- **Арена** бере мобів зі світів, які гравець уже відкрив, і має своїх 4 босів (уже є в коді).

Загальні правила (GDD, COMPLIANCE): **без крові**, переможений моб розсипається на кристали. Кожна сильна атака має
**попередження** (червоне коло, смуга чи конус) і час, щоб відійти. Усе власне: гобліни, слизні, скелети, йєті й
подібні це загальні фентезійні істоти, ні в кого не запозичені. Силуети мають читатися на маленькому екрані.

## Позначки

**Розмір / бюджет:** S малий ≈ 3 studs, ≤ 1 200 трикутників · M середній ≈ 4–5, ≤ 1 800 · L великий ≈ 6, ≤ 2 500 ·
міні-бос ≈ 7–8, ≤ 5 000 · бос ≈ 10–12, ≤ 8 000.

**Сила:** легкий / середній / важкий (числа рахує код за світом, не тут).

**Поведінка в коді.** Є зараз: `melee` (б'є по колу після червоного кола), `spit` (позначає землю під гравцем),
`boss`. Нові, які треба дописати (див. план): `ranged` (снаряд по лінії), `charge` (ривок по червоній смузі),
`flyer` (літає, пікірує), `shield` (блокує удари спереду), `splitter` (ділиться після смерті), `ambush` (маскується й
нападає зблизька), `turret` (стоїть на місці), `healer` (лікує сусідів), `buffer` (аура посилення), `summoner`
(кличе інших), `bomber` (кидає бомбу в коло), `burrow` (ховається під землю й вистрибує з колом).

## Шаблон для Meshy

> **Стиль:** `stylized low poly fantasy game creature, hand-painted texture, chunky cute-but-menacing proportions, big
> readable silhouette, bright glowing eyes, A-pose, full body, front view, plain background, no text, no blood`

Встав стиль, потім рядок «Meshy» виду. Для підвиду додай його рядок «варіація». Модель збирається за
`for-designer.md`, розділ 6: деталь `Root` у центрі тулуба, обличчя в бік −Z, усе з'єднано з Root.
Куди класти: `ServerStorage/EnemyTemplates/<id>`. Анімації: спокій, ходьба, атака із замахом, поразка.

---

## Світ 1. Забуті шахти (`mines`): старі тунелі, рейки, ліхтарі

Палітра: коричнева #6B4A2B, золотавий ліхтарний #F2B13C. Перший світ: моби прості, атаки повільні й зрозумілі.

### 1.1 Гобліни-шахтарі (M)
Зелені вухаті гобліни в касках із ліхтариками, латки на робочому одязі.
Meshy: `small green goblin miner with big pointy ears, dented mining helmet with a small headlamp, patched brown work clothes, toothy grin`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `goblin_digger` | Гоблін-копач | легкий | кайло | Удар кайлом по колу. **Підкоп:** раз на бій зникає під землею й вистрибує під гравцем (коло 1 с) | `melee`, `burrow` |
| `goblin_slinger` | Гоблін-пращник | легкий | праща з камінням | Кидає камінь по лінії (смуга 0,6 с). Тримається на відстані, тікає, якщо підійти | `ranged` |
| `goblin_bomber` | Гоблін-підривник | середній | ліхтар-бомба | Кидає ліхтар у точку: коло 1,2 с, потім вибух із вогнем на землі на 3 с | `bomber` |
Варіації: digger — `holding a pickaxe`; slinger — `holding a leather sling, pouch of rocks on belt`; bomber — `holding a lit round lantern bomb, soot on face, goggles`.

### 1.2 Слизні (S)
Напівпрозорі желеподібні кульки з очима, всередині видно камінці й руду.
Meshy: `round jelly slime monster with two big cute eyes, translucent body with small rocks and ore pieces floating inside`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `mud_slime` | Грязьовий слизень | легкий | нічого | Стрибок на гравця (коло 0,8 с). **Ділиться** на 2 маленьких після поразки | `melee`, `splitter` |
| `coal_slime` | Вугільний слизень | легкий | нічого | Залишає за собою тліючу калюжу (шкода, якщо стояти). Після поразки спалахує коло 1 с | `melee` |
| `copper_slime` | Мідний слизень | середній | нічого | Мідна шкаралупа: −50 % шкоди, доки її не розбити 3 ударами або навичкою | `melee`, `shield` |
Варіації: mud — `brown muddy slime`; coal — `black slime with glowing orange embers inside`; copper — `slime wearing a cracked copper shell like a helmet`.

### 1.3 Скелети-шахтарі (M)
Кістяки давніх шахтарів, на кістках обривки одягу, в очницях світло ліхтаря.
Meshy: `cartoon skeleton miner, torn miner clothes and suspenders, glowing yellow eye sockets, old helmet, friendly-spooky style, no gore`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `skeleton_shoveler` | Скелет-лопатник | легкий | лопата | Змах лопатою по дузі перед собою (конус 0,8 с). Після поразки **збирається знову** раз, якщо не добити за 3 с | `melee` |
| `skeleton_shieldbearer` | Скелет-щитоносець | середній | двері вагонетки як щит + кирка | Блокує удари спереду; заходь збоку чи ззаду. Поштовх щитом (смуга 0,7 с) | `shield`, `charge` |
| `skeleton_lamplighter` | Скелет-ліхтарник | середній | жердина з ліхтарем | Запалює ліхтар: сусідні скелети б'ють сильніше (аура). Сам слабкий, бий його першим | `buffer` |
Варіації: shoveler — `holding a rusty shovel`; shieldbearer — `holding a mine cart door as a shield and a pickaxe`; lamplighter — `holding a tall pole with a glowing lantern`.

### 1.4 Печерні кажани (S)
Пухнасті кажани з великими вухами, світні очі.
Meshy: `fluffy cave bat with huge ears and wings spread, big glowing eyes, small fangs, round body`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `cave_bat` | Печерний кажан | легкий | нічого | Кружляє, потім пікірує на гравця (коло 0,7 с) | `flyer` |
| `screech_bat` | Верескун | легкий | нічого | Звуковий вереск конусом (0,9 с): короткий стан 0,5 с | `flyer`, `ranged` |
| `ember_bat` | Жаровий кажан | середній | нічого | Пікірує й залишає вогняний слід на землі | `flyer` |
Варіації: cave — `grey-brown fur`; screech — `oversized ears, open screaming mouth, purple fur`; ember — `dark fur with glowing orange wing tips`.

### 1.5 Міміки (M)
Речі з шахти, що раптом оживають: зубаста паща, язик, очі. Головна несподіванка світу.
Meshy: `mimic monster disguised as a mining object, opening to reveal a toothy mouth and long tongue, googly eyes, wooden and iron materials`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `cart_mimic` | Вагонетка-мімік | середній | нічого | Стоїть на рейках як вагонетка, потім мчить по прямій (довга смуга 1 с) | `ambush`, `charge` |
| `crate_mimic` | Ящик-мімік | легкий | нічого | Ящик із припасами, кусає, коли підійдеш (коло 0,6 с). Завжди дає трохи більше руди | `ambush`, `melee` |
| `ore_mimic` | Рудний мімік | середній | нічого | Виглядає як блок руди. Удар кайлом будить його: кам'яні кулаки по колу | `ambush`, `melee` |
Варіації: cart — `disguised as a mine cart on wheels`; crate — `disguised as a wooden supply crate`; ore — `disguised as a rock block with shiny ore spots`.

### Міні-бос: Кріт-бригадир (`mole_foreman`), ≈ 7 studs
Великий кріт у касці з трьома ліхтарями, жилет, у лапах величезний бур.
Meshy: `big mole foreman boss with a helmet with three headlamps, orange safety vest, holding a giant hand drill, thick claws`
- **Свердління:** мчить із буром по лінії (смуга 1,1 с).
- **Обвал:** б'є в стелю, на арені падають камені (3–5 кіл по 1,2 с).
- **Підмога:** при 50 % здоров'я кличе 3 гобліни-копачі.

### Бос: Король гоблінів Ґоркс (`goblin_king`), ≈ 10 studs [РІШЕННЯ: замість Вартового печер]
Товстий гоблін на троні з вагонетки, корона з покручених рейок, плащ з мішковини, золоті зуби.
Meshy: `fat goblin king boss with a crown made of bent rails and gold nuggets, burlap royal cape, golden teeth, sitting on a throne built from a mine cart, holding a huge golden pickaxe scepter`
- **Фаза 1 (100–60 %):** удар скіпетром-кайлом по колу (1,2 с); кидає мішок золота в точку (коло 1 с, лишає блискучу калюжу, що сповільнює).
- **Фаза 2 (60–25 %):** злазить із трону, **трон-вагонетка мчить сама** по прямій; кличе 2 пращники й 1 підривника.
- **Фаза 3 (< 25 %):** «Золота лихоманка»: кидає 6 мішків одразу по колу, між ними одне безпечне місце.
- Вартовий печер (`golem`) лишається босом арени.

---

## Світ 2. Кришталеві печери (`caverns`): сині й фіолетові кристали, озера, відлуння

Палітра: синя #2B4FD8, бірюзова #3CE0D0. Нове: моби, що допомагають одне одному.

### 2.1 Скалковики (S)
Маленькі істоти з кристала на чотирьох ніжках, очі як світні грані.
Meshy: `small crystal creature on four stubby legs, body made of blue faceted crystal shards, glowing cyan eyes, cute`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `shardling` | Скалковик | легкий | нічого | Ходять зграєю, кусають (коло 0,5 с) | `melee` |
| `shard_thrower` | Скалкометальник | легкий | кристал на хвості | Вистрілює 3 скалки віялом (3 смуги 0,7 с) | `ranged` |
| `shard_spinner` | Скалкокрут | середній | нічого | Крутиться дзиґою з лезами-кристалами й їде на гравця (коло рухається) | `charge` |
Варіації: shardling — `blue crystals`; thrower — `long tail ending in a big crystal`; spinner — `round body with crystal blades around`.

### 2.2 Призмові кажани (S)
Кажани з прозорими кришталевими крилами, що розкладають світло веселкою.
Meshy: `bat with transparent crystal wings casting rainbow light, purple body, glowing eyes`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `prism_bat` | Призмовий кажан | легкий | нічого | Пікірує (коло 0,7 с) | `flyer` |
| `mirror_bat` | Дзеркальний кажан | середній | нічого | Створює 2 ілюзорні копії: вони не б'ють, зникають від удару | `flyer`, `summoner` |
| `echo_bat` | Кажан відлуння | середній | нічого | Звукове кільце від себе (кільце 1 с): або стрибни назовні, або стань впритул | `flyer` |
Варіації: prism — `rainbow crystal wings`; mirror — `mirror-like silver wings`; echo — `huge ears with glowing sound rings`.

### 2.3 Кришталеві слизні (S)
Прозорі слизні, всередині росте кристал.
Meshy: `glassy translucent slime with a glowing crystal growing inside, cute face`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `glass_slime` | Скляний слизень | легкий | нічого | Стрибок (коло). Ділиться на 2 | `splitter` |
| `amethyst_slime` | Аметистовий слизень | легкий | нічого | **Лікує** сусідів фіолетовим променем. Бий першим | `healer` |
| `geode_slime` | Жеодний слизень | середній | нічого | Кам'яна шкаралупа (−50 %, доки не розбита); потім усередині світні кристали | `shield` |
Варіації: glass — `clear glass`; amethyst — `purple with healing sparkles`; geode — `rough stone shell with a cracked opening showing crystals`.

### 2.4 Кобольди-ювеліри (M)
Маленькі ящіркоподібні кобольди з лупами на оці, торби з самоцвітами.
Meshy: `small lizard-like kobold jeweler with a monocle magnifier, leather apron full of gems, big tail, curious face`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `kobold_chipper` | Кобольд-різьбяр | легкий | зубило й молоточок | Швидкі 2 удари (коло 0,5 с) | `melee` |
| `kobold_gemslinger` | Кобольд-самоцвітник | середній | арбалет із самоцвітами | Постріл по лінії (смуга 0,8 с); сам відходить | `ranged` |
| `kobold_flasher` | Кобольд-спалахувач | середній | ліхтар із кристалом | **Сліпучий спалах** конусом (1 с): екран коротко біліє, гравець сповільнений | `ranged` |
Варіації: chipper — `holding chisel and small hammer`; gemslinger — `small crossbow loaded with a gem`; flasher — `holding a lantern with a bright crystal`.

### 2.5 Жеодні велетні (L)
Повільні кам'яні істоти з кристалами на спині.
Meshy: `big slow stone creature with large crystals growing on its back, heavy arms, small glowing eyes, mossy rock`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `geode_brute` | Жеодний здоровань | важкий | кам'яні кулаки | Удар по колу (1,2 с) | `melee` |
| `crystal_turtle` | Кришталева черепаха | важкий | нічого | Ховається в панцир і котиться (смуга 1 с); у панцирі не отримує шкоди | `charge`, `shield` |
| `resonance_golem` | Резонансний голем | важкий | камертон | 3 хвилі-кільця підряд від себе | `melee` |
Варіації: brute — `blue crystals on back`; turtle — `turtle with a crystal spiked shell`; resonance — `holding a giant crystal tuning fork`.

### Міні-бос: Матір відлуння (`echo_matriarch`), ≈ 8 studs
Величезна кажаниця з кришталевими крилами, на голові корона з кристалів.
Meshy: `giant bat matriarch boss with crystal wings, crown of crystals, glowing purple eyes, elegant`
- Звукові кільця (як у кажана відлуння, але 3 підряд).
- Кличе 4 призмові кажани.
- **Тиша:** на 3 с гасить світло, видно лише її очі й червоні кола.

### Бос: Кришталевий голем (`crystal_golem`), ≈ 11 studs
Голем із синього кришталю, всередині пульсує ядро.
Meshy: `huge crystal golem boss made of blue and cyan crystal chunks, glowing pulsing core in the chest, massive fists`
- Удар кулаком по колу; **кришталевий дощ** (6 кіл).
- 50 %: виростають 4 кристали-пілони, що лікують його: розбий їх.
- 25 %: **Призма:** промені обертаються навколо голема, перестрибуй або тримайся за ним.

---

## Світ 3. Живі глибини (`depths`): світні гриби, ліана, коріння, спори

Палітра: зелена #266E46, салатова #AAFF78. Нове: рослини-засідки й отрута (зелена, без крові).

### 3.1 Пухкошапки (S): гриби-чоловічки
Meshy: `cute walking mushroom creature with a big spotted cap, tiny arms and legs, glowing spots, sleepy eyes`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `puffcap` | Пухкошапка | легкий | нічого | Видуває хмару спор (коло 1 с), у хмарі гравець сповільнений | `spit` |
| `shroom_guard` | Грибний вартовий | середній | гілка-кийок, шапка як щит | Блокує спереду, б'є кийком | `shield`, `melee` |
| `shroom_shaman` | Грибний шаман | середній | посох із світним грибом | Лікує сусідів, кидає спори-снаряди | `healer`, `ranged` |
Варіації: puffcap — `red cap with white spots`; guard — `wide flat cap used as a shield, holding a branch club`; shaman — `tall purple glowing cap, holding a mushroom staff`.

### 3.2 Метелики спор (S)
Meshy: `large moth creature with furry body and glowing patterned wings, feathery antennae`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `seed_moth` | Насіннєвий метелик | легкий | нічого | Сипле пилок у коло: сповільнення | `flyer` |
| `glow_moth` | Світлячковий метелик | легкий | нічого | Світиться; поруч з ним інші моби помітні здалеку. Вибухає спалахом після поразки | `flyer` |
| `thorn_moth` | Терновий метелик | середній | нічого | Стріляє колючками віялом | `flyer`, `ranged` |
Варіації: seed — `green and yellow wings`; glow — `bright cyan glowing wings`; thorn — `wings with thorn tips, dark green`.

### 3.3 Жуки (M)
Meshy: `chunky armored beetle with shiny shell, big horn, six legs, glowing eyes`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `thornback` | Колючий жук | середній | нічого | Шипи на спині: б'є, якщо вдарити ззаду (сам знак на ньому) | `melee` |
| `horn_beetle` | Жук-рогач | важкий | нічого | Ривок рогом по прямій (смуга 1 с), відкидає | `charge` |
| `steam_beetle` | Паровий жук | середній | нічого | Пирскає гарячою парою конусом (0,9 с) | `ranged` |
Варіації: thornback — `spiky shell`; horn — `giant rhino horn`; steam — `steam vents on its back, orange shell`.

### 3.4 Хижі рослини (M)
Meshy: `carnivorous plant monster with a big toothy flower head, vine body, leaves as arms, rooted in the ground`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `snapjaw` | Клацощелепа квітка | середній | нічого | Сидить у траві, клацає, коли підійдеш (коло 0,6 с) | `ambush`, `turret` |
| `vine_lasher` | Лозобич | середній | лоза-батіг | Батіг по лінії (смуга 0,8 с), підтягує гравця | `ranged` |
| `bulb_mortar` | Цибулинна мортира | середній | нічого | Стріляє насінням дугою в точку (коло 1,2 с) | `turret`, `spit` |
Варіації: snapjaw — `pink flower with big teeth`; lasher — `long whip vines`; mortar — `big bulb head with a barrel-like opening`.

### 3.5 Мохові тролі (L)
Meshy: `big mossy forest troll with long arms, moss and mushrooms on its back, wooden bark skin, friendly-ugly face`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `moss_troll` | Моховий троль | важкий | корч-палиця | Удар по колу, потім ще один (2 кола) | `melee` |
| `log_thrower` | Троль-колодоруб | важкий | колода | Кидає колоду, що котиться по лінії | `ranged` |
| `elder_troll` | Старий троль | важкий | посох із корінням | Відновлює здоров'я, стоячи на моху; з'являються корені з землі (кола) | `melee`, `healer` |
Варіації: moss — `holding a gnarled club`; log — `carrying a big log on shoulder`; elder — `white beard of moss, root staff`.

### Міні-бос: Матір-метелиця (`mother_moth`), ≈ 8 studs
Meshy: `giant mother moth boss with huge glowing patterned wings, furry crown, gentle but dangerous`
- Пилкова буря (вся арена сповільнює, крім 3 світних кіл).
- Кличе 4 насіннєвих метелики.
- Порив крил відкидає гравця.

### Бос: Прадавній коренезвір (`root_beast`), ≈ 12 studs
Meshy: `ancient root beast boss, huge four-legged creature made of twisted roots and bark, glowing green heart, moss mane, deer-like antlers of branches`
- Корені з землі по лінії до гравця; удар копитом по колу.
- 50 %: ховається, з землі ростуть 3 серця-бутони, які треба зрізати.
- 25 %: колюча ліана по всьому краю арени, арена меншає.

---

## Світ 4. Загублена цивілізація (`civilization`): бронза, руни, механізми, статуї

Палітра: пісочна #B49664, бірюзова #46C8BE. Нове: механізми з чіткими ритмами (турелі, щити).

### 4.1 Шестерні механізми (M)
Meshy: `ancient bronze clockwork construct with visible gears, glowing turquoise runes, single round eye`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `cog_sentry` | Шестерний вартовий | середній | лезо-шестерня | Крутиться з лезом по колу (1 с) | `melee` |
| `bolt_turret` | Болтова турель | середній | вбудований арбалет | Стоїть, стріляє чергою з 3 болтів по лінії | `turret`, `ranged` |
| `clock_hound` | Годинниковий пес | легкий | нічого | Швидкий, ривок-укус | `charge` |
Варіації: sentry — `gear-blade arm`; turret — `stationary tower with a crossbow`; hound — `four-legged mechanical dog`.

### 4.2 Рунні вогники (S)
Meshy: `floating magic wisp made of a glowing turquoise rune symbol with a small stone core, no face`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `rune_wisp` | Рунний вогник | легкий | нічого | Рунний снаряд | `flyer`, `ranged` |
| `seal_wisp` | Печатковий вогник | легкий | нічого | Ставить щит на сусіда (поглинає 1 удар) | `flyer`, `buffer` |
| `glyph_wisp` | Гліфовий вогник | середній | нічого | Малює руни на підлозі: через 1,5 с вони вибухають | `flyer`, `spit` |
Варіації: rune — `turquoise`; seal — `golden shield rune`; glyph — `red-orange rune`.

### 4.3 Оживлені статуї (M)
Meshy: `ancient sandstone statue warrior come to life, cracked stone body, glowing turquoise eyes and cracks, bronze armor pieces`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `statue_warrior` | Статуя-воїн | середній | кам'яний меч і щит | Блокує спереду, удар мечем | `shield`, `melee` |
| `statue_archer` | Статуя-лучниця | середній | кам'яний лук | Постріл по лінії; стоїть у ніші | `ranged` |
| `statue_lancer` | Статуя-списоносець | важкий | бронзовий спис | Довгий випад по лінії | `charge` |
Варіації: warrior — `stone sword and round shield`; archer — `stone bow`; lancer — `long bronze spear`.

### 4.4 Мумії-архівісти (M)
Мумії, загорнуті не в бинти, а в сувої й пергамент (смішно й не страшно).
Meshy: `cartoon mummy wrapped in old paper scrolls instead of bandages, glowing eyes, ink stains, funny-spooky`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `scroll_mummy` | Сувійна мумія | легкий | сувій-кийок | Удар по колу | `melee` |
| `curse_scribe` | Писар прокльонів | середній | перо й чорнильниця | Кидає чорнильну пляму в точку: сповільнює й темнить екран | `spit` |
| `archivist` | Архіваріус | середній | книга | Кличе 3 паперові кажани (легкі літуни) | `summoner` |
Варіації: scroll — `holding a rolled scroll`; scribe — `giant quill pen and inkwell`; archivist — `huge open book with flying pages`.

### 4.5 Скарабеї (S)
Meshy: `ancient scarab beetle with golden shell and turquoise gem on its back, shiny`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `gold_scarab` | Золотий скарабей | легкий | нічого | Зграя, швидкі укуси. Дає трохи більше грошей | `melee` |
| `shield_scarab` | Щитовий скарабей | середній | нічого | Панцир: −50 %, доки не перевернути навичкою | `shield` |
| `bomb_scarab` | Скарабей-вибухівка | легкий | нічого | Біжить до гравця й вибухає (коло 1 с) | `bomber` |
Варіації: gold — `golden`; shield — `thick bronze shell`; bomb — `red glowing shell with a fuse`.

### Міні-бос: Брамник (`gatekeeper`), ≈ 8 studs
Meshy: `giant bronze gatekeeper construct boss shaped like a living door with arms, rune key in chest, glowing eyes`
- Зачиняє «ворота»: стіни ділять арену, відкриваються по черзі.
- Удар обома руками по лінії.
- Рунний ключ у грудях: удар у нього дає подвійну шкоду.

### Бос: Прадавній страж (`ancient_sentinel`), ≈ 12 studs
Meshy: `colossal ancient sentinel boss, sandstone and bronze giant with a rotating rune halo behind its head, glowing turquoise eyes, holding a huge bronze glaive`
- Змах глефою по дузі; рунний ореол стріляє променями.
- 50 %: 4 колони, кожна вмикає свій промінь; поверни колони (механіка світу).
- 25 %: підлога-плитки світяться по черзі, стій на темних.

---

## Світ 5. Магмове царство (`magma`): обсидіан, лава, жар

Палітра: темно-червона #50140F, помаранчева #FF781E. Нове: вогонь на землі й зони, де не можна стояти.

### 5.1 Жаринники (S): маленькі вогняні чортенята (власний дизайн, без рогів-копій)
Meshy: `small mischievous fire imp with ember skin, flame hair, pointy ears, bat-like small wings, playful grin`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `cinder_imp` | Жаринник | легкий | нічого | Кидає вогняну кульку | `ranged` |
| `imp_trident` | Жаринник-тризубник | середній | тризубець | Випад тризубцем (смуга) | `melee`, `charge` |
| `imp_firebrand` | Жаринник-палій | середній | смолоскип | Бігає й залишає вогняний слід | `melee` |
Варіації: cinder — `orange flames`; trident — `small black trident`; firebrand — `big torch`.

### 5.2 Лавові слизні (S)
Meshy: `molten lava slime with glowing orange body and black cooled crust patches, cute angry face`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `lava_slime` | Лавовий слизень | легкий | нічого | Ділиться на 2 | `splitter` |
| `obsidian_slime` | Обсидіановий слизень | середній | нічого | Скоринка (−50 %, доки не розбити) | `shield` |
| `pyro_slime` | Вибуховий слизень | середній | нічого | Роздувається й вибухає (коло 1,2 с) | `bomber` |
Варіації: lava — `bright orange`; obsidian — `black glassy crust`; pyro — `swollen with glowing cracks`.

### 5.3 Базальтові ковалі (L)
Meshy: `big basalt rock giant blacksmith with lava cracks, leather apron, strong arms, smoke from shoulders`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `basalt_brute` | Базальтовий здоровань | важкий | кулаки | Удар по колу | `melee` |
| `magma_smith` | Магмовий коваль | важкий | молот і ковадло | Б'є молотом у ковадло: хвиля жару по лінії | `melee`, `ranged` |
| `bellows_keeper` | Міхоносець | середній | ковальський міх | Роздмухує вогонь сусідів (аура: вони сильніші) | `buffer` |
Варіації: brute — `bare fists`; smith — `hammer and small anvil`; bellows — `big leather bellows`.

### 5.4 Саламандри (M)
Meshy: `fire salamander lizard with glowing orange spots, frilled neck, long tail with flame tip`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `salamander` | Саламандра | середній | нічого | Вогняний подих конусом (1 с) | `ranged` |
| `ash_salamander` | Попеляста саламандра | середній | нічого | Пірнає в лаву й виринає під гравцем | `burrow` |
| `crested_salamander` | Гребениста саламандра | важкий | нічого | Ривок і вогняне коло після нього | `charge` |
Варіації: salamander — `orange`; ash — `grey ashy skin`; crested — `big fiery crest`.

### 5.5 Попелясті скелети (M)
Meshy: `cartoon skeleton made of dark ash and charcoal bones, glowing ember eye sockets, burnt armor scraps, no gore`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `ash_skeleton` | Попелястий скелет | легкий | обсидіановий меч | Удар по дузі | `melee` |
| `ash_archer` | Попелястий лучник | середній | лук із вогняними стрілами | Постріл; стріла лишає вогонь | `ranged` |
| `pyre_priest` | Жрець вогнища | середній | кадило з жаром | **Воскрешає** поваленого скелета раз на 8 с. Бий першим | `healer`, `summoner` |
Варіації: skeleton — `obsidian sword`; archer — `bow with flaming arrows`; priest — `hooded robe, swinging censer with embers`.

### Міні-бос: Вісник полум'я (`flame_herald`), ≈ 8 studs
Meshy: `flame herald boss, tall armored figure made of fire and black iron, holding a burning banner, horned helmet of original design`
- Встромляє прапор: довкола вогняне коло, бийся за ним.
- Кличе 3 жаринники.
- Вогняні стовпи по лінії.

### Бос: Магмовий титан (`magma_titan`), ≈ 12 studs
Meshy: `colossal magma titan boss, giant made of black volcanic rock with rivers of glowing lava, huge fists, crown of erupting volcanoes on its shoulders`
- Удар кулаками, лава з тріщин по лінії.
- 50 %: виверження, падають камені (8 кіл), підлога частково лава.
- 25 %: камені-сходинки тонуть за ритмом (механіка світу), стій на тих, що вгорі.

---

## Світ 6. Крижана безодня (`frozen`): вічний лід, сніг, полярне сяйво

Палітра: синя #284678, крижана #BEF0FF. Нове: ковзання й замороження.

### 6.1 Морозні вовки (M)
Meshy: `frost wolf with white-blue fur, ice crystal spikes on its back, glowing pale blue eyes, fluffy tail`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `frost_pup` | Морозне щеня | легкий | нічого | Зграя, укуси | `melee` |
| `frost_wolf` | Морозний вовк | середній | нічого | Стрибок-ривок (смуга) | `charge` |
| `alpha_rimewolf` | Вожак інею | важкий | нічого | Виття: усі вовки швидші й сильніші | `buffer`, `melee` |
Варіації: pup — `small and round`; wolf — `lean`; alpha — `huge with ice crown spikes`.

### 6.2 Йєті (L)
Meshy: `big fluffy yeti with white fur, blue face, long arms, friendly-grumpy expression, icicles in fur`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `yeti_thrower` | Йєті-сніжкар | середній | величезна сніжка | Кидає сніжку в точку (коло), сповільнює | `spit` |
| `yeti_brawler` | Йєті-боєць | важкий | кулаки | Удар по колу, потім ще | `melee` |
| `yeti_elder` | Старий йєті | важкий | крижаний посох | Хуртовина в колі: хто всередині, замерзає на 1 с | `melee` |
Варіації: thrower — `holding a giant snowball`; brawler — `bandaged fists`; elder — `long white beard, ice staff`.

### 6.3 Бурулькові кажани (S)
Meshy: `icy bat with wings made of icicles, frosted fur, glowing blue eyes`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `icicle_bat` | Бурульковий кажан | легкий | нічого | Пікірує | `flyer` |
| `hail_bat` | Градовий кажан | середній | нічого | Скидає град: 3 кола | `flyer`, `spit` |
| `aurora_bat` | Кажан сяйва | середній | нічого | Сяйво лікує сусідів | `flyer`, `healer` |
Варіації: icicle — `icicle wings`; hail — `cloud-grey`; aurora — `green-violet glowing wings`.

### 6.4 Крижані лицарі (M)
Скелети давніх лицарів, вмерзлі в лід (нестрашні, мультяшні).
Meshy: `frozen knight skeleton encased in clear ice armor, glowing blue eyes, frosted cape, cartoon style, no gore`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `frozen_knight` | Крижаний лицар | середній | меч і крижаний щит | Блок спереду, удар | `shield`, `melee` |
| `ice_archer` | Крижаний лучник | середній | лук | Стріла заморожує на 0,5 с | `ranged` |
| `frost_revenant` | Морозний привид | важкий | крижана коса | Обмерзає підлогу довкола: ковзко | `melee` |
Варіації: knight — `ice sword and shield`; archer — `ice bow`; revenant — `floating, ice scythe, tattered frost cloak`.

### 6.5 Пінгвіни-шахтарі (S)
Смішні пінгвіни в касках, дуже читаються на телефоні.
Meshy: `chubby penguin miner with a small mining helmet and headlamp, scarf, determined face`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `penguin_slider` | Пінгвін-ковзун | легкий | нічого | Ковзає на животі по прямій (смуга) | `charge` |
| `penguin_bomber` | Пінгвін-сніжкобомбер | легкий | сніжки | Кидає сніжки-бомби в коло | `bomber` |
| `penguin_foreman` | Пінгвін-бригадир | середній | свисток і кайло | Свисток: пінгвіни поруч швидші | `buffer`, `melee` |
Варіації: slider — `goggles`; bomber — `bag of snowballs`; foreman — `whistle and pickaxe, bigger helmet`.

### Міні-бос: Сніговий наглядач (`snow_warden`), ≈ 8 studs
Meshy: `snow warden boss, tall figure made of packed snow and ice armor, lantern of blue fire, long icy spear`
- Кидає спис, що заморожує лінію.
- Хуртовина: видимість менша, лише кола видно.
- Кличе 2 морозні вовки.

### Бос: Крижаний колос (`frost_colossus`), ≈ 12 studs
Meshy: `colossal frost giant boss made of glacier ice, aurora light inside its body, huge ice hammer, snow beard`
- Удар молотом: тріщини льоду по лініях.
- 50 %: підлога стає ковзкою (механіка світу), ковзай до безпечних острівців.
- 25 %: ледяна в'язниця: кола, що заморожують на 2 с, якщо не вийти.

---

## Світ 7. Ядро (`core`): енергія, плазма, розломи реальності

Палітра: темно-фіолетова #1E0F37, рожева #FF5ADC. Ендгейм: поєднання всього, чого навчились.

### 7.1 Іскрові дрони (S)
Meshy: `small floating fantasy drone made of dark metal and glowing pink energy core, tiny wings of light, one eye`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `spark_drone` | Іскровий дрон | легкий | нічого | Лазер по лінії (смуга 0,8 с) | `flyer`, `ranged` |
| `shield_drone` | Щитовий дрон | середній | нічого | Енергощит на сусіда | `flyer`, `buffer` |
| `bomb_drone` | Бомбодрон | легкий | нічого | Падає на гравця й вибухає | `bomber` |
Варіації: spark — `pink core`; shield — `blue shield ring`; bomb — `red blinking core`.

### 7.2 Порожні духи (M)
Meshy: `void spirit, dark smoky humanoid silhouette with white glowing eyes, starry particles inside its body, floating`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `null_sprite` | Порожній дух | легкий | нічого | Телепортується за спину й б'є | `melee` |
| `null_shade` | Порожня тінь | середній | нічого | Створює 2 копії, справжня має світні очі | `summoner` |
| `null_weaver` | Ткач порожнечі | важкий | нитки темряви | Притягує гравця до себе, потім коло | `ranged`, `melee` |
Варіації: sprite — `small`; shade — `shadow clones around`; weaver — `dark threads from fingers`.

### 7.3 Лицарі ядра (M)
Meshy: `core knight in sleek dark armor with glowing pink energy lines, helmet with a visor of light, cape of energy`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `core_knight` | Лицар ядра | середній | енергомеч | Серія з 3 ударів | `melee` |
| `core_lancer` | Списоносець ядра | важкий | енергоспис | Довгий ривок | `charge` |
| `core_paladin` | Паладин ядра | важкий | щит і булава | Аура щита союзникам, блок спереду | `shield`, `buffer` |
Варіації: knight — `energy sword`; lancer — `energy lance`; paladin — `big shield and mace`.

### 7.4 Призмові конструкти (M)
Meshy: `floating prism construct made of rotating crystal triangles around a glowing white core`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `prism_turret` | Призмова турель | середній | нічого | Промінь, що повільно повертається | `turret` |
| `mirror_construct` | Дзеркальний конструкт | середній | нічого | Відбиває снаряди назад | `shield` |
| `reality_shard` | Скалка реальності | важкий | нічого | Телепортує гравця на коротку відстань | `ranged` |
Варіації: turret — `white beam`; mirror — `mirror panels`; shard — `cracked pink crystal`.

### 7.5 Плазмові слизні (S)
Meshy: `plasma slime made of glowing pink and blue energy, crackling surface, happy dangerous face`

| id | Підвид | Сила | У руках | Навички | Поведінка |
|---|---|---|---|---|---|
| `plasma_slime` | Плазмовий слизень | легкий | нічого | Ділиться на 2 | `splitter` |
| `gravity_slime` | Гравітаційний слизень | середній | нічого | Притягує все довкола | `melee` |
| `prismatic_slime` | Веселковий слизень | середній | нічого | Щоразу інша стихія (вогонь, лід, блискавка) | `melee` |
Варіації: plasma — `pink-blue`; gravity — `dark with orbiting rocks`; prismatic — `rainbow shifting`.

### Міні-бос: Призмовий наглядач (`prism_warden`), ≈ 8 studs
Meshy: `prism warden boss, elegant floating figure made of crystal triangles and light, many arms of light, crown of prisms`
- Промені, які треба відбити дзеркалами (механіка світу).
- Кличе 2 призмові турелі.
- Розщеплюється на 3 копії при 50 %.

### Бос: Страж ядра (`core_guardian`), ≈ 12 studs
Meshy: `colossal core guardian boss, giant armored being with a miniature sun as its heart, rings of energy orbiting it, pink and gold light`
- Поєднує прийоми всіх 6 босів у фазах.
- Фінальна фаза: серце відкрите, увесь сервер стріляє по ньому (серверне завдання з GDD).

---

## Арена (мікс зі світів)

- Хвилі беруть мобів із відкритих гравцем світів: перші хвилі зі світу 1, далі домішуються світ 2, 3...
- Боси арени лишаються: Вартовий печер (`golem`), Кришталевий тиран, Жаровий колос, Матка рою.
- Нинішні `crawler`, `brute`, `spitter` замінюються мобами світу 1 (`goblin_digger`, `skeleton_shieldbearer`,
  `goblin_slinger`), щоб для арени не робити окремих моделей.
- Мутанти (Золотий, Гігант, Стрімкий) працюють як зараз, для будь-якого моба.

## Порядок генерації в Meshy

1. Світ 1: 5 баз + Кріт-бригадир + Король гоблінів (вони одразу йдуть і на арену).
2. Світ 2: 5 баз + міні-бос + бос.
3. Решта світів по одному на оновлення (як у GDD), не заздалегідь.
