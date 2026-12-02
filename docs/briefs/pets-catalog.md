# Каталог улюбленців: 7 світів × 5 + мутації (план, 2026-12-02)
> **Рішення 127 (опитування 2026-12-02) має перевагу над цим файлом:** таблиця «Відповіді на відкриті питання» у [weapons-mobs-plan.md](weapons-mobs-plan.md).

Дизайн-план для Meshy та коду, той самий підхід, що у [weapons-catalog.md](weapons-catalog.md). **У грі цього ще немає.**
Реалізація: розділ «Улюбленці» в [weapons-mobs-plan.md](weapons-mobs-plan.md).

## Що є зараз і що змінюємо

Зараз: 5 улюбленців (кріт, жук, метелик, ящірка, голем), усі дають **лише бонус до продажу**, різниця лише в числі.
Добуваються зі скрині за кристали або прирученням істоти на шарі (нагодувати рудою). Одночасно до 3.

GDD (розділ 7) обіцяє більше: істоти за світами, мутації, книга колекції, **рідкість визначає спосіб отримання**,
бонуси до грошей, удачі, фабрики, **без бойової сили**. Пропозиція це виконує:

1. **5 улюбленців на світ, 35 разом**, від common до legendary. Кожен схожий на мешканця свого світу (маленька,
   мила версія мобів з каталогу мобів), тож світ і улюбленці впізнаються.
2. **Різні види бонусів**, а не лише продаж. Склад із 3 улюбленців тепер вибір, а не «три найдорожчі».
3. **Кожен рівень рідкості отримується по-своєму**, і всі способи безкоштовні, крім скрині за кристали.
4. **Мутації** (Золота, Кришталева, Тіньова, Веселкова): дві через злиття (не випадково), дві через події.
5. **Книга колекції:** кожен новий вид дає маленький постійний бонус.
6. Наявні 5 id лишаються (збереження не ламаються), але можуть переїхати в інший світ і отримати інший бонус.

## Види бонусів

| Бонус | Що робить | Межа (усі улюбленці разом) |
|---|---|---|
| **Продаж** | + % до ціни продажу руди | 100 % |
| **Руда** | шанс +1 шматок з удару | 50 % |
| **Магніт** | шматки летять до гравця з більшого радіусу | ×2 радіус |
| **Фабрика** | + % швидкості фабрики на ділянці | 60 % |
| **Есенція** | + % есенції з монстрів (для кування) | 50 % |
| **Досвід** | + % досвіду гравця | 50 % |
| **Удача** | + % до **безкоштовних** шансів (жеоди, мутації, жили); ніколи не впливає на скрині й платне | 30 % |
| **Швидкість** | + % швидкості ходьби (у межах `MAX_WALK_SPEED`) | 15 % |

Жодного бонусу до шкоди, здоров'я чи захисту (GDD: улюбленці не дають бойової сили).

## Як отримати (рідкість = спосіб)

| Рідкість | Спосіб | Випадковість |
|---|---|---|
| common | **Приручення** дикої істоти у світі: нагодуй її рудою світу (як зараз) | безкоштовний шанс, показаний на істоті |
| uncommon | Приручення **самоцвітом** світу: шанс вищий | безкоштовний шанс, показаний |
| rare | **Нагорода експедиції** світу (квест) | ні, фіксовано |
| epic | **Міні-бос або бос** світу: шанс з кожної перемоги, і гарантовано на 10-й перемозі без нього | безкоштовний шанс + гарантія |
| legendary | **Зірка світу** або **світова подія** (безкоштовно, шанс показано) **або** скриня улюбленців за кристали | скриня: платний випадковий предмет, шанси видно завжди, прихована для `ArePaidRandomItemsRestricted` |

Гроші ніколи не купують випадкове (рішення 057): яєць за гроші **немає**, хоч GDD колись їх згадував.
Скриня улюбленців містить улюбленців лише тих світів, які гравець уже відкрив.

## Мутації

| Мутація | Як отримати | Бонус | Вигляд |
|---|---|---|---|
| Звичайна | будь-який спосіб вище | ×1 | як модель |
| **Золота** | **злиття 5 однакових** звичайних | ×1,5 | золоте забарвлення, блиск |
| **Кришталева** | злиття 5 однакових золотих | ×2,2 | напівпрозора, світиться зсередини |
| **Тіньова** | шанс під час приручення в **подію світу** | ×2,5 | темний силует, білі очі, дим |
| **Веселкова** | шанс під час **зірки світу** або події, дуже рідко | ×3 | кольори переливаються |

Злиття не випадкове: 5 однакових завжди дають одну мутацію вище. Тіньова й веселкова лише з безкоштовної гри.
У скрині мутацій немає. Мутацію робить код (колір, матеріал, частинки), окремих моделей не треба.

## Книга колекції

Кожен новий вид у книзі: +0,5 % до продажу назавжди (межа +15 %). Повний світ (5 видів): титул світу.
Усі 35: титул «Друг глибин» і косметична аура з маленьких світлячків. Порожні місця показують силует і спосіб отримання.

## Улюбленці

Стиль Meshy: `stylized low poly fantasy pet, chibi cute proportions, big shiny eyes, hand-painted texture, bright colors,
small round body, friendly, A-pose or sitting, full body, front view, plain background, no text, no logo`.
Розмір ≈ 1,5–2 studs, до 800 трикутників, деталь `Root` у центрі. Куди: `ReplicatedStorage/PetModels/<id>` (як зараз).
Анімації: спокій і біг; «дія» нижче це коротка анімація, яку улюбленець іноді робить (лише вигляд).

### Світ 1. Шахти

| id | Назва | Рідкість | Бонус | Дія | Meshy |
|---|---|---|---|---|---|
| `pet_mole` | Кріт-копайко | common | руда | копирсає землю й чхає пилом | `baby mole with a tiny mining helmet and big claws` |
| `pet_hedgehog` | Їжачок-шахтар | uncommon | магніт | до колючок чіпляються камінці | `baby hedgehog with small ore pebbles stuck in its spines` |
| `pet_goblin` | Гоблінча-торгаш | rare | продаж | підкидає монетку | `tiny goblin kid with a coin purse and oversized helmet, cheeky smile` |
| `pet_lampbat` | Ліхтарний кажанчик | epic | досвід | світить ліхтариком у лапках | `baby bat holding a tiny glowing lantern, fluffy` |
| `pet_golem` | Малий голем | legendary | продаж | кладе камінчик на голову | `tiny stone golem with a glowing gold crystal on its head` |

### Світ 2. Кристали

| id | Назва | Рідкість | Бонус | Дія | Meshy |
|---|---|---|---|---|---|
| `pet_shardling` | Скалкошеня | common | удача | крутиться, як дзиґа | `baby crystal creature on stubby legs, blue faceted body` |
| `pet_prismbat` | Призмовий кажанчик | uncommon | досвід | кидає веселкових зайчиків | `baby bat with transparent rainbow crystal wings` |
| `pet_kobold` | Кобольд-ювелір | rare | продаж | розглядає камінець через лупу | `tiny lizard kobold with a monocle and a gem in hands` |
| `pet_crystalturtle` | Кришталева черепашка | epic | фабрика | ховається в панцир | `baby turtle with a glowing crystal shell` |
| `pet_songfox` | Співоча лисиця | legendary | удача | співає, довкола ноти-кристали | `small fox with crystal ears and a glowing tail of sound rings` |

### Світ 3. Живі глибини

| id | Назва | Рідкість | Бонус | Дія | Meshy |
|---|---|---|---|---|---|
| `pet_puffcap` | Пухкошапочка | common | фабрика | пихкає хмаринкою спор | `tiny walking mushroom with a spotted cap and sleepy eyes` |
| `pet_moth` | Насіннєвий метелик | uncommon | есенція | сипле світний пилок | `baby moth with fluffy body and glowing green wings` |
| `pet_beetle` | Жук-рогачик | rare | руда | б'є рогом камінець | `baby rhino beetle with a shiny shell and small horn` |
| `pet_snapjaw` | Квітка-клацалка | epic | магніт | клацає на метеликів | `tiny friendly carnivorous flower in a small pot with legs` |
| `pet_rootfawn` | Корінне оленятко | legendary | руда | з копитець проростають квіти | `baby deer made of roots and moss with glowing flower antlers` |

### Світ 4. Загублена цивілізація

| id | Назва | Рідкість | Бонус | Дія | Meshy |
|---|---|---|---|---|---|
| `pet_cogpup` | Шестерне цуценя | common | фабрика | заводить себе ключиком | `tiny clockwork puppy with a wind-up key on its back, bronze` |
| `pet_scarab` | Золотий скарабейчик | uncommon | продаж | котить золоту кульку | `tiny golden scarab beetle rolling a gold ball` |
| `pet_runewisp` | Рунний вогник | rare | досвід | малює руну в повітрі | `small floating turquoise rune spirit with cute eyes` |
| `pet_owl` | Бронзова сова | epic | удача | крутить голову | `small bronze mechanical owl with turquoise glowing eyes` |
| `pet_sandcat` | Пісочний кіт Хранителів | legendary | продаж | сидить велично, хвіст-пісок | `elegant small sand cat with golden collar and runes, tail of flowing sand` |

### Світ 5. Магма

| id | Назва | Рідкість | Бонус | Дія | Meshy |
|---|---|---|---|---|---|
| `pet_imp` | Жаринчик | common | есенція | жонглює вогниками | `tiny fire imp with ember skin and a flame tuft, playful` |
| `pet_lizard` | Саламандрик | uncommon | швидкість | висуває вогняний язичок | `baby salamander with glowing orange spots` |
| `pet_lavaslime` | Лавовий слизик | rare | руда | булькає | `tiny lava slime with a cute face and cooled crust spots` |
| `pet_anvilcrab` | Краб-ковадло | epic | есенція | стукає клешнею по спині-ковадлу | `small crab with an anvil-shaped shell and glowing claws` |
| `pet_firebird` | Жар-птах | legendary | продаж | розправляє вогняні крила | `small majestic fire bird with glowing ember feathers, original design` |

### Світ 6. Крижана безодня

| id | Назва | Рідкість | Бонус | Дія | Meshy |
|---|---|---|---|---|---|
| `pet_penguin` | Пінгвінчик-шахтар | common | швидкість | ковзає на животі | `chubby baby penguin with a tiny mining helmet and scarf` |
| `pet_frostpup` | Морозне щеня | uncommon | магніт | ловить сніжинки | `fluffy white-blue wolf puppy with ice crystal ears` |
| `pet_yetiling` | Йєтеня | rare | руда | ліпить сніжку | `baby yeti with white fur and blue face, round and fluffy` |
| `pet_aurorafox` | Лисиця сяйва | epic | удача | хвіст переливається сяйвом | `small arctic fox with aurora glowing tail` |
| `pet_icedrake` | Крижаний дракончик | legendary | досвід | видихає сніжинки | `baby ice dragon with crystal wings and frosty breath, cute` |

### Світ 7. Ядро

| id | Назва | Рідкість | Бонус | Дія | Meshy |
|---|---|---|---|---|---|
| `pet_sparkdrone` | Іскродрончик | common | фабрика | крутить пропелером | `tiny cute floating drone with one big eye and pink core` |
| `pet_nullkitten` | Кошеня порожнечі | uncommon | досвід | зникає й з'являється | `small dark kitten with starry fur and white glowing eyes` |
| `pet_plasmaslime` | Плазмовий слизик | rare | руда | іскриться | `tiny plasma slime made of pink and blue energy` |
| `pet_prismsprite` | Призмовий дух | epic | удача | розкладає світло | `small floating spirit made of crystal triangles and light` |
| `pet_millionchik` | Мільйончик | legendary | продаж | підкидає золоту монету й ловить | `tiny round mascot creature made of gold and pink crystal, a little crown, happy face, original design` |

Мільйончик це маленький талісман гри: його варто показати на іконці гри й у рекламі.

## Відкриті питання

1. 5 улюбленців на світ і різні види бонусів: так?
2. Злиття 5 однакових у мутацію (як у популярних «пет»-іграх, але без випадковості): так?
3. Мільйончик як талісман гри: так?
4. Лишаємо 3 слоти для улюбленців, чи відкривати 4-й і 5-й за прогрес (наприклад, повний світ у книзі)?
