# AGENTS.md

Instructions for any coding agent (Codex, Gemini CLI, Aider, Cline and others). The developer writes in Ukrainian and
wants replies in Ukrainian; code, identifiers and comments are English.

## Save tokens (do this first)

- Read `AI_MEMORY.md` (short), then only the files your task names. Do not "get to know" the project first.
- **Never read or search `docs/archive/`** (old reports, research, plans) unless the developer asks for it.
- Never read whole: `docs/decisions.md`, `docs/briefs/art-queue.md`, `docs/briefs/mobs-catalog.md`, `docs/economy.md`.
  Search by number or keyword, then read that part.
- Never open: `node_modules/`, `out/`, `include/`, `.codex-out/`, `package-lock.json`, `*.rbxmx`, `*.rbxlx`, and images
  or audio in `docs/concept/` and `assets/` unless the task is about that file.
- Combat work: `docs/briefs/codex-animations.md`, then the one class file in `docs/briefs/animations/`.

## Must-follow rules

- `CLAUDE.md` holds the full rules: read its relevant section before touching server code, player data, money,
  remotes or architecture.
- Roblox game in roblox-ts (TypeScript to Luau), Rojo, Lune tests. The SERVER decides everything that matters; the
  client only shows effects and sends intent. Validate every RemoteEvent argument and rate limit it.
- Content is DATA in `src/shared/config`. Pure logic in `src/shared/features/*` with tests (also bad input). Import
  another feature only through its `index.ts`.
- Luau reserved words cannot be names (`end`, `next`, `local`, `repeat`, `until`, `then`, `self`). Use `.size()`,
  `typeIs(x, "number")`, no `any`.
- Do not edit `.rbxl`, `.env` or `.claude/settings.json`. Do not install packages or skills without approval.
- Never claim something works in Roblox before a Play test: say what to check.

## Before you finish

`npm run build`, `npm run lint`, `npm test` all pass. Branch from the current work branch, no direct pushes to `main` or
`develop`. New pictures or models add a row to `docs/briefs/art-queue.md`; game decisions go to `docs/decisions.md`.

Splitting work between agents: `docs/briefs/delegation.md`, `docs/briefs/codex-workflow.md`.
