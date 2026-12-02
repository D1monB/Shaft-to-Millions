// The weekly guardian goal: a fixed bonus for a few paid wins in one week. Pure; the server passes its own week.
import { RAID_RULES } from "shared/config/goals/raids";
import type { RaidSave } from "../save";

/** Paid wins that count in this week. */
export function weeklyWins(save: RaidSave, week: number): number {
	return save.week === week ? save.weekWins : 0;
}

/**
 * Counts a paid win. Returns the bonus tokens this win earns: the goal's bonus when it completes the goal, else 0.
 * An earlier week than the saved one (a broken clock) counts nothing, so it cannot reset a finished goal.
 */
export function countWin(save: RaidSave, week: number): number {
	// Written so that NaN counts nothing.
	if (!(week >= save.week) || week === math.huge) {
		return 0;
	}
	if (week !== save.week) {
		save.week = week;
		save.weekWins = 0;
	}
	if (save.weekWins >= RAID_RULES.weeklyWins) {
		return 0;
	}
	save.weekWins += 1;
	return save.weekWins === RAID_RULES.weeklyWins ? RAID_RULES.weeklyBonus : 0;
}
