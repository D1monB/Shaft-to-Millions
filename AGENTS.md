# AGENTS.md

Instructions for any coding agent (Codex CLI, Gemini CLI, Qwen Code, OpenCode, Aider, Cline, Cursor and others).
The full rules are in `CLAUDE.md`: **read it first**, then `AI_MEMORY.md` and `docs/briefs/handoff-2026-12-02.md`.

## Must-follow summary

- Roblox game in roblox-ts (TypeScript to Luau), Rojo, Lune tests. The developer writes replies in Ukrainian; code,
  identifiers and comments are English.
- The SERVER decides everything that matters (money, damage, items). The client only shows effects and sends intent.
  Validate every RemoteEvent argument (types, ranges, NaN), rate limit it, never trust client values.
- Game content is DATA in `src/shared/config`. Pure logic lives in `src/shared/features/*` with unit tests (also for bad
  input: NaN, infinity, negative, wrong types). Feature slices: import another feature only through its `index.ts`.
- Luau reserved words cannot be variable names: `end`, `next`, `local`, `repeat`, `until`, `then`, `self`.
  Use `.size()` on arrays, `typeIs(x, "number")`, no `any`, no `LuaTuple`.
- Do not edit `.rbxl`/`.rbxm` files, `out/`, `node_modules/`, `.env`, or `.claude/settings.json`.

## Before you finish any task (all three must pass)

```
npm run build
npm run lint
npm test
```

Work on a short branch (`feat/...`, `fix/...`, `docs/...`) from `develop` and open a pull request; `develop` and `main`
are protected and CI must pass. Do not push to them directly. A new thing that needs a 2D/3D picture or model adds rows to
`docs/briefs/art-queue.md` in the same pull request. Decisions are recorded in `docs/decisions.md` (grep it, do not read
it whole).

## Good tasks for a smaller or free model

Data entries in `src/shared/config`, translations in `src/shared/config/i18n/*`, unit tests, art-queue rows, docs.
Ask for a strong model or the developer for anything that moves value between players, changes the profile schema, or
touches security. See `docs/briefs/delegation.md`.

Working with Codex next to Claude Code: `docs/briefs/codex-workflow.md` and `scripts/ask-codex.ps1`.

Current task queue for Codex: `docs/briefs/codex-plan.md` (start on branch `codex/base`).
