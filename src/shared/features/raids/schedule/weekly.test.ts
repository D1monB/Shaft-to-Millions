import { Assert, Test } from "@rbxts/lunit";
import { RAID_RULES } from "shared/config/goals/raids";
import { newRaidSave } from "../save";
import { countWin, weeklyWins } from "./weekly";

class WeeklyGoalTests {
	@Test
	public theBonusComesOnceWhenTheGoalIsReached() {
		const save = newRaidSave();
		let total = 0;
		for (let win = 1; win <= RAID_RULES.weeklyWins + 5; win++) {
			const bonus = countWin(save, 100);
			Assert.equal(win === RAID_RULES.weeklyWins ? RAID_RULES.weeklyBonus : 0, bonus, `win ${win}`);
			total += bonus;
		}
		Assert.equal(RAID_RULES.weeklyBonus, total);
		Assert.equal(RAID_RULES.weeklyWins, weeklyWins(save, 100));
	}

	@Test
	public aNewWeekStartsFromZero() {
		const save = newRaidSave();
		countWin(save, 100);
		Assert.equal(0, weeklyWins(save, 101));
		countWin(save, 101);
		Assert.equal(1, weeklyWins(save, 101));
	}

	@Test
	public aBrokenClockCannotReplayTheGoal() {
		const save = newRaidSave();
		for (let i = 0; i < RAID_RULES.weeklyWins; i++) {
			countWin(save, 100);
		}
		for (const week of [99, 0, -1, 0 / 0, math.huge]) {
			Assert.equal(0, countWin(save, week), `week ${week}`);
		}
		Assert.equal(100, save.week);
		Assert.equal(0, countWin(save, 100));
	}
}

export = WeeklyGoalTests;
