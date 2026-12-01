# Кнопки: новий комплект для генерації

Мета: замінити всі старі й невдалі кнопки одним комплектом. **Усі довгі кнопки мають однакову форму** і різняться
лише кольором. Тоді вся гра виглядатиме однаково.

**Куди класти:** `docs/concept/ui-art/buttons-v2/`, назви точно як нижче. Старі картинки не заміняй.

## Спершу одна пробна

Згенеруй лише `btn_gold` і надішли мені. Я перевірю, як вона розтягується, і покажу прев'ю. Решту генеруй після цього,
взявши `btn_gold` за зразок (image reference).

## Довгі кнопки (7)

| Файл | Колір | Де в грі |
|---|---|---|
| `btn_gold` | золотий | «Купити», «Забрати», «Титули», «Почати рейд» |
| `btn_green` | зелений | підтвердити, одягнути, увімкнути |
| `btn_purple` | фіолетовий | звичайна дія, «Надягти», налаштування, мова |
| `btn_red` | червоний | продати, вийти з арени, видалити |
| `btn_cyan` | крижаний блакитний | купити за кристали (кнопки з картинкою ще не прив'язані) |
| `btn_dark` | темний матовий | недоступна дія, «У процесі», замало грошей |
| `btn_claimed` | темно-зелений матовий | «Отримано», «Надіто» |

## Вкладки (2)

Для квестів, інвентаря, крамниці (зліва), рейтингу та зброярні.

| Файл | Вигляд |
|---|---|
| `btn_tab_active` | вибрана: яскрава, із **золотим** обідком |
| `btn_tab_idle` | невибрана: темна, з тонким бузковим обідком |

## Квадратні (3)

| Файл | Вигляд | Де |
|---|---|---|
| `btn_square` | темний фіолетовий квадрат, порожній | друзі, подарунок, «Ще», назад, швидкі дії |
| `btn_square_active` | той самий із золотим обідком | увімкнена швидка дія, вибране |
| `btn_arrow` | той самий квадрат із золотою стрілкою **вправо** | карта (ліву стрілку гра отримає віддзеркаленням) |

Кнопку закриття (`button_close`) і круглу бойову (`round_button`) не генеруй: вони вже є.

**Разом: 12 картинок.**

## Як генерувати, щоб кнопка не ламалася

Гра **розтягує середину** кнопки. Кінці залишаються як є. Тому:

- ❌ жодних відблисків, спалахів, самоцвітів чи візерунків **посередині**;
- ❌ жодних виступів, вирізів і смуг знизу: саме через це зламалася `tab_active`;
- ❌ жодного свічення й тіні **навколо** кнопки, без тексту та значків;
- ✅ верхній і нижній краї ідеально прямі та паралельні;
- ✅ прикраси лише на лівому й правому кінці (крайні 15% ширини), однакові з обох боків;
- ✅ прозорий фон (PNG);
- ✅ кнопка займає майже всю ширину картинки, вигляд строго спереду.

## Запити

**Довгі кнопки та вкладки.** Спільна частина:

```text
single wide horizontal game UI button, 4:1 shape, front view, perfectly symmetrical, dark fantasy RPG style, thick rounded rectangle, bevelled metal rim of even width, small ornament only on the left and right ends, top and bottom edges perfectly straight and uniform, smooth flat centre with a soft vertical gradient, no gems or highlights in the middle, no bottom ledge, no glow, no shadow, no text, no icon, transparent background, fills the whole canvas width
```

Додай на початок опис кольору:

```text
btn_gold = bright brushed gold button with a darker gold rim
btn_green = rich emerald green button with a silver lilac rim
btn_purple = amethyst purple button with a silver lilac rim
btn_red = crimson red button with a silver lilac rim
btn_cyan = icy cyan blue button with a silver rim
btn_dark = matte dark slate purple button with a dull thin rim, looks disabled
btn_claimed = matte very dark green button with a dull green rim, looks completed
btn_tab_active = glowing deep amethyst tab with a bright gold rim
btn_tab_idle = dim dark purple tab with a thin dull lilac rim
```

**Квадратні.** Спільна частина:

```text
single square game UI button, front view, perfectly symmetrical, dark fantasy RPG style, rounded square, bevelled metal rim, flat dark amethyst centre, no glow, no shadow, no text, transparent background, fills the whole canvas
```

```text
btn_square = empty centre, silver lilac rim
btn_square_active = empty centre, bright gold rim
btn_arrow = silver lilac rim, one thick gold chevron arrow pointing right in the centre
```

## Що зроблю я після картинок

1. Оброблю їх, покажу прев'ю з текстом на кнопках різної ширини.
2. Підключу, зокрема кнопки, які зараз намальовані окремим кодом: «Купити» й «Надіто» в крамниці, кнопки квестів,
   «Титули», кнопку закриття крамниці та панелей, «Назад» і кнопки фабрики, вихід з арени, стрілки карти.
3. Приберу старі картинки кнопок і вкладок, які більше не потрібні.
