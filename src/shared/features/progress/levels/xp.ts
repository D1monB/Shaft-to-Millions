// The player's level (decision 088): experience from ore put in the bag and from defeated arena enemies, enemies being
// worth much more. It only grows (rebirth keeps it) and today gives nothing but the number itself.
import { ENEMIES, EnemyId, MUTATIONS, MutationId } from "shared/config/combat/enemies";
import { ORES, OreId } from "shared/config/world/ores";
import { MAX_COUNTER } from "shared/lib/repair";
import { isFiniteNumber } from "shared/lib/validate";
import { FIRST_LEVEL_XP, LEVEL_XP_STEP, MAX_PLAYER_LEVEL } from "../tuning";

export interface PlayerLevel {
	readonly level: number;
	/** Experience gathered inside this level. */
	readonly into: number;
	/** Experience this level takes; undefined at the highest level. */
	readonly need: number | undefined;
}

/** A whole amount from 0 to the counter cap; anything broken counts as 0. */
function safeAmount(amount: number): number {
	return isFiniteNumber(amount) ? math.clamp(math.floor(amount), 0, MAX_COUNTER) : 0;
}

export function levelOfXp(xp: number): PlayerLevel {
	let left = safeAmount(xp);
	for (let level = 1; level < MAX_PLAYER_LEVEL; level++) {
		const need = FIRST_LEVEL_XP + (level - 1) * LEVEL_XP_STEP;
		if (left < need) {
			return { level, into: left, need };
		}
		left -= need;
	}
	return { level: MAX_PLAYER_LEVEL, into: 0, need: undefined };
}

/** The new total after earning `amount`, and the new level when this gain reached one. */
export function addXp(xp: number, amount: number): { readonly xp: number; readonly reached: number | undefined } {
	const before = safeAmount(xp);
	const total = math.min(before + safeAmount(amount), MAX_COUNTER);
	const level = levelOfXp(total).level;
	return { xp: total, reached: level > levelOfXp(before).level ? level : undefined };
}

/** For ore that actually went into the bag. */
export function xpForOre(oreId: OreId, pieces: number): number {
	return ORES[oreId].xp * safeAmount(pieces);
}

/** For one defeated enemy, for each player who earned its reward. A mutated one is worth more, like its essence. */
export function xpForEnemy(kind: EnemyId, mutation?: MutationId): number {
	return ENEMIES[kind].xp * (mutation === undefined ? 1 : MUTATIONS[mutation].essence);
}
