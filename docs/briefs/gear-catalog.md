# Каталог спорядження: кирки, сумки, черевики (план, 2026-12-02)
> **Рішення 127 (опитування 2026-12-02) має перевагу над цим файлом:** таблиця «Відповіді на відкриті питання» у [weapons-mobs-plan.md](weapons-mobs-plan.md).

Дизайн-план для Meshy та коду, той самий підхід, що у [weapons-catalog.md](weapons-catalog.md). **У грі цього ще немає.**
Реалізація: розділ «Спорядження» в [weapons-mobs-plan.md](weapons-mobs-plan.md).

## Що є зараз і що змінюємо

Зараз: 10 кирок, 9 сумок, 9 пар черевиків. Назви за матеріалом (мідна, залізна, срібна...), різниця лише в одному
числі (сила, місткість, швидкість). Купуються за гроші.

Пропозиція:
1. **По 10 ступенів, прив'язаних до світів**, як зброя й броня (1–2 шахти, 3–4 кристали, 5 глибини,
   6 цивілізація, 7 магма, 8 лід, 9–10 Ядро).
2. **У кожного ступеня своя фішка**, і **нова річ зберігає фішки попередніх.** Купив нову кирку: вона сильніша
   й уміє все, що вміли старі, плюс щось нове. Кожна покупка відчувається, нічого не губиться.
3. Купівля: **гроші + руда світу** для кирок (зв'язок із каталогом руди), **гроші + відкритий світ** для сумок і
   черевиків. Гроші продаються за Robux, тому поріг світу не дає купити все одразу (як ринок броні).
4. **Id лишаються ті самі** (вони в збереженнях), змінюються назва, вигляд і фішка. Додається по одному новому id для
   10-го ступеня сумки й черевиків.
5. Броня захищає від небезпек світу (шкода), черевики допомагають **рухатися** там (ковзання, лава, мох). Не дублюються.

---

## Кирки (≈ 4 studs, Tool з деталлю `Handle`)

| # | id (не змінюється) | Назва (UA / EN) | Світ | Нова фішка | Meshy |
|---|---|---|---|---|---|
| 1 | `pickaxe_wood` | Перша кирка / Starter Pick | Шахти | немає: просто копає | `simple pickaxe with a wooden handle and a stone head tied with rope` |
| 2 | `pickaxe_copper` | Ліхтарне кайло / Lanternpick | Шахти | **Ліхтар:** особливі блоки (жила, жеода, мімік, нестабільна) підсвічуються в радіусі 40 studs | `copper pickaxe with a small glowing lantern hanging from the handle` |
| 3 | `pickaxe_iron` | Скалкодзьоб / Shardbeak | Кристали | **Скалка:** 10 % шанс удвічі більше шматків | `pickaxe with a sharp blue crystal head like a bird beak, silver handle` |
| 4 | `pickaxe_silver` | Камертонна кирка / Tuning Pick | Кристали | **Відлуння:** 10 % шанс, що удар зачепить сусідній блок; ширше вікно ритму в співочих кристалах | `pickaxe with an amethyst tuning-fork shaped head, glowing violet line between prongs` |
| 5 | `pickaxe_obsidian` | Кореневий заступ / Rootdigger | Глибини | **Магніт:** шматки руди самі летять до тебе з радіусу 15 studs | `pickaxe made of living wood with a moss-covered head and glowing green veins` |
| 6 | `pickaxe_gold` | Рунолом / Runebreaker | Цивілізація | **Руна:** кожен 10-й удар потрійний | `ancient bronze pickaxe with glowing turquoise runes and a floating rune ring` |
| 7 | `pickaxe_lava` | Горнокол / Forgebreaker | Магма | **Жаростійкість:** вибух нестабільної руди й опік гарячої руди не шкодять | `black obsidian pickaxe with glowing lava cracks, ember sparks at the tip` |
| 8 | `pickaxe_titanium` | Морозний дзьоб / Frostbeak | Лід | **Мороз:** нестабільна руда чекає на 2 с довше, вмерзла руда не ковзає; +шанс кристала | `ice pickaxe with a translucent blue head and snowflake details, white fur grip` |
| 9 | `pickaxe_luck` | Зорекол / Starsplitter | Ядро | **Зоря:** +25 % нагороди від зірки світу й реакторного кристала | `futuristic fantasy pickaxe with floating segmented head and pink plasma between segments` |
| 10 | `pickaxe_iridium` | Кирка мільйонера / Millionaire's Pick | Ядро | **Джекпот:** 1 % шанс, що удар дасть ×10 шматків (золотий спалах) | `legendary pickaxe of gold and pink crystal, glowing, coins sparkle shape, ornate and magical` |

Числа (сила, швидкість, ціна) лишаються за формулою прогресу; сила потрібна для зон світів (`worlds.ts`).
Нинішні моделі кирок автора карти лишаються, доки не буде нових з Meshy (код бере Tool за назвою).

## Сумки (за спиною, аксесуар до `UpperTorso`)

| # | id | Назва (UA / EN) | Світ | Нова фішка | Meshy |
|---|---|---|---|---|---|
| 1 | `bag_sack` | Латаний мішок / Patched Sack | Шахти | немає | `patched burlap sack backpack tied with rope` |
| 2 | `bag_leather` | Торба з ліхтариком / Lantern Satchel | Шахти | **Дрібнота:** камінь і вугілля займають пів місця | `leather miner satchel with a small lantern clipped on the side` |
| 3 | `bag_miner` | Кришталевий ранець / Crystal Pack | Кристали | **Самоцвіти:** займають пів місця | `backpack with silver frame and blue crystal compartments glowing` |
| 4 | `bag_riveted` | Відлунна сумка / Echo Bag | Кристали | **Дзвіночок:** коли сумка повна, дзвенить і показує стрілку до ліфта | `purple bag with bat-wing flaps and a small crystal bell` |
| 5 | `bag_reinforced` | Живий кошик / Living Basket | Глибини | **Росте:** раз на хвилину з'являється 1 шматок найдешевшої руди зони, поки є місце | `woven basket backpack made of living vines with small leaves and glowing buds` |
| 6 | `bag_silver` | Скриня писаря / Scribe's Coffer | Цивілізація | **Облік:** +5 % до ціни продажу | `small ancient bronze chest worn as a backpack, turquoise rune lock` |
| 7 | `bag_cargo` | Вогнетривкий вантажник / Fireproof Hauler | Магма | **Сам до бункера:** біля ліфта руда сама летить у бункер | `obsidian-plated hauler backpack with glowing orange seams` |
| 8 | `bag_obsidian` | Крижаний рюкзак / Frost Pack | Лід | **Скарб без місця:** самоцвіти й зірки світу не займають місця | `ice-blue backpack with white fur trim and frozen crystal clasps` |
| 9 | `bag_gravity` | Гравітаційна торба / Gravity Hauler | Ядро | **Гравітація:** радіус магніта ×2 | `dark metal backpack with a floating pink energy orb and orbiting rings` |
| 10 | `bag_rift` (новий) | Кишеня розлому / Rift Pocket | Ядро | **Розлом:** раз на 10 хв кнопка «відправити все на склад» з будь-якого місця | `small portal-like pouch with a swirling pink-violet rift inside, gold frame` |

## Черевики (аксесуар на `LeftFoot` і `RightFoot`, одна модель на обидві ноги)

| # | id | Назва (UA / EN) | Світ | Нова фішка | Meshy |
|---|---|---|---|---|---|
| 1 | `shoes_old` | Стоптані черевики / Worn Boots | Шахти | немає | `old worn leather boots with patches` |
| 2 | `shoes_miner` | Шахтарські чоботи / Miner Boots | Шахти | **Стрибок:** +15 % висоти стрибка | `sturdy miner boots with steel toe caps and laces` |
| 3 | `shoes_light` | Кришталеві скороходи / Crystal Striders | Кристали | **Ривок:** ривок на 10 % далі | `light silver boots with blue crystal heels glowing` |
| 4 | `shoes_riveted` | Тихі кроки / Echo Steps | Кристали | **Тиша:** моби помічають тебе з меншої відстані | `soft purple boots with bat-wing shaped ankle flaps` |
| 5 | `shoes_spring` | Мохоходи / Mossrunners | Глибини | **Мох:** не сповільнюєшся в траві, спорах і калюжах | `boots made of bark and moss with small glowing mushrooms` |
| 6 | `shoes_silver` | Рунні сандалі / Rune Sandals | Цивілізація | **Подвійний стрибок** | `ancient bronze sandals with glowing turquoise rune wings at the ankles` |
| 7 | `shoes_jet` | Жароходи / Emberwalkers | Магма | **Лава:** ходиш по застиглій лаві без шкоди | `black obsidian boots with glowing orange soles` |
| 8 | `shoes_gold` | Шиповані унти / Ice Grips | Лід | **Хватка:** не ковзаєш по льоду | `white fur boots with ice spikes on the soles` |
| 9 | `shoes_gravity` | Зоряні кроки / Starsteps | Ядро | **Планування:** повільне падіння, якщо тримати стрибок | `sleek dark boots with pink energy lines and small light wings` |
| 10 | `shoes_rift` (новий) | Кроки розлому / Riftwalkers | Ядро | **Розлом:** ривок стає коротким телепортом (той самий шлях, інший вигляд) | `boots of dark crystal and gold with pink-violet light from cracks` |

Межа швидкості після всіх бонусів (`MAX_WALK_SPEED = 65`) лишається: сервер перевіряє рух.

## Meshy

> **Стиль:** `stylized low poly fantasy game item, hand-painted texture, chunky readable shape, bright saturated colors,
> single object, front view, plain background, no character, no text, no logo`

- Кирка: до 1 500 трикутників, `Handle` там, де рука, головка вгору. Куди: `ServerStorage/PickaxeTemplates` (як зараз).
- Сумка: до 1 200 трикутників, аксесуар до `UpperTorso`, висить на спині.
- Черевики: до 600 трикутників на один черевик, аксесуар до ноги; одна модель, гра ставить копію на другу ногу.
- Порядок генерації: ступені 1–4 усіх трьох (12 моделей), потім решта зі світами.

## Відкриті питання

1. Нова річ зберігає фішки всіх попередніх: так?
2. Кирки за гроші + руду світу (а не лише гроші): так?
3. «Живий кошик» сам вирощує руду: не забагато для економіки? (`balance-analyst` порахує)
4. Подвійний стрибок і планування не ламають карти друга (стрибки на секрети)? Узгодити з ним.
