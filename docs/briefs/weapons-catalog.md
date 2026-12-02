# Каталог зброї: 4 класи × 10 ступенів (план, 2026-12-02)
> **Рішення 127 (опитування 2026-12-02) має перевагу над цим файлом:** таблиця «Відповіді на відкриті питання» у [weapons-mobs-plan.md](weapons-mobs-plan.md).

Дизайн-план для генерації моделей у Meshy та для коду. **Зброя вже в коді (рішення 128); точні числа тепер у [economy.md](../economy.md), розділ «Зброя: ступені 1–10». Числа цього файлу лише початковий план.** Реалізація описана в
[weapons-mobs-plan.md](weapons-mobs-plan.md).

Рішення розробника 2026-12-02:
- Класів 4: **меч**, **парні кинджали**, **спис**, **коса**. Дворучний меч, молот, кастети й посох прибираємо.
- 10 ступенів **прив'язані до світів**: зброю кують з руди того світу, тож вона сама розповідає, де ти був.
- Жодна зброя не випадкова й не продається за Robux: кується з руди, есенції та грошей (як зараз).

## Як ступені лягають на світи

| Ступінь | Світ | Рідкість | Стихія | Матеріал / настрій |
|---|---|---|---|---|
| 1 | Забуті шахти | common | none | залізо, дерево, іржа, шахтарські інструменти |
| 2 | Забуті шахти | common | fire | вугілля, жар, ліхтарі |
| 3 | Кришталеві печери | rare | crystal | сині кристали, срібло |
| 4 | Кришталеві печери | rare | crystal | аметист, «співочі» кристали, кажанячі форми |
| 5 | Живі глибини | epic | nature* | живе дерево, мох, світні спори |
| 6 | Загублена цивілізація | epic | storm | давня бронза, бірюзові руни, механізми |
| 7 | Магмове царство | legendary | fire | обсидіан, магма в тріщинах |
| 8 | Крижана безодня | legendary | frost | вічний лід, полярне сяйво |
| 9 | Ядро | mythic | storm | уламки ядра, плазма, частини, що ширяють |
| 10 | Ядро | mythic | crystal | кристал реальності, розлом, світло й темрява разом |

\* **nature** — нова стихія (пропозиція: кожен удар трохи лікує, 2–3 % шкоди). Якщо не схвалиш, ставимо `none`.
Інші стихії вже є в коді: fire підпалює, frost сповільнює, storm перескакує на сусіда, crystal додає шанс криту.

Як видно рідкість здалеку (з `for-designer.md`): common матовий і простий; rare з акцентною вставкою;
epic зі світним елементом; legendary з незвичним силуетом і світінням; mythic такий, що «ого, що це».

## Шаблон для Meshy

Встав **стиль** на початок, потім рядок «Meshy» конкретної зброї. Text to 3D, режим low poly, якщо є.

> **Стиль:** `stylized low poly fantasy game weapon, hand-painted texture, bold readable silhouette, bright saturated
> colors, clean chunky shapes, single object, straight vertical, handle at the bottom, blade pointing up, full length
> visible, plain background, no text, no logo, no character`

Після генерації: ≤ 1 500 трикутників, 1–3 MeshPart, деталь `Handle` там, де кулак, лезо йде вгору (+Y).
Розміри: меч ≈ 4 studs, кинджал ≈ 2 (одна модель, гра дає по копії в кожну руку), спис ≈ 6,5,
коса ≈ 5 (лезо виступає вперед ≈ 2,5). Куди класти: `ServerStorage/WeaponTemplates/<id>`.
Світні частини краще робити матеріалом `Neon`, а не світлом.

---

## Меч (sword): збалансований, комбо з 3 ударів, навички «Вихор» і «Хвиля клинка»

| # | id | Назва (UA / EN) | Стихія | Ідея й особливість вигляду | Meshy |
|---|---|---|---|---|---|
| 1 | `sword_pickiron` | Кайлове лезо / Pick-Iron Blade | none | Перший меч шахтаря: лезо викуване з головки зламаного кайла, руків'я обмотане шкірою | `short sword forged from a broken pickaxe head, rough dark iron blade with hammer marks, wooden grip wrapped in brown leather, simple crossguard made of a bent rail piece` |
| 2 | `sword_lanternbrand` | Ліхтарний клинок / Lanternbrand | fire | У гарді маленький ліхтар у клітці, жар світить крізь щілини леза | `sword with a tiny caged mining lantern built into the crossguard, glowing orange ember light, soot-black steel blade with thin glowing orange cracks near the guard` |
| 3 | `sword_glimmer` | Мерехтливе лезо / Glimmer Edge | crystal | Срібне лезо, вздовж якого ростуть сині кристали, наче іній | `silver sword with small glowing blue crystal shards growing along the blade edge, crystal pommel, elegant slim guard` |
| 4 | `sword_echofang` | Ікло відлуння / Echo Fang | crystal | Лезо як камертон: два зубці з аметисту, між ними світна нитка, що «гуде» | `sword with a forked tuning-fork shaped blade made of purple amethyst, glowing violet line between the two prongs, bat-wing shaped crossguard` |
| 5 | `sword_rootwarden` | Коренеберег / Rootwarden | nature | Лезо з живого дерева з мохом, по ньому біжать світні зелені жилки | `sword with a blade carved from living dark wood, glowing lime-green veins, moss and tiny mushrooms on the guard, root-wrapped handle` |
| 6 | `sword_runeoath` | Рунна присяга / Rune Oath | storm | Давня бронза, бірюзові руни світяться вздовж леза, у навершші кільце, що крутиться | `ancient bronze sword with glowing turquoise runes along the blade, ornate geometric crossguard, floating ring around the pommel` |
| 7 | `sword_cinderheart` | Жаросерце / Cinderheart | fire | Обсидіанове лезо, всередині видно магму, гарда як застиглий вулкан | `black obsidian sword with glowing molten lava core visible through cracks, jagged volcanic crossguard, ember particles shape on tip` |
| 8 | `sword_glaciervow` | Льодова обітниця / Glacier Vow | frost | Лезо з вічного льоду, гарда-сніжинка, вздовж леза стрічка полярного сяйва | `sword with a translucent pale blue ice blade, snowflake shaped crossguard, faint aurora ribbon pattern inside the blade, frosted silver grip` |
| 9 | `sword_starforge` | Зорекузня / Starforge | storm | Лезо з окремих сегментів, що ширяють над руків'ям, між ними плазма | `futuristic fantasy sword whose blade is made of separate floating segments, glowing white-blue plasma between the segments, dark metal core handle` |
| 10 | `sword_worldseam` | Шов світу / Worldseam | crystal | Лезо як розлом у реальності: темний кристал із рожево-фіолетовим світлом усередині | `mythic sword with a blade shaped like a crack in reality, dark crystal shell with bright pink and violet light pouring from inside, golden ornate guard, small orbiting shards` |

## Парні кинджали (daggers): швидкі, 5 ударів, навички «Шквал» і «Тіньовий крок»

| # | id | Назва (UA / EN) | Стихія | Ідея й особливість вигляду | Meshy |
|---|---|---|---|---|---|
| 1 | `daggers_chisel` | Близнюки-зубила / Twin Chisels | none | Два загострені шахтарські зубила з дерев'яними ручками | `dagger made from a sharpened miner's chisel, flat steel blade, wooden handle with iron ring, worn and practical` |
| 2 | `daggers_coalspark` | Вуглеіскри / Coalsparks | fire | Чорні як вугілля леза з помаранчевими розпеченими краями | `curved dagger with a coal-black blade and glowing orange hot edge, ember sparks shape near the tip, charred wood handle` |
| 3 | `daggers_shardwhisper` | Шепіт скалок / Shard Whispers | crystal | Тонкі кинджали з одного кристала, руків'я обмотане срібним дротом | `slim dagger carved from a single glowing blue crystal, silver wire wrapped handle, sharp faceted edges` |
| 4 | `daggers_prismfang` | Призмові ікла / Prism Fangs | crystal | Вигнуті, як ікла кажана, з аметисту з веселковим відблиском | `curved fang-shaped dagger made of purple amethyst with rainbow prism shine, bat-ear shaped guard, dark leather grip` |
| 5 | `daggers_thornkiss` | Поцілунок терну / Thornkiss | nature | Леза з колючої лози, на руків'ї маленька квітка, що світиться | `dagger made of twisted thorny vine, small glowing flower on the pommel, green leaf guard, living plant look` |
| 6 | `daggers_cogtooth` | Зубці шестерні / Cogteeth | storm | Половинки давньої бронзової шестерні, руни світяться бірюзою | `dagger shaped like half of an ancient bronze gear with sharpened teeth, glowing turquoise rune on the blade, small spinning cog on the pommel` |
| 7 | `daggers_emberwing` | Жарокрила / Emberwings | fire | Леза як крила вогняного птаха, пір'я з обсидіану, краї в магмі | `dagger shaped like a fiery bird wing, obsidian feather blade with glowing lava edges, golden handle` |
| 8 | `daggers_frostbite` | Морозні укуси / Frostbite Pair | frost | Бурульки, загострені до леза, руків'я з полярного хутра | `dagger made from a sharp icicle, translucent pale blue ice blade, white fur wrapped handle, frost crystals on the guard` |
| 9 | `daggers_nullshard` | Скалки порожнечі / Null Shards | storm | Чорні скалки, що ширяють над руків'ям, з білими блискавками всередині | `dagger whose blade is a black floating shard above the handle, white lightning crackling inside, dark chrome handle with glowing ring` |
| 10 | `daggers_eclipse` | Подвійне затемнення / Twin Eclipse | crystal | Пара: один золотий «сонячний», другий темний «місячний» (код може красити копії по-різному) | `mythic dagger with a crescent blade, half golden sun metal and half dark moon crystal, glowing eclipse ring at the guard, elegant and magical` |

## Спис (spear): далекий удар, навички «Пронизання» і «Змах»

| # | id | Назва (UA / EN) | Стихія | Ідея й особливість вигляду | Meshy |
|---|---|---|---|---|---|
| 1 | `spear_railspike` | Рейковий шип / Railspike | none | Наконечник з рейкового костиля, держак із шахтної балки | `long spear with a head made from a railroad spike, wooden mine-beam shaft, iron bands, rough and simple` |
| 2 | `spear_drillpoint` | Свердло-вістря / Drillpoint | fire | Спіральне свердло замість наконечника, розпечене від роботи | `spear with a spiral drill bit as the spearhead, glowing orange hot tip, dark metal shaft with copper bands` |
| 3 | `spear_geodelance` | Жеодний спис / Geode Lance | crystal | Наконечник — розколота жеода з кристалами всередині | `spear with a spearhead made of a split geode, rough grey stone outside and glowing blue crystals inside, silver shaft` |
| 4 | `spear_choirpike` | Співоча піка / Choir Pike | crystal | Аметистовий наконечник із отворами, як у флейти, кільця кристалів довкола держака | `spear with a purple amethyst spearhead with flute-like holes, floating crystal rings around the shaft, elegant silver details` |
| 5 | `spear_sporelance` | Споровий спис / Sporelance | nature | Держак з лози, наконечник — світний гриб-голка | `spear with a vine-twisted wooden shaft and a glowing mushroom spike as the spearhead, bioluminescent cyan and green spots` |
| 6 | `spear_sentinelreach` | Досяг вартового / Sentinel's Reach | storm | Давня бронза, під наконечником два рунні кільця, що обертаються | `ancient bronze spear with an ornate leaf spearhead, two glowing turquoise rune rings floating below the head, geometric engravings` |
| 7 | `spear_magmafall` | Магмопад / Magmafall | fire | Обсидіановий наконечник, з якого крапає застигла магма | `spear with a jagged black obsidian spearhead dripping glowing lava, volcanic rock shaft with orange cracks` |
| 8 | `spear_aurorapike` | Полярна піка / Aurora Pike | frost | Крижаний наконечник, з-під нього розвіваються стрічки полярного сяйва | `spear with a long translucent ice spearhead, flowing green and violet aurora ribbons below the head, white silver shaft` |
| 9 | `spear_reactorlance` | Реакторний спис / Reactor Lance | storm | Наконечник із котушкою енергії, держак із світними трубками | `fantasy energy lance with a glowing white-blue coil spearhead, dark metal shaft with glowing tubes, floating core orb` |
| 10 | `spear_axis` | Вісь світів / Axis of Worlds | crystal | Довкола наконечника кружляють 7 маленьких самоцвітів, по одному з кожного світу | `mythic spear with a crystal spearhead of pure light, seven small colorful gems orbiting around the head, golden ornate shaft with starry pattern` |

## Коса (scythe): широкі змахи, лікування, навички «Жнива» і «Жнива душ»

| # | id | Назва (UA / EN) | Стихія | Ідея й особливість вигляду | Meshy |
|---|---|---|---|---|---|
| 1 | `scythe_shaftreaper` | Шахтожнець / Shaftreaper | none | Іржаве лезо на держаку з рейки, прив'язане мотузкою | `scythe with a rusty iron blade tied with rope to a shaft made of an old mine rail, rough handmade look` |
| 2 | `scythe_coalcrescent` | Вугільний серп / Coal Crescent | fire | Чорне лезо-півмісяць із розпеченою кромкою | `scythe with a coal-black crescent blade and glowing orange hot edge, charred wooden shaft with iron rings` |
| 3 | `scythe_quartzmoon` | Кварцовий місяць / Quartz Moon | crystal | Лезо з блакитного кварцу, держак срібний | `scythe with a translucent blue quartz crescent blade, silver shaft with small crystal studs` |
| 4 | `scythe_duskwing` | Сутінкове крило / Duskwing | crystal | Лезо як крило кажана з фіолетового кристала | `scythe with a blade shaped like a bat wing made of purple crystal, dark silver shaft, small amethyst at the joint` |
| 5 | `scythe_bloomreaper` | Квітожнець / Bloomreaper | nature | Лезо з листка, по держаку в'ється квітуча лоза | `scythe with a blade shaped like a giant curved leaf, flowering vine winding around the wooden shaft, glowing pink and green flowers` |
| 6 | `scythe_hourglass` | Пісочний годинник / Hourglass Reaper | storm | У держаку вбудований пісочний годинник, бронзове лезо з рунами | `ancient bronze scythe with an hourglass built into the shaft, glowing turquoise sand inside, runes engraved on the blade` |
| 7 | `scythe_infernal` | Пекельний серп / Infernal Crescent | fire | Обсидіанове лезо, крізь тріщини видно магму, держак як застигла лава | `scythe with a black obsidian blade full of glowing lava cracks, shaft made of cooled lava rock, ember glow` |
| 8 | `scythe_frostmoon` | Морозний місяць / Frostmoon | frost | (вже є в грі) Крижаний півмісяць із візерунком сніжинок | `scythe with a pale blue ice crescent blade with snowflake patterns, white frosted shaft, icicles hanging from the joint` |
| 9 | `scythe_void` | Жнива порожнечі / Void Harvest | storm | (вже є в грі) Темне лезо з білими блискавками, держак ширяє частинами | `scythe with a dark void blade crackling with white lightning, shaft made of floating dark segments, glowing violet core` |
| 10 | `scythe_lastlight` | Останнє світло / Last Light | crystal | Лезо з чистого світла з чорною тріщиною посередині, золотий держак | `mythic scythe with a blade of pure white-gold light with a black crack through the middle, golden ornate shaft, small orbiting light shards` |

---

## Що далі з цим файлом

- Розробник генерує в Meshy, кладе картинки в `docs/concept/ui-art/weapons/` (для іконок) і моделі в Studio.
- Порядок генерації: спершу ступені 1–4 всіх класів (16 моделей, світи 1–2 це MVP), потім решта.
- Числа (шкода, ціни, руда) рахує код за ступенем; таблиця з числами з'явиться в `docs/economy.md` після реалізації.
- Ідея на потім (не робимо зараз): у 10-го ступеня кожного класу своя унікальна пасивка.
