// A splitting mob breaks into smaller ones when it is defeated. Pure: the server gets the health of each piece.
import type { SplitDef } from "shared/config/combat/enemies";
import { MAX_SPLIT_PIECES } from "../tuning";

/**
 * The health of every piece a defeated mob leaves. A piece never has less than 1 health, and no mob leaves more than
 * MAX_SPLIT_PIECES. Bad numbers (NaN, infinite, zero or negative) leave nothing: no free enemies from broken data.
 */
export function splitHealths(split: SplitDef, parentMaxHealth: number): number[] {
	const finite = (value: number) => value === value && value !== math.huge && value !== -math.huge;
	if (!finite(parentMaxHealth) || !finite(split.count) || !finite(split.healthShare)) {
		return [];
	}
	if (parentMaxHealth <= 0 || split.count < 1 || split.healthShare <= 0) {
		return [];
	}
	const count = math.min(math.floor(split.count), MAX_SPLIT_PIECES);
	const health = math.max(1, math.floor(parentMaxHealth * math.min(split.healthShare, 1)));
	const pieces: number[] = [];
	for (let i = 0; i < count; i++) {
		pieces.push(health);
	}
	return pieces;
}
