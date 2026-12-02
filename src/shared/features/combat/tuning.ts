// Balance numbers of the combat rules (decision 074). Weapons, enemies and arena numbers live in shared/config.

export const DODGE_COOLDOWN_SECONDS = 2.5;
export const DODGE_INVULNERABLE_SECONDS = 0.6;
/** How far the client's dash carries the character. Kept small enough for the movement check. */
export const DODGE_STUDS = 10;

/**
 * The server accepts an action this much before its cooldown ends (share of the cooldown). Messages arrive unevenly,
 * and without slack an honest player who taps on time would lose attacks.
 */
export const COOLDOWN_SLACK = 0.12;

/** Defeated enemies needed for each mastery level of a weapon class (level 0 needs none). */
export const MASTERY_XP: ReadonlyArray<number> = [0, 10, 30, 70, 140, 250, 420, 650, 950, 1_350, 1_850];
export const MASTERY_DAMAGE_PER_LEVEL = 0.03;

/** Lifesteal and the leech blessing together never heal more than this in one second. */
export const HEAL_CAP_PER_SECOND = 12;

export const CRYSTAL_CRIT_BONUS = 0.12;
/** Nature: this share of the damage dealt heals the player. Counts against HEAL_CAP_PER_SECOND like any lifesteal. */
export const NATURE_LIFESTEAL = 0.03;
/** Fire: this share of the hit again, spread over the burn time. A new hit refreshes it, it never stacks. */
export const BURN_SHARE = 0.9;
export const BURN_SECONDS = 3;
export const FROST_SLOW = 0.4;
export const FROST_SECONDS = 2;
/** Storm: the hit jumps to one more enemy this close to the first one. */
export const STORM_RADIUS = 14;
export const STORM_POWER = 0.5;

/** A wave pays a player who landed at least this many hits in it. One tap is not taking part. */
export const MIN_HITS_FOR_REWARD = 3;
/** ... or at least this share of the wave's whole health. */
export const MIN_DAMAGE_SHARE = 0.1;
/** An enemy's essence and mastery go to those who dealt at least this share of its health. */
export const HELPER_DAMAGE_SHARE = 0.05;

// The ember colossus's safe-field attack (decision 106).
/** How far around the victim the floor is covered. */
export const SAFE_FIELD_RADIUS = 30;
export const SAFE_FIELD_CIRCLE_RADIUS = 6;
/** The most circles one attack marks: each is a message entry and an effect on every phone. */
export const SAFE_FIELD_MAX_CIRCLES = 28;
export const SAFE_SPOT_RADIUS = 7;
/** Below half health. */
export const SAFE_SPOT_ENRAGED_RADIUS = 5;
/**
 * The safe place is this far from the victim, near enough to walk to. The nearest must not be under the safe radius plus
 * the circle radius, or the circle under the victim could not be drawn and standing still would be safe.
 */
export const SAFE_SPOT_MIN_AWAY = 14;
export const SAFE_SPOT_MAX_AWAY = 17;
export const SAFE_FIELD_EXTRA_WINDUP = 0.7;

/** The ring attack: circles this far from the boss. With these numbers they cover about 8.5 to 17 studs without a gap. */
export const RING_AWAY = 13;
export const RING_CIRCLE_RADIUS = 5;
export const RING_CIRCLES = 16;
export const RING_EXTRA_WINDUP = 0.6;

/** A lane warning (a ranged mob's shot) is drawn as a row of circles; each one is a message entry and an effect. */
export const LANE_MAX_CIRCLES = 24;

/** How fast a charging mob crosses its lane. Faster than a player runs, but it only happens after a warning. */
export const CHARGE_SPEED = 34;

/** A splitting mob never leaves more pieces than this: each one is a body on every phone. */
export const MAX_SPLIT_PIECES = 4;

/** The fire a bomb leaves on the ground: how long it burns, how often it hurts and how much (share of the mob's damage). */
export const FIRE_SECONDS = 3;
export const FIRE_TICK_SECONDS = 0.5;
export const FIRE_TICK_SHARE = 0.15;

/** A flyer hovers this high above the floor and circles its target at this speed (radians a second). */
export const FLYER_HOVER = 4;
export const FLYER_ORBIT_SPEED = 0.9;
