# Codex: анімації з нуля (2026-12-03)

Гілка: **`codex/combat-impact`**. Починай з неї, а не з `codex/base`.

```
git fetch origin
git switch codex/combat-impact
git pull --ff-only
```

По класах, спільний промпт і правила: [animations/README.md](animations/README.md).

## Стан

- Усі анімації з коду видалені (рішення 135 у `docs/decisions.md`). Резерв старого: коміт `c1a8e72`, не повертай.
- Анімації роблять **лише в Studio** (Clip Editor чи інший редактор), без поз і KeyframeSequence у коді.
- Код тільки програє ID зі `src/shared/config/animation/combat-animations.ts` через
  `src/client/features/combat/animation/clip-player.ts`.
- Слоти, тривалості й маркери (`Charge`, `Swing`, `VFX`, `Hit`): [animation-slots.md](animation-slots.md).
- Всі слоти порожні. Почати з одного кліпу (перша атака списом) і перевірити в Play.

## Асети

Власник гри (experience `10778863772`) не той самий акаунт, що в розробника: кожному новому асету потрібен дозвіл
(у Studio клік по рядку «Click to share access» в Output).

## Не чіпати

Серверну шкоду, хітбокси, хвилі, кулдауни, пули, culling і «Fewer Effects».
