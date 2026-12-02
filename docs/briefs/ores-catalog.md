# Каталог руди: 7 світів, по 8 руд + особливі блоки (план, 2026-12-02)
> **Рішення 127 (опитування 2026-12-02) має перевагу над цим файлом:** таблиця «Відповіді на відкриті питання» у [weapons-mobs-plan.md](weapons-mobs-plan.md).

Дизайн-план для Meshy та коду, той самий підхід, що у [weapons-catalog.md](weapons-catalog.md). **У грі цього ще немає.**
Реалізація: розділ «Руда» в [weapons-mobs-plan.md](weapons-mobs-plan.md).

## Що є зараз і що змінюємо

Зараз у грі 6 руд (copper, iron, silver, gold, titanium, iridium) за шарами. Пакет світів (рішення 078, не
підключений) має по 5 назв матеріалів на світ, але без ідеї, вигляду й призначення.

Пропозиція:
1. **У кожному світі 8 руд:** 5 основних (від дешевої до дорогої, за зонами), 1 **самоцвіт** (рідкісний, дорогий),
   1 **руда-фішка світу** (власна механіка видобутку) і 1 **«зірка світу»** (легендарна, з'являється рідко на весь сервер).
   Разом 56 руд.
2. **5 особливих блоків** спільні для всіх світів, але виглядають по-своєму в кожному: жила, нестабільна руда,
   жеода, рудний мімік, зірка світу. Так копання не стає одноманітним, а коду треба небагато.
3. **Кожна руда для чогось потрібна:** продаж, кування зброї, броні й кирок свого світу, квести, Музей.
   Немає «руди лише на продаж», яку гравець не помічає.
4. Наявні 6 руд лишаються з тими самими id і стають рудами світів 1–2 (збереження не ламаються).

## Особливі блоки (спільні механіки)

| Блок | Як працює | Чим цікавий | Код |
|---|---|---|---|
| **Жила** | 3–6 блоків однієї руди підряд. Видобув усі за 20 с: бонус +50 % шматків за останній | ритм «пробігти жилу» | новий: групи точок появи |
| **Нестабільна руда** | Після 3 ударів світиться й тріщить; через 2 с вибухає червоним колом. Встиг вибити: ×2 шматки, не встиг: відкидає й ранить | ризик за нагороду, вчить відходити з кола, як у бою | новий, перевикористовує попередження бою |
| **Жеода** | Твердий камінь, всередині випадковий самоцвіт світу. Шанси показуються на блоці | маленька несподіванка; безкоштовно, тому це не платний випадковий предмет | новий; шанси видно |
| **Рудний мімік** | Блок руди, що оживає від удару (моб `ore_mimic` з каталогу мобів, у кожному світі свій вигляд) | страх і сміх, перемога дає руду | моб + точка появи |
| **Зірка світу** | Раз на 15–25 хв у випадковому місці світу; оголошення всьому серверу; перший, хто вибив, отримує легендарну руду, інші поруч по шматку | гонка на сервері, соціальний момент | новий: серверна подія |

## Світ 1. Забуті шахти (`mines`)

Фішка: **вагонетки**. Руда-фішка лежить у вагонетці на рейках: підштовхни її до станції, і вона дасть більше.

| id | Назва (UA / EN) | Зона | Роль | Для чого | Meshy (шматок руди) |
|---|---|---|---|---|---|
| `stone` | Камінь / Stone | 1 | основна | дешевий продаж, ремонт, квести новачка | `rough grey stone chunk` |
| `coal` | Вугілля / Coal | 1 | основна | паливо кузні: прискорює кування | `black shiny coal lump with faint orange glow in cracks` |
| `copper` | Мідь / Copper | 2 | основна | зброя й броня ступеня 1 | `copper ore chunk with orange metallic veins in brown rock` |
| `iron` | Залізо / Iron | 2 | основна | зброя й броня ступеня 1–2, кирки | `iron ore chunk with grey metallic spots in dark rock` |
| `silver` | Срібло / Silver | 3 | основна | ступінь 2, кирки | `silver ore chunk with bright white metal veins` |
| `gold` | Золото / Gold | 3 | самоцвіт | дорогий продаж, корона Ґоркса, квести | `gold nugget chunk, shiny yellow, chunky` |
| `cart_ore` | Вагонетна руда / Cart Ore | 2–3 | фішка | дотягни вагонетку до станції: ×3 шматки | `small mine cart full of mixed glowing ore pieces` |
| `miners_heart` | Серце шахтаря / Miner's Heart | будь-яка | зірка світу | легендарні речі світу 1, Музей | `heart-shaped gold and ruby nugget with warm glow, legendary` |

## Світ 2. Кришталеві печери (`caverns`)

Фішка: **співочі кристали**. Руду-фішку треба бити в ритм: блок світиться, вдар у момент спалаху, і буде ×2.

| id | Назва (UA / EN) | Зона | Роль | Для чого | Meshy |
|---|---|---|---|---|---|
| `blue_crystal` | Синій кристал / Blue Crystal | 1 | основна | зброя й броня ступеня 3 | `cluster of blue glowing crystals on rock base` |
| `purple_crystal` | Фіолетовий кристал / Purple Crystal | 1 | основна | ступінь 3–4 | `cluster of purple glowing crystals on rock base` |
| `titanium` | Титан / Titanium | 2 | основна | кирки, ступінь 4 | `titanium ore chunk with pale blue-silver metal plates in rock` |
| `amethyst` | Аметист / Amethyst | 2 | основна | ступінь 4 (кажанячі форми), броня «Шати відлуння» | `amethyst geode piece with deep violet crystals` |
| `crystal_core` | Кришталеве ядро / Crystal Core | 3 | основна | найкращі речі світу 2 | `glowing faceted crystal sphere with a bright cyan core` |
| `iridium` | Іридій / Iridium | 3 | самоцвіт | дорогий продаж, кирки | `iridium nugget, dark silver with rainbow oil-like shine` |
| `song_crystal` | Співочий кристал / Song Crystal | 2–3 | фішка | бий у ритм: ×2; потрібен для квестів світу | `tall singing crystal with glowing sound rings around it, teal` |
| `star_quartz` | Зоряний кварц / Star Quartz | будь-яка | зірка світу | легендарні речі світу 2, Музей | `clear quartz crystal with tiny stars sparkling inside, legendary` |

## Світ 3. Живі глибини (`depths`)

Фішка: **руда, що росте**. Живий самородок збільшується, поки його не чіпають: зірвеш рано, отримаєш мало,
дочекаєшся «стиглості», отримаєш багато, але хтось може встигнути першим.

| id | Назва (UA / EN) | Зона | Роль | Для чого | Meshy |
|---|---|---|---|---|---|
| `glow_spores` | Світні спори / Glow Spores | 1 | основна | броня «Коренекора», зілля (пізніше) | `cluster of glowing cyan spore pods` |
| `ancient_wood` | Прадавнє дерево / Ancient Wood | 1 | основна | держаки списів і кіс ступеня 5 | `chunk of dark ancient wood with glowing green rings` |
| `bio_crystal` | Біокристал / Bio Crystal | 2 | основна | зброя ступеня 5 | `green crystal with living veins pulsing inside` |
| `moonstone` | Місячний камінь / Moonstone | 2 | основна | броня ступеня 5 | `smooth pale moonstone with soft blue glow` |
| `living_essence` | Жива есенція / Living Essence | 3 | основна | найкращі речі світу 3 | `glowing green droplet of living essence inside a seed-like shell` |
| `heartseed` | Насіння серця / Heartseed | 3 | самоцвіт | дорогий продаж, трофей коренезвіра | `glowing pink seed shaped like a heart` |
| `living_nugget` | Живий самородок / Living Nugget | 2–3 | фішка | росте з часом: стиглий дає ×4 | `ore nugget sprouting leaves and small roots, glowing` |
| `world_bloom` | Світоквіт / World Bloom | будь-яка | зірка світу | легендарні речі світу 3, Музей | `magical glowing flower made of crystal petals, legendary` |

## Світ 4. Загублена цивілізація (`civilization`)

Фішка: **рунні печатки**. Три рунні блоки поруч треба вибити в правильному порядку (порядок видно на стіні),
тоді відкривається сховок із рудою.

| id | Назва (UA / EN) | Зона | Роль | Для чого | Meshy |
|---|---|---|---|---|---|
| `ancient_metal` | Давній метал / Ancient Metal | 1 | основна | зброя ступеня 6 | `ancient bronze metal ingot-like chunk with engravings` |
| `rune_stone` | Рунний камінь / Rune Stone | 1 | основна | броня «Бронза вартового» | `sandstone chunk with a glowing turquoise rune carved on it` |
| `relic_shard` | Уламок реліквії / Relic Shard | 2 | основна | артефакти Музею, квести | `broken piece of an ancient golden relic with gems` |
| `ancient_energy` | Давня енергія / Ancient Energy | 2 | основна | ступінь 6 | `turquoise energy orb held in a bronze cage` |
| `civ_core` | Ядро цивілізації / Civilization Core | 3 | основна | найкращі речі світу 4 | `ornate bronze sphere with rotating turquoise rune rings` |
| `sun_lapis` | Сонячний лазурит / Sun Lapis | 3 | самоцвіт | дорогий продаж, трофей стража | `deep blue lapis stone with golden sun pattern` |
| `rune_seal` | Рунна печатка / Rune Seal | 2–3 | фішка | 3 блоки в правильному порядку: сховок | `stone block with a big glowing rune seal on the front` |
| `founders_coin` | Монета засновників / Founders' Coin | будь-яка | зірка світу | легендарні речі світу 4, Музей | `huge ancient golden coin with a glowing sun emblem, legendary` |

## Світ 5. Магмове царство (`magma`)

Фішка: **гаряча руда**. Блок то розпечений, то холоне. Б'єш гарячим, отримуєш ×2, але трохи обпікаєшся
(броня «Горнова» захищає). Холодним безпечно, але звичайна кількість.

| id | Назва (UA / EN) | Зона | Роль | Для чого | Meshy |
|---|---|---|---|---|---|
| `obsidian` | Обсидіан / Obsidian | 1 | основна | зброя ступеня 7 | `sharp black glassy obsidian shard` |
| `magma_ore` | Магмова руда / Magma Ore | 1 | основна | броня ступеня 7 | `dark rock chunk with glowing orange magma veins` |
| `infernal_crystal` | Пекельний кристал / Infernal Crystal | 2 | основна | ступінь 7 | `red-orange crystal cluster glowing like fire` |
| `volcanic_core` | Вулканічне ядро / Volcanic Core | 2 | основна | ступінь 7 | `round volcanic rock with a glowing molten center` |
| `fire_essence` | Вогняна есенція / Fire Essence | 3 | основна | найкращі речі світу 5 | `living flame trapped inside a crystal vial shape` |
| `ember_ruby` | Жаровий рубін / Ember Ruby | 3 | самоцвіт | дорогий продаж, трофей титана | `big faceted ruby with fire glowing inside` |
| `hot_ore` | Гаряча руда / Hot Ore | 2–3 | фішка | розпечена: ×2, але опік | `ore chunk glowing white-hot with heat shimmer` |
| `volcano_tear` | Сльоза вулкана / Volcano Tear | будь-яка | зірка світу | легендарні речі світу 5, Музей | `teardrop of glowing molten gold-orange glass, legendary` |

## Світ 6. Крижана безодня (`frozen`)

Фішка: **вмерзла руда**. Руда вмерзла в лід: спершу розбий лід, тоді вона висковзує й котиться по підлозі.
Наздожени, поки не впала в тріщину.

| id | Назва (UA / EN) | Зона | Роль | Для чого | Meshy |
|---|---|---|---|---|---|
| `frost_crystal` | Морозний кристал / Frost Crystal | 1 | основна | зброя ступеня 8 | `pale blue frost crystal cluster with snowflake patterns` |
| `frozen_metal` | Мерзлий метал / Frozen Metal | 1 | основна | броня «Сяйво півночі» | `metal ore chunk covered in frost and icicles` |
| `eternal_ice` | Вічний лід / Eternal Ice | 2 | основна | ступінь 8 | `perfectly clear block of ice that never melts, faint glow` |
| `glacial_core` | Льодовикове ядро / Glacial Core | 2 | основна | ступінь 8 | `sphere of deep blue glacier ice with a bright core` |
| `frost_essence` | Морозна есенція / Frost Essence | 3 | основна | найкращі речі світу 6 | `swirling white-blue frost mist inside a crystal shell` |
| `aurora_pearl` | Перлина сяйва / Aurora Pearl | 3 | самоцвіт | дорогий продаж, трофей колоса | `pearl shimmering with green and violet aurora colors` |
| `frozen_ore` | Вмерзла руда / Frozen Ore | 2–3 | фішка | розбий лід, наздожени руду | `ore chunk frozen inside a block of clear ice` |
| `winter_star` | Зимова зоря / Winter Star | будь-яка | зірка світу | легендарні речі світу 6, Музей | `glowing six-pointed ice star crystal, legendary` |

## Світ 7. Ядро (`core`)

Фішка: **реакторний кристал**. Величезний кристал на весь сервер: усі гравці світу б'ють його разом, шкала
наповнюється, і після вибуху кожен, хто бив, отримує нагороду. Це серверне завдання реактора з GDD.

| id | Назва (UA / EN) | Зона | Роль | Для чого | Meshy |
|---|---|---|---|---|---|
| `core_fragment` | Уламок ядра / Core Fragment | 1 | основна | зброя й броня ступеня 9 | `jagged dark crystal fragment with pink energy cracks` |
| `void_metal` | Метал порожнечі / Void Metal | 1 | основна | ступінь 9 | `dark chrome metal chunk with starry void reflections` |
| `pure_energy` | Чиста енергія / Pure Energy | 2 | основна | ступінь 9–10 | `ball of pure white-pink energy crackling` |
| `ancient_essence` | Прадавня есенція / Ancient Essence | 2 | основна | ступінь 10 | `glowing golden mist inside a floating crystal` |
| `reality_crystal` | Кристал реальності / Reality Crystal | 3 | основна | найкращі речі гри | `crystal that looks like a crack in reality, pink and violet light inside` |
| `time_shard` | Скалка часу / Time Shard | 3 | самоцвіт | дорогий продаж, трофей стража ядра | `crystal shard with a tiny glowing clock face inside` |
| `reactor_crystal` | Реакторний кристал / Reactor Crystal | 2–3 | фішка | б'є весь сервер разом, нагорода всім | `giant glowing pink reactor crystal with energy rings, huge` |
| `million_ore` | Руда мільйона / Million Ore | будь-яка | зірка світу | **продається за 1 000 000 $**, Музей. Назва гри в одному камені | `legendary glowing ore chunk made of gold and pink crystal with a shining dollar-like sparkle, original design` |

## Як руда пов'язана з рештою

| Що куємо | Із чого |
|---|---|
| Зброя ступеня N | 2 основні руди світу + есенція монстрів + гроші (`weapons-catalog.md`) |
| Броня світу | 2 інші основні руди того ж світу (`armor-catalog.md`) |
| Кирки | метали світів (каталог кирок буде наступним) |
| Легендарні та міфічні речі | + зірка світу |
| Трофеї босів (покращення) | самоцвіт світу |
| Музей | по одному шматку кожної руди світу: набір дає постійний бонус |

## Meshy

Шматок руди це те, що лежить у сумці й летить у бункер (`ItemTemplates/<id>`, як зараз).

> **Стиль:** `stylized low poly fantasy game resource item, hand-painted texture, chunky readable shape, bright saturated
> colors, glowing accents, single small object, plain background, no text, no logo`

До 400 трикутників на шматок. Блок руди на карті робить автор карти: **одна форма каменю на світ** + вкраплення
кольору руди (≤ 200 трикутників, як у `for-designer.md`). Особливі блоки (жила, нестабільна, жеода, фішка, зірка)
мають власний вигляд, бо гравець має впізнати їх здалеку. Зірка світу світиться й видна крізь туман.

Порядок генерації: спершу світи 1–2 (16 шматків) і 5 особливих блоків у вигляді світу 1.

## Відкриті питання

1. 8 руд на світ і 5 спільних особливих блоків: так?
2. Нестабільна руда, що ранить гравця: ок для першого світу, чи лише з другого?
3. Руда мільйона за 1 000 000 $: залишаємо як фінальну «мрію» гри?
4. Вугілля як паливо кузні: робимо, чи це зайве ускладнення?
