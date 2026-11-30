// The first-session funnel (decision 073): where new players stop. Pure: read from the profile, no personal data.
import type { TutorialStats } from "shared/features/progress";

export interface FunnelStats extends TutorialStats {
	readonly deepestLayer: number;
}

/** Order matters: the number of a step is its position here, starting at 1. Only ever append. */
export const FUNNEL_STEPS: ReadonlyArray<{ readonly name: string; readonly reached: (stats: FunnelStats) => boolean }> =
	[
		{ name: "Joined", reached: () => true },
		{ name: "FirstOre", reached: (stats) => stats.oresMined > 0 },
		{ name: "FirstSale", reached: (stats) => stats.totalEarned > 0 },
		{ name: "FirstGear", reached: (stats) => stats.boughtGear },
		{ name: "ClaimedPlot", reached: (stats) => stats.hasPlot },
		{ name: "FirstMachine", reached: (stats) => stats.machines > 0 },
		{ name: "SecondLayer", reached: (stats) => stats.deepestLayer >= 2 },
	];

/** Marks every step reached now in `seen` and returns the numbers that were not there before. */
export function takeNewSteps(stats: FunnelStats, seen: Set<number>): number[] {
	const fresh: number[] = [];
	FUNNEL_STEPS.forEach((step, index) => {
		const stepNumber = index + 1;
		if (!seen.has(stepNumber) && step.reached(stats)) {
			seen.add(stepNumber);
			fresh.push(stepNumber);
		}
	});
	return fresh;
}

/** A player who has not mined anything yet: only for them is "Joined" worth reporting. */
export function isBrandNew(stats: FunnelStats): boolean {
	return stats.oresMined <= 0 && stats.totalEarned <= 0;
}
