// Set bonuses (docs/briefs/armor-catalog.md): two worn pieces of one set give a small bonus, three give the full one
// (the full bonus replaces the small one, it does not stack on it). Pure: it only reads what is worn. Applying the
// numbers to health, damage, speed and mining is the server's job and comes in a later step.
import { ARMOR_SETS, ArmorSetId, BonusStat, SetBonus } from "shared/config/gear/armor";
import { ArmorState, findArmorItem, findArmorPiece } from "./armor";

/** What all worn sets add up to (units as in BonusStat). */
export type BonusTotals = { [K in BonusStat]: number };

export function emptyBonus(): BonusTotals {
	return {
		ore: 0,
		health: 0,
		crit: 0,
		dashCooldown: 0,
		regenIdle: 0,
		regenAlways: 0,
		skillDamage: 0,
		damage: 0,
		speed: 0,
	};
}

/** How many worn pieces each set has. Unknown or sold uids count for nothing. */
export function wornPerSet(state: ArmorState): Map<ArmorSetId, number> {
	const counts = new Map<ArmorSetId, number>();
	for (const [, uid] of pairs(state.equipped)) {
		const piece = findArmorPiece(findArmorItem(state, typeIs(uid, "string") ? uid : undefined)?.id);
		if (piece !== undefined) {
			counts.set(piece.set.id, (counts.get(piece.set.id) ?? 0) + 1);
		}
	}
	return counts;
}

/** The bonus a set gives for this many worn pieces: nothing below 2, the small one at 2, the full one at 3 or more. */
export function bonusFor(setId: ArmorSetId, worn: number): SetBonus | undefined {
	const set = ARMOR_SETS.find((candidate) => candidate.id === setId);
	if (set === undefined || !(worn >= 2)) {
		return undefined;
	}
	return worn >= 3 ? set.bonus.full : set.bonus.partial;
}

/** Everything the worn armor gives on top of health and defense. */
export function armorBonuses(state: ArmorState): BonusTotals {
	const total = emptyBonus();
	for (const [setId, worn] of wornPerSet(state)) {
		const bonus = bonusFor(setId, worn);
		if (bonus === undefined) {
			continue;
		}
		for (const [stat, amount] of pairs(bonus)) {
			if (typeIs(amount, "number") && amount === amount) {
				total[stat as BonusStat] += amount;
			}
		}
	}
	return total;
}
