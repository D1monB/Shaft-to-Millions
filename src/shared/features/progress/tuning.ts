// Numbers of the player's level (decision 088). Level 2 takes FIRST_LEVEL_XP, each next level LEVEL_XP_STEP more.
export const FIRST_LEVEL_XP = 100;
export const LEVEL_XP_STEP = 50;
export const MAX_PLAYER_LEVEL = 100;

// Boss cores (decision 102). Kept small on purpose: a reason to try the arena, never a must for a miner.
export const MAX_BOSS_CORES = 6;
/** What each factory core adds to the line's speed (0.04 = +4%). */
export const BOSS_CORE_LINE_SPEED = 0.04;
/** What each bag core adds to the bag's capacity. */
export const BOSS_CORE_BAG_BONUS = 0.04;
