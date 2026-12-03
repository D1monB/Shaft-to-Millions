---
name: combat-animation
description: Make or improve combat animations, effects, textures, hit reactions and sounds for a weapon class, skill, dodge or the pickaxe in Shaft to Millions. Use when the developer says "animation", "pose", "effect", "VFX", "texture", "skill look", "hit effect", "roll", "make the fight look better", or sends a Play video of a fight to review.
---

# Combat animation and effects (decision 123-125)

The fight must look colourful and heavy. The developer wants detail and quality, sees only what a Play video shows, and
is new to Roblox: reply in Ukrainian, small steps, say exactly what to look at in Play. Never claim something works
before a video or Output shows it ("should work, check like this: ...").

## What exists (read these files, do not re-derive)

| Need | Where |
|---|---|
| Skill numbers (reach, stun, knockback, cooldown) | `src/shared/config/combat/weapons.ts` (`skill(...)`) |
| Animations (made in Studio only, decision 135) | ids in `src/shared/config/animation/combat-animations.ts`, played by `client/features/combat/animation/clip-player.ts`; slots and markers in `docs/briefs/animation-slots.md` |
| Skill colours from their icons | `src/shared/config/animation/skill-looks.ts` (key `<class>:<look>`) |
| Effects drawn in code + texture layers | `src/client/features/combat/effects/effects.ts` (`slash`, `ring`, `bolt`, `spark`, `smoke`, `ghost`, `sprite`, `slashSprite`, `skillHitFx`, `drawDodge`) |
| Texture ids (8 slots) | `src/shared/config/animation/combat-art.ts` |
| Feel: shake, FOV, hit stop, flash | `src/shared/config/animation/combat-fx.ts` (`FEEL`), `client/features/combat/effects/camera-feel.ts`, `shake()` in `effects.ts` |
| Sounds and slots | `src/shared/config/ui/sounds.ts`, played by `client/lib/sounds.ts` (`playSound`, `playSoundOr`) |
| Arena camera | `client/features/combat/effects/arena-camera.ts` |
| Knockback and stun | `shared/features/combat/knockback.ts` (pure), applied in `server/features/combat/battle.ts` |
| Blade look in the hand | `server/features/combat/weapon-visual.ts` (thin blades, guard, Trail) |
| Walk/run/idle swap | `client/features/combat/animation/locomotion.ts` + `shared/config/animation/locomotion.ts` (all ids empty now) |
| Texture and sound checklist | `docs/briefs/combat-assets.md` |

## Rules

- Server decides damage, hits, cooldowns, stun, knockback. Effects and poses are client-only visuals. A change that
  touches the server (knockback, stun) needs a short plan, the developer's yes, a test of the pure part, a
  `balance-analyst` run and an entry in `docs/decisions.md`.
- Everything is data in `shared/config`. Pure maths in `shared/features/combat` with tests (including bad input).
- "Fewer effects" (`isLessEffects()`) must switch off: shake, FOV punch, enemy flash, body ghosting, all texture layers.
- Phones first: effect parts and sprites come from pools; skill hit effects go to at most 4 enemies per blow.
- Only licensed audio (ProSoundEffects, RBLXEssentials) or the developer's own. Never game rips (Silksong, Xenoblade,
  JJS ... appear in Creator Store searches: skip them). Own textures only, no other people's art.

## Animations

- Never author poses in code (decision 135): the developer or an animator makes clips in Studio; we add ids and sync
  effects to the markers.

## Effects

- A skill's colours come from its icon. Add a `skill-looks.ts` entry, then branch in `drawAttack` on `skillLook`.
  Layers that read well: arcs (`slash`) tilted and delayed, smoke (`smoke`), rings, sprites, body ghosting for
  shadow moves, a trail behind the roll. Grow size light hit < finisher < skill < crit.
- Hit effects: `feelImpact` / `skillHitFx` (burst on the enemy, tinted number, tinted flash, `hitSkill` sound).
- Different effects for different enemies are planned (an optional `hitFx` per enemy once the enemies are chosen).
- Always make an empty texture slot harmless (nothing is drawn) so a missing id never breaks a fight.

## Textures (pipeline that worked)

1. The developer generates a picture (white shape on transparent, 512x512, no text) and drops it in
   `docs/concept/ui-art/combat/` (git-ignored) named exactly as the slot (`<slot>.png.jpg` is fine).
2. The picture is almost always a JPEG with the "transparent" checkerboard PAINTED in. Do not use it as is.
   Run `docs/tools/clean_texture.py` (modes `body`, `radial`, `cloud`; see its header), then LOOK at the
   `*_preview.jpg` files (Read them) before going on.
3. Upload with the Studio MCP `upload_image`: it takes HTTP urls, so serve ONLY the output folder on `127.0.0.1`
   (`uv run python -I -m http.server <port> --bind 127.0.0.1` in the background), upload, then stop the server
   (find it with `Get-CimInstance Win32_Process` and stop it). Put the returned `rbxassetid://` ids into `combat-art.ts`.
4. The developer adds each new id to the experience's asset permissions (Creator Hub). The first load can say "being
   generated". Output lines `ContentId: ... failed` name the problem.
5. New slot = new name in `CombatArtName`, `COMBAT_ART`, `COMBAT_ART_NAMES` and a place in `effects.ts` that draws it.

## Studio MCP (what the developer allowed for this feature)

- `upload_image`, `generate_animation`, `execute_luau`, `screen_capture` work; `start_stop_play` asks. Studio must be in
  Edit for `generate_animation`, `execute_luau` (Edit) and the pose lab; if it is in Play, ask the developer to press
  Stop (or stop it only when asked). `generate_animation` wants the developer's prompt text verbatim: show the prompts
  first and get a yes.
- Leftovers in the place from tests: `Workspace.Rig`, `ServerStorage.RBX_ASSISTANT_ANIMGEN`: the developer deletes them.

## Reviewing a Play video

`uv run --with opencv-python-headless python -I docs/tools/video_sheet.py <video> <out.jpg> [start] [step] [count]`
then Read the sheet (use several starts; `--whole` for an overview). Look at: arms and weapons per hit, the roll, running
without sliding, effects colour and size, what stays after leaving the arena. Also read the Output the developer pasted:
`[movement] ... moved faster` at start is the plot teleport (harmless in Studio); `ContentId ... 203785492` is an old
asset of the map, not ours.

## Checklist for a new effect, skill or class (end to end)

1. Plan in 5 lines, ask for the yes if the server is touched or the look changes a lot.
2. Data (`weapons.ts`, `skill-looks.ts`), animation slots, effects, sound slots, texture slots, hit effect.
3. `npm run build`, `npm run lint`, `npm test`; tests for any pure logic.
4. Tell the developer what to check in Play (10-20 s: what to look at, what to listen to, how to toggle "fewer effects").
5. Texture and sound asks as a short list (exact names, size, search words), never invented ids.
6. Record the decision in `docs/decisions.md`; update `docs/briefs/combat-assets.md` when slots change.

## Still open (as of decision 125)

Studio animations for every slot (all empty); a good run and stance; per-enemy hit reactions; more
texture layers per skill (`thin_shockwave_ring` is unused); final hit and skill sounds; real blade models.
