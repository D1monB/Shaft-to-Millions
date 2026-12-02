# Каталог артефактів Музею + наскрізна історія (план, 2026-12-02)
> **Рішення 127 (опитування 2026-12-02) має перевагу над цим файлом:** таблиця «Відповіді на відкриті питання» у [weapons-mobs-plan.md](weapons-mobs-plan.md).

Дизайн-план для Meshy та коду. Артефакти вже описані в пакеті світів (`config/gear/artifacts.ts`, рішення 078, не
підключено): по 6 на світ, кожен з одного **фіксованого** джерела (зона, таємна кімната, квест, бос), без випадковості
й дублікатів. Набір світу дає титул і постійний бонус (гроші, удача, фабрика), без бойової сили, з межею 15 %.
**Ця основа добра, лишаємо її.** Бракувало: історії, вигляду, зв'язку з новими мобами та босами.

Реалізація: розділ «Артефакти» в [weapons-mobs-plan.md](weapons-mobs-plan.md).

## Що додаємо

1. **Кожен артефакт має одне речення історії** (видно в Музеї) і підказку для Meshy.
2. **Сьомий артефакт світу: сторінка щоденника Першого шахтаря.** 7 сторінок розповідають історію гри.
   Зібрав усі 7: фінальна сцена в Ядрі, титул «Шахтар мільйонів» і **косметичний** золотий ореол кирки (без сили).
3. Артефакти бос-джерела звірені з новими босами: у шахтах бос тепер Король гоблінів (якщо схвалиш).
4. Артефакт видно: на постаменті в Музеї він крутиться й світиться; у книзі колекції сірий силует, поки не знайдено,
   і підказка, **де** шукати (зона, кімната, квест, бос). Так гравець знає, куди йти.

## Історія Першого шахтаря (власна, коротко)

Колись шахтарка на ім'я **Міра Глибинна** почула, що під горою лежить руда, яка коштує мільйон. Вона копала світ за
світом, записуючи все в щоденник, і зникла біля Ядра. Її сторінки розкидані по світах. Гравець іде її слідом.

| Сторінка | Світ | Що в ній (одне речення в грі) |
|---|---|---|
| 1 | Шахти | «Гобліни сміються з мене, але під цими рейками щось співає.» |
| 2 | Кристали | «Кристали співали мені дорогу. Я йшла за піснею вниз.» |
| 3 | Глибини | «Тут усе живе, навіть камінь. Корені показали мені двері.» |
| 4 | Цивілізація | «Хтось уже був тут до мене. Вони теж шукали мільйон і побудували місто навколо нього.» |
| 5 | Магма | «Жар нестерпний. Але на стінах та сама руна, що й у місті.» |
| 6 | Лід | «Холод тримає світло всередині. Я чую серце під льодом.» |
| 7 | Ядро | «Руда мільйона не для продажу. Вона тримає світи разом. Я лишаюся її стерегти.» |

Фінальна сцена: у Ядрі гравець знаходить її ліхтар біля Руди мільйона (Міра стала Стражем ядра? **[РІШЕННЯ]**:
або бос це її охоронець, або вона сама; друге сильніше, але бос тоді має бути не страшним, а сумним).

## Артефакти за світами

Стиль Meshy: `stylized low poly fantasy collectible artifact, hand-painted texture, small museum item, bright colors,
glowing accents, readable silhouette also as an icon, single object, plain background, no text, no logo`.
До 600 трикутників на артефакт (як у `for-designer.md`).

### Шахти (`mines`) · набір «Розвідник тунелів»: +3 % грошей

| id | Назва | Джерело | Історія | Meshy |
|---|---|---|---|---|
| `mines_lamp` | Лампа шахтаря | зона `mines_2` | Її світло досі тепле, хоча олії в ній немає. | `old brass miner's oil lamp with warm glowing flame` |
| `mines_spike` | Золотий костиль | таємна `mines_cart_vault` | Ним забили першу рейку в цих тунелях. | `golden railroad spike with engraved pattern` |
| `mines_whistle` | Свисток бригадира | таємна `mines_cracked_wall` | Кроти досі зупиняються, коли чують його. | `small brass whistle on a leather cord` |
| `mines_map` | Порвана карта тунелів | квест `mines_q1` | Половина тунелів на ній ще не прокопана. | `torn old paper map of mine tunnels rolled half open` |
| `mines_helmet` | Перша каска | квест `mines_q3` | Вм'ятина збоку від каменя, що мав убити власника. | `dented old mining helmet with a cracked headlamp` |
| `mines_tooth` | Золотий зуб Ґоркса | бос `goblin_king` (було `golem`) | Король гоблінів вибив його собі сам, щоб купити корону. | `big golden goblin tooth on a chain, shiny` |
| `mines_page` | Сторінка щоденника I | таємна (нова) | Див. історію, сторінка 1. | `old journal page with sketches, pinned with a small pickaxe pin, glowing edges` |

### Кристали (`caverns`) · «Співець кристалів»: +5 % удачі (лише безкоштовні шанси)

| id | Назва | Джерело | Історія | Meshy |
|---|---|---|---|---|
| `caverns_fork` | Камертон-кристал | зона `caverns_2` | Дзвенить, коли поруч рідкісна руда. | `crystal tuning fork glowing cyan` |
| `caverns_pearl` | Перлина відлуння | таємна `caverns_song` | Якщо прикласти до вуха, чути печеру. | `pearl with sound ripples glowing around it` |
| `caverns_geode` | Подвійна жеода | таємна `caverns_geode_wall` | Дві половинки, що світяться лише разом. | `geode split in two halves, purple crystals inside` |
| `caverns_lens` | Призмова лінза | квест `caverns_q1` | Крізь неї видно приховані двері. | `round crystal lens in a silver frame casting rainbows` |
| `caverns_boat` | Скляний човник | квест `caverns_q3` | Хтось плавав ним по підземних озерах. | `tiny glass boat with a crystal sail` |
| `caverns_core` | Іскра голема | бос `crystal_golem` | Залишок серця, яке билося тисячу років. | `small pulsing blue crystal spark in a stone cradle` |
| `caverns_page` | Сторінка щоденника II | таємна (нова) | Сторінка 2. | `journal page with crystal sketches, glowing edges` |

### Глибини (`depths`) · «Садівник глибин»: +5 % швидкості фабрики

| id | Назва | Джерело | Історія | Meshy |
|---|---|---|---|---|
| `depths_seed` | Місячне насіння | зона `depths_2` | Проростає лише в повній темряві. | `glowing pale blue seed` |
| `depths_flute` | Очеретяна сопілка | таємна `depths_sprouts` | Паростки ростуть швидше під її мелодію. | `small reed flute with leaves` |
| `depths_nest` | Шовкове гніздо | таємна `depths_root_wall` | Метелики повертаються до нього щоночі. | `silky moth nest with glowing threads` |
| `depths_amber` | Співучий бурштин | таємна `depths_lever` | У ньому застиг світлячок, що ще світить. | `amber stone with a glowing firefly inside` |
| `depths_journal` | Щоденник ботаніка | квест `depths_q3` | Записи про рослини, яких ніхто не бачив. | `leather botanist journal with pressed glowing leaves` |
| `depths_bloom` | Цвіт серця | бос `root_beast` | Квітка, що росла на серці коренезвіра. | `heart-shaped glowing pink flower` |
| `depths_page` | Сторінка щоденника III | таємна (нова) | Сторінка 3. | `journal page with root sketches, glowing edges` |

### Цивілізація (`civilization`) · «Хранитель знань»: +5 % грошей

| id | Назва | Джерело | Історія | Meshy |
|---|---|---|---|---|
| `civilization_coin` | Монета Хранителів | зона `civilization_2` | Нею платили за вхід до міста. | `ancient bronze coin with a sun emblem` |
| `civilization_mask` | Маска Хранителя | таємна `civilization_pillars` | Обличчя без рота: Хранителі не говорили, лише писали. | `bronze ceremonial mask without a mouth, turquoise eyes` |
| `civilization_gear` | Сонячна шестерня | таємна `civilization_plates` | Частина механізму, що відчиняв місто. | `golden gear with sun rays` |
| `civilization_tablet` | Рунна табличка | квест `civilization_q1` | Та сама руна, що на руді мільйона. | `stone tablet with glowing turquoise runes` |
| `civilization_compass` | Латунний компас | квест `civilization_q3` | Стрілка показує не північ, а вниз. | `brass compass with the needle pointing down` |
| `civilization_eye` | Око стража | бос `ancient_sentinel` | Воно досі стежить за тим, хто його тримає. | `glowing turquoise gem eye in a bronze setting` |
| `civilization_page` | Сторінка щоденника IV | таємна (нова) | Сторінка 4. | `journal page with temple sketches, glowing edges` |

### Магма (`magma`) · «Ходок по вогню»: +7 % швидкості фабрики

| id | Назва | Джерело | Історія | Meshy |
|---|---|---|---|---|
| `magma_anvil` | Маленьке ковадло | зона `magma_2` | Ковалі-велетні кували на ньому голки. | `tiny glowing hot anvil` |
| `magma_feather` | Жарке перо | таємна `magma_stones` | Не згоряє, а лише світиться. | `fiery orange feather glowing` |
| `magma_mirror` | Обсидіанове дзеркало | таємна `magma_obsidian_wall` | Показує не тебе, а те, що за спиною. | `black obsidian hand mirror with ember frame` |
| `magma_bellows` | Старі міхи | таємна `magma_lever` | Ними роздмухували вогонь у серці гори. | `old leather bellows with brass details` |
| `magma_tongs` | Ковальські кліщі | квест `magma_q3` | Тримали руду, що не можна торкатися. | `blacksmith tongs holding a glowing ember` |
| `magma_crown` | Жарина титана | бос `magma_titan` | Вугілька, що зігріває долоні й через рік. | `glowing ember coal shaped like a small crown` |
| `magma_page` | Сторінка щоденника V | таємна (нова) | Сторінка 5. | `scorched journal page with rune sketches, glowing edges` |

### Лід (`frozen`) · «Слідопит льодів»: +7 % удачі (лише безкоштовні шанси)

| id | Назва | Джерело | Історія | Meshy |
|---|---|---|---|---|
| `frozen_skate` | Прадавній ковзан | зона `frozen_2` | Його лезо з того самого льоду, що й озеро. | `ancient ice skate with a crystal blade` |
| `frozen_snowglobe` | Тиха снігова куля | таємна `frozen_slide` | Сніг у ній падає вгору. | `snow globe with snow floating upward` |
| `frozen_lantern` | Холодний ліхтар | таємна `frozen_ice_wall` | Світить синім і холодить руки. | `lantern with blue cold flame and frost` |
| `frozen_horn` | Ріг наглядача | квест `frozen_q1` | Його звук кличе вовків додому. | `curved horn carved from ice with silver bands` |
| `frozen_scarf` | Шарф дослідника | квест `frozen_q3` | Теплий, хоч пролежав у льоду століття. | `red knitted scarf with frost crystals` |
| `frozen_shard` | Скалка колоса | бос `frost_colossus` | У ній застигло полярне сяйво. | `ice shard with aurora light inside` |
| `frozen_page` | Сторінка щоденника VI | таємна (нова) | Сторінка 6. | `frosted journal page with heart sketch, glowing edges` |

### Ядро (`core`) · «Серце світу»: +7 % грошей

| id | Назва | Джерело | Історія | Meshy |
|---|---|---|---|---|
| `core_battery` | Перша батарея | зона `core_2` | Живила місто Хранителів тисячу років. | `ancient glowing pink battery cell` |
| `core_prism` | Чиста призма | таємна `core_beams` | Розкладає світло на кольори всіх світів. | `perfect crystal prism with seven colored beams` |
| `core_key` | Ключ реактора | таємна `core_plates` | Відмикає двері, яких ще немає. | `ornate golden key with pink glowing core` |
| `core_switch` | Останній рубильник | таємна `core_lever` | Хтось колись хотів вимкнути все. Не вимкнув. | `old big lever switch with pink sparks` |
| `core_blueprint` | Креслення ядра | квест `core_q3` | План, як світи тримаються разом. | `glowing blueprint scroll with a sphere diagram` |
| `core_star` | Зірка стража | бос `core_guardian` | Тепла, як рука друга. | `small glowing star with gold and pink light` |
| `core_page` | Сторінка щоденника VII | фінал історії | Сторінка 7. | `last journal page glowing gold, with a lantern drawing` |

## Наскрізний набір «Шлях Міри»

7 сторінок щоденника (по одній з кожного світу). Нагорода: титул «Шахтар мільйонів», косметичний золотий ореол
кирки й фінальна сцена. Без бойової сили, без бонусу до грошей (усі бонуси вже в наборах світів).

## Відкриті питання

1. Історія Міри Глибинної як наскрізний сюжет: так? Ім'я можна змінити.
2. Фінал: Міра стала Стражем ядра, чи бос її охоронець?
3. Сьомий артефакт (сторінка) у кожному світі: так, чи лишити 6?
