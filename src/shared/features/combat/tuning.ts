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

// Weapon tiers (decision 127): 4 classes x 10 tiers tied to worlds. The numbers of a tier come from these constants
// through weaponTierStats, so a weapon record never carries a hand-typed price. Fitted to the old weapon list.
export const MAX_WEAPON_TIER = 10;
/** Damage of a tier 1 sword hit; every tier hits this much harder than the one before. */
export const TIER_DAMAGE_BASE = 12;
export const TIER_DAMAGE_GROWTH = 1.3;
/**
 * Per-hit damage of a class against the sword. Fast classes hit for less and slow ones for more, so a tier is worth
 * about the same with any class (the old list had daggers at 0.55, spear at 1.35 and scythe at 1.55 of the sword).
 */
export const CLASS_DAMAGE_FACTOR: Readonly<Record<string, number>> = {
	sword: 1,
	daggers: 0.55,
	spear: 1.35,
	scythe: 1.55,
};
/** Money price of tier 1; each tier costs this many times the one before. Rounded to 3 significant digits. */
export const TIER_MONEY_BASE = 150;
export const TIER_MONEY_GROWTH = 3;
/** Essence of tier 1 and the growth per tier. Tuned so total essence up to tier 10 (about 730) matches what waves 1-40 pay. */
export const TIER_ESSENCE_BASE = 4;
export const TIER_ESSENCE_GROWTH = 1.6;
/** Ore pieces from the bag: a tier 1 weapon needs this many, and each tier adds a little, so a bag still holds them. */
export const TIER_ORE_BASE = 15;
export const TIER_ORE_PER_TIER = 1.1;
/** Best cleared arena wave needed to forge each tier (index 0 is tier 1). */
export const TIER_WAVE_GATE: ReadonlyArray<number> = [1, 3, 5, 8, 10, 13, 20, 25, 32, 40];
