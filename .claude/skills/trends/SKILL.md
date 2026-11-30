---
name: trends
description: Monthly trend check - run the trend-analyst agent, then the game-designer agent on top of its report, and give the developer a short poll of the best original ideas. Use when the developer says "/trends", "що зараз у тренді" or before planning a new phase.
disable-model-invocation: true
---

1. Run the `trend-analyst` agent. It writes `docs/research/trends-YYYY-MM-DD.md`.
2. Run the `game-designer` agent and tell it to read that file and propose at most 5 ideas that fit
   `docs/GAME_DESIGN_DOCUMENT.md` and the current phase in `docs/DEVELOPMENT_ROADMAP.md`.
3. Run `compliance-reviewer` on the proposals only if any touches Robux, random rewards, trading or player text.
4. Ask the developer with AskUserQuestion (multiSelect) which ideas go into `docs/TASK_BACKLOG.md`. Add only the chosen
   ones, as [код]/[модель]/[разом] lines with size S/M/L, under "Потім". Nothing is built in this skill.
5. Reply in Ukrainian: 5 lines of trends with source links, the chosen ideas, where they were added.
