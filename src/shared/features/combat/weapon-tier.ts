// The numbers of a weapon from its tier and class (decision 127). Pure maths, tested without Studio.
import {
	CLASS_DAMAGE_FACTOR,
	MAX_WEAPON_TIER,
	TIER_DAMAGE_BASE,
	TIER_DAMAGE_GROWTH,
	TIER_ESSENCE_BASE,
	TIER_ESSENCE_GROWTH,
	TIER_MONEY_BASE,
	TIER_MONEY_GROWTH,
	TIER_ORE_BASE,
	TIER_ORE_PER_TIER,
	TIER_WAVE_GATE,
} from "./tuning";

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
