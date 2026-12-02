// What a defeated monster drops. The server rolls this for each player who earned it. Drops are free (the arena
// costs nothing), so this is not a paid random item.
import { ARMOR_RARITIES, ARMOR_SETS, ARMOR_SLOTS, ArmorId } from "shared/config/gear/armor";
import { ENEMIES, EnemyId } from "shared/config/combat/enemies";
import type { ArmorDrop } from "./armor";
import { BOSS_RARITY_WEIGHTS, DROP_CHANCE, DROP_RARITY_WEIGHTS, DROP_SETS, MUTATED_DROP_FACTOR } from "./tuning";

/** An index picked by weight. `value` is 0..1; anything broken picks the first index with weight. */
export function pickWeighted(weights: ReadonlyArray<number>, value: number): number {
	let total = 0;
	for (const weight of weights) {
		total += weight;
	}
	const safe = value === value ? math.clamp(value, 0, 0.999999) : 0;
	let left = safe * total;
	for (let index = 0; index < weights.size(); index++) {
		left -= weights[index];
		if (left < 0) {
			return index;
		}
	}
	return 0;
}

export function setWeightsFor(wave: number): ReadonlyArray<number> {
	let weights = DROP_SETS[0].weights;
	for (const row of DROP_SETS) {
		if (wave >= row.fromWave) {
			weights = row.weights;
		}
	}
	return weights;
}

export function dropChance(enemy: EnemyId, mutated: boolean): number {
	return math.min(DROP_CHANCE[enemy] * (mutated ? MUTATED_DROP_FACTOR : 1), 1);
}

/** The piece this kill gives one player, or undefined. `roll` returns 0..1. */
export function rollArmorDrop(
	enemy: EnemyId,
	mutated: boolean,
	wave: number,
	roll: () => number,
): ArmorDrop | undefined {
	if (!(roll() < dropChance(enemy, mutated))) {
		return undefined;
	}
	const set = ARMOR_SETS[pickWeighted(setWeightsFor(wave), roll())];
	const slot =
		ARMOR_SLOTS[
			pickWeighted(
				ARMOR_SLOTS.map(() => 1),
				roll(),
			)
		];
	const rarities = ENEMIES[enemy].boss ? BOSS_RARITY_WEIGHTS : DROP_RARITY_WEIGHTS;
	const rarity = ARMOR_RARITIES[pickWeighted(rarities, roll())];
	return { id: `${set.id}_${slot}` as ArmorId, rarity };
}
