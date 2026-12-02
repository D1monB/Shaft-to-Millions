// Boss cores (decision 102): the first time a player clears a boss wave, a core lights up for good and strengthens the
// plot. This is what fighting gives back to the mine and the factory. Nothing is saved: cores are read from the best
// cleared wave, which only the server writes. Pure.
import { ARENA } from "shared/config/combat/arena";
import { baseEffects } from "shared/features/base";
import { bagCapacity } from "shared/features/bag";
import type { ProfileData } from "shared/features/profile";
import { BOSS_CORE_BAG_BONUS, BOSS_CORE_LINE_SPEED, MAX_BOSS_CORES } from "../tuning";

export type CoreKind = "line" | "bag";

/** Cores take turns, starting with the factory. `core` counts from 1. */
export function coreKind(core: number): CoreKind {
	return core % 2 === 1 ? "line" : "bag";
}

/** How many cores this arena record has lit. Broken numbers light none. */
export function bossCores(bestWave: number): number {
	if (!(bestWave === bestWave) || bestWave === math.huge || bestWave < 0) {
		return 0;
	}
	return math.min(math.floor(bestWave / ARENA.bossEveryWaves), MAX_BOSS_CORES);
}

export interface CoreBonuses {
	readonly cores: number;
	/** Multiplies the line's speed: 1 = no cores. */
	readonly lineSpeed: number;
	/** Added to the bag's bonus: 0.04 = +4%. */
	readonly bagBonus: number;
}

export function coreBonuses(bestWave: number): CoreBonuses {
	const cores = bossCores(bestWave);
	let line = 0;
	let bag = 0;
	for (let core = 1; core <= cores; core++) {
		if (coreKind(core) === "line") {
			line += BOSS_CORE_LINE_SPEED;
		} else {
			bag += BOSS_CORE_BAG_BONUS;
		}
	}
	return { cores, lineSpeed: 1 + line, bagBonus: bag };
}

/** The boss wave that lights the next core, or undefined when every core is lit. */
export function nextCoreWave(bestWave: number): number | undefined {
	const cores = bossCores(bestWave);
	return cores >= MAX_BOSS_CORES ? undefined : (cores + 1) * ARENA.bossEveryWaves;
}

/** The one rule for how much ore a player can carry: the bag, the base's warehouse and the boss cores. */
export function playerBagCapacity(data: Pick<ProfileData, "gear" | "base" | "combat">): number {
	return bagCapacity(
		data.gear.equipped.bag,
		baseEffects(data.base).bagBonus + coreBonuses(data.combat.bestWave).bagBonus,
	);
}
