// Ranks and the titles over players' heads (decision 083). One ladder for everybody: each rank asks for mined ore AND
// a cleared arena wave, because every player both digs and fights. Ranks are read from the profile, never stored, so old
// progress counts and a rank cannot be forged. The player only chooses whether to show it over the head.
import { isFiniteNumber } from "shared/lib/validate";

export interface AchievementDef {
	readonly id: string;
	/** Ore mined in total. */
	readonly ore: number;
	/** The highest arena wave the player has helped to clear. */
	readonly wave: number;
	/** RGB of the title over the head. */
	readonly color: readonly [number, number, number];
}

/** Lowest first; each rank asks at least as much as the one before. Thresholds await combat play-testing. */
export const ACHIEVEMENTS: ReadonlyArray<AchievementDef> = [
	{ id: "novice", ore: 100, wave: 1, color: [200, 160, 120] },
	{ id: "seeker", ore: 1_000, wave: 3, color: [120, 200, 120] },
	{ id: "tunneller", ore: 5_000, wave: 5, color: [100, 180, 255] },
	{ id: "veteran", ore: 25_000, wave: 15, color: [180, 110, 255] },
	{ id: "great_tunneller", ore: 100_000, wave: 25, color: [255, 190, 60] },
	{ id: "deep_lord", ore: 300_000, wave: 40, color: [255, 80, 200] },
];

export interface AchievementStats {
	readonly ore: number;
	readonly wave: number;
}

/** Saved in the profile's `title` when the player hides the title over the head. Anything else means "show it". */
export const TITLE_HIDDEN = "hidden";

export function findAchievement(id: unknown): AchievementDef | undefined {
	return typeIs(id, "string") ? ACHIEVEMENTS.find((def) => def.id === id) : undefined;
}

function reaches(value: number, target: number): boolean {
	return isFiniteNumber(value) && value >= target;
}

export function isUnlocked(def: AchievementDef, stats: AchievementStats): boolean {
	return reaches(stats.ore, def.ore) && reaches(stats.wave, def.wave);
}

/** The highest rank reached, or undefined before the first one. */
export function rankOf(stats: AchievementStats): AchievementDef | undefined {
	let best: AchievementDef | undefined;
	for (const def of ACHIEVEMENTS) {
		if (isUnlocked(def, stats)) {
			best = def;
		}
	}
	return best;
}

/** What other players see over the head. `choice` is the saved `title`; old title ids count as "show". */
export function shownTitle(choice: string, stats: AchievementStats): AchievementDef | undefined {
	return choice === TITLE_HIDDEN ? undefined : rankOf(stats);
}
