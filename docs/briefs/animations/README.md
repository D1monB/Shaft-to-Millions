# Бойові класи: анімації й VFX з Codex

Кожен клас робимо **окремо**: [спис](spear.md), [коса](scythe.md), [меч](sword.md), [парні клинки](daggers.md).
Спільна база: [codex-animations.md](../codex-animations.md) (гілка, стан), [animation-slots.md](../animation-slots.md)
(слоти й маркери).

## Як користуватися

1. Спершу Codex отримує **спільний промпт** нижче разом з 4 референс-аркушами (крок 1: аудит і базовий VFX).
2. Після твого Play-тесту: по одному класу за раз. Дай Codex файл класу і його референс.
3. Аркуші прикріплюй у чаті Codex. У репозиторій (він публічний) клади лише ті, на які маєш право.

## Уточнення до промпту

Окремої гілки зі старими анімаціями немає: вони збережені в історії гілки `codex/combat-impact`, коміт `c1a8e72`.
Цю історію не переписувати (без force push) і старі анімації не повертати.

## Спільний промпт (кидати Codex як є, англійською)

```text
Starting from our clean baseline (previous animations are safely saved in git history, commit c1a8e72 on
codex/combat-impact — do NOT rewrite that history and do NOT restore them). Keep changes focused, step-by-step, and
token-efficient. Read docs/briefs/codex-animations.md and docs/briefs/animations/README.md first.

Use the 4 attached class reference sheets (Spear, Scythe, Sword, Dual Blades) as the visual and motion reference:
- Palette: #2A1A40 shadows, rich violet energy, bright gold accents and gold critical hits. Use the updated purple/gold sheets and the in-game icons.
- Effects & polish: layered anime slashes, sweeps, thrusts/beams, vortices/rings, shockwaves, roll/dash motion &
  afterimages, weapon/aura glow, and crisp hit/crit impact flashes/blinks.

HOW WE WORK IN THIS CHAT (STRICT RULES):
1. Do NOT ask for or try to build "everything to perfection in one turn": do NOT rewrite all 4 classes or touch
   unrelated systems at once.
2. Separate animations from VFX: R15 keyframe animations are authored/tuned in Roblox Studio (Clip Editor), NOT faked
   via procedural CFrame/RunService/Tween motion hacks or stretched part workarounds. Keep clean hooks/markers so
   Studio animations can plug in cleanly.
3. Codex owns clean client-side VFX presentation, animation marker hooks, glow/flashes/crits, emitter pools/limits,
   distance culling, and the "Fewer Effects" toggle — without changing server hitboxes, damage, waves, or cooldowns
   without confirmation.
4. Prefer proven, free/permissive open-source (MIT/Apache/CC0/public) VFX patterns, sprite/particle textures, or
   starred community repositories/helpers over reinventing complex effects from scratch; avoid unauthorized asset IDs
   ("User is not authorized to access Asset").
5. Keep build, lint, and tests green.

STEP 1 ONLY (AUDIT + BASE VFX LAYER ON CLEAN BASELINE):
1. Audit current client VFX/presentation and asset IDs against the clean baseline and the 4 reference sheets.
2. Implement/wire a clean base layer of VFX, weapon/aura glow, hit/crit flashes, and roll/dash visuals on the clean
   baseline without code-fake motion hacks.
3. Stop after Step 1 and give a concise report so I can test in Play first and tell you whether we need another
   iteration or a per-class pass next:
   - What was audited/wired in Step 1 (and any asset IDs/Studio steps needed).
   - Confirmation that hitboxes, damage, waves, cooldowns, pools, culling, "Fewer Effects", and build/lint/tests
     remain intact.
   - A quick 1-mob Play test checklist (with and without "Fewer Effects").
```

## Правила для ліцензій і асетів

- Чужий код і текстури лише з ліцензією MIT, Apache 2.0 чи CC0; джерело й ліцензію записати в бриф класу.
- Зірки на GitHub ліцензією не є. Без явної ліцензії не брати.
- Кожному новому асету потрібен дозвіл на experience `10778863772` (клік «Click to share access» в Output).
- Нові текстури, іконки й моделі: рядок у [art-queue.md](../art-queue.md).

## Крок 1 — спільні ефекти

У HUD є ID для whirl, blade_wave, flurry, pierce та reap. Іконки cleave, earthsplit, ground_slam, meteor і rapid_fists
слугують зразками силуетів та контрасту. Окремих слотів HUD для них на цій гілці немає.
Ривок використовує вузьку іскру, відступ — півмісяць. Важкий контакт додає кристал, крит — золотий спалах.
Спільні маски spark_streak, crescent_slash_long, thin_shockwave_ring, hit_flash_glow і crystal_shard уже мають ID
у COMBAT_ART. Джерело масок — [власні PNG, CC0](../../../assets/combat/README.md).
