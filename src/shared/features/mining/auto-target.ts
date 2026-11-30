// Which block auto mining swings at (decision 073). Pure: the client collects the candidates, the server still
// checks every swing exactly like a manual one.

export interface AutoCandidate {
	/** Distance from the player to the block. */
	readonly distance: number;
	/** The player's pickaxe tier can mine it. */
	readonly mineable: boolean;
	/** Mined out for this player and not back yet. */
	readonly depleted: boolean;
}

/**
 * Index of the block to swing at, or undefined. The current block is kept while it is still good, so the swing
 * does not jump between two blocks at almost the same distance.
 */
export function pickAutoTarget(
	candidates: ReadonlyArray<AutoCandidate>,
	maxDistance: number,
	current?: number,
): number | undefined {
	const usable = (entry: AutoCandidate | undefined) =>
		entry !== undefined && entry.mineable && !entry.depleted && entry.distance <= maxDistance;
	if (current !== undefined && usable(candidates[current])) {
		return current;
	}
	let best: number | undefined;
	let bestDistance = math.huge;
	candidates.forEach((entry, index) => {
		// NaN never compares as smaller, so a broken distance is never chosen.
		if (usable(entry) && entry.distance < bestDistance) {
			best = index;
			bestDistance = entry.distance;
		}
	});
	return best;
}
