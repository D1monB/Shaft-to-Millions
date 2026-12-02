---
name: new-weapon
description: Add a weapon, weapon class, skill or arena enemy to Shaft to Millions end to end - config entry, names in all four languages, balance check, tests and the designer brief. Use when the developer says "add a weapon", "new enemy", "new boss", "new skill" or the designer proposes one.
---

# New weapon / skill / enemy

Everything is data. Do not add logic unless the thing needs a rule that does not exist yet.

1. **Config.**
   - Weapon: one line in `WEAPONS` (`src/shared/config/combat/weapons.ts`). Position in the list = forge order (the "next weapon" hint).
   - Skill: `SkillId` + `SKILLS`; a class has exactly two.
   - Class: `WeaponClassId`, `WEAPON_CLASSES`, `WEAPON_CLASS_IDS`, `COMBAT_ANIMATIONS`, blade shape in
     `server/features/combat/weapon-visual.ts`. The armory has one tab per class: more than 8 needs a UI change.
   - Enemy: `src/shared/config/combat/enemies.ts`; add it to `buildWave` (`shared/features/combat/waves.ts`).
2. **Balance.** Compare `damage / swingSeconds x targets` with the same tier of other classes. Recipe ore must fit a
   25-piece bag. A wind-up is always longer than the 0.6 s dodge. Run the `balance-analyst` agent for more than one entry.
3. **Rules that never change.** No random or Robux weapons. Recipes use money + bag ore + essence + wave. No blood.
   Original names and designs only.
4. **Names** in en, uk, ru, pl: `weapon.<id>`, `skill.<id>`, `class.<id>`, `enemy.<id>`. `combat/names.test.ts` fails if one is missing.
5. **Saves.** Raising a cap (max temper, max wave) needs a schema version bump (see `profile/schema.ts`).
6. **Designer.** Add the id, name, colour and size to `docs/briefs/for-designer.md`
   (`ServerStorage/WeaponTemplates/<id>` or `EnemyTemplates/<id>`).
7. Gates: `npm test`, `npm run lint`.
