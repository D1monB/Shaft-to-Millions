// The numbers of a weapon from its tier and class (decision 127). Pure maths, tested without Studio.
// Lives in config (not in the combat feature) because config/weapons.ts builds its records from it.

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
/** The world each tier belongs to (index 0 is tier 1): the weapon shop can group weapons by it. */
export const TIER_WORLD: ReadonlyArray<string> = [
	"mines",
	"mines",
	"caverns",
	"caverns",
	"depths",
	"civilization",
	"magma",
	"frozen",
	"core",
	"core",
];
/** Best cleared arena wave needed to forge each tier (index 0 is tier 1). */
export const TIER_WAVE_GATE: ReadonlyArray<number> = [1, 3, 5, 8, 10, 13, 20, 25, 32, 40];

export interface WeaponTierStats {
	/** Damage of a normal hit before the class combo. */
	readonly damage: number;
	readonly money: number;
	/** How many ore pieces the recipe takes. Which ore is a world decision, not a formula. */
	readonly oreAmount: number;
	readonly essence: number;
	/** Best cleared arena wave needed. */
	readonly wave: number;
}

/** A whole number from 1 to MAX_WEAPON_TIER. NaN, infinity, fractions and other types are not tiers. */
export function isWeaponTier(value: unknown): value is number {
	return typeIs(value, "number") && value === math.floor(value) && value >= 1 && value <= MAX_WEAPON_TIER;
}

/** Keeps 3 significant digits, so prices read as 1 350 and not 1 349.99. */
function roundNice(value: number): number {
	if (value < 1000) {
		return math.round(value);
	}
	const step = 10 ** (math.floor(math.log10(value)) - 2);
	return math.round(value / step) * step;
}

/** The stats of a weapon, or undefined for a bad tier or an unknown class (the caller drops the record). */
export function weaponTierStats(tier: unknown, classId: unknown): WeaponTierStats | undefined {
	if (!isWeaponTier(tier) || !typeIs(classId, "string")) {
		return undefined;
	}
	const factor = CLASS_DAMAGE_FACTOR[classId];
	if (factor === undefined) {
		return undefined;
	}
	const steps = tier - 1;
	return {
		damage: math.max(1, math.round(TIER_DAMAGE_BASE * TIER_DAMAGE_GROWTH ** steps * factor)),
		money: roundNice(TIER_MONEY_BASE * TIER_MONEY_GROWTH ** steps),
		oreAmount: math.round(TIER_ORE_BASE + TIER_ORE_PER_TIER * steps),
		essence: math.round(TIER_ESSENCE_BASE * TIER_ESSENCE_GROWTH ** steps),
		wave: TIER_WAVE_GATE[steps],
	};
}
