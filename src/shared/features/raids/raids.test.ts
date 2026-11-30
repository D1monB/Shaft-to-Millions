import { Assert, Test } from "@rbxts/lunit";
import { RAIDS, RAID_RULES } from "shared/config/raids";
import { RaidPlayerRecord, findRaid, newRaidRun, payRaid, pickRaidRooms, raidBossHealth, stepRaid } from "./raids";

const NAN = 0 / 0;
const DAY = 86_400;

function wonRun(id: string) {
	const run = newRaidRun(id, 0, () => 0);
	stepRaid(run, 100, {});
	stepRaid(run, 101, { roomCleared: true });
	stepRaid(run, 102, { roomCleared: true });
	stepRaid(run, 103, { bossDefeated: true });
	return run;
}

/** The value a test knows is there; fails the test loudly if it is not. */
function must<T>(value: T | undefined): T {
	Assert.true(value !== undefined);
	return value as T;
}

class RaidTests {
	@Test
	public oneRaidPerWorldAndBossHealthFollowsTheGroup() {
		Assert.equal(7, RAIDS.size());
		const raid = must(findRaid("mines_guardian"));
		Assert.equal(4_000, raidBossHealth(raid, 1));
		Assert.equal(raidBossHealth(raid, 1), raidBossHealth(raid, 0));
		Assert.equal(raidBossHealth(raid, 4), raidBossHealth(raid, 50));
		Assert.equal(4_000, raidBossHealth(raid, NAN));
	}

	@Test
	public roomsAreDifferentEvenWithABrokenRoll() {
		const rooms = pickRaidRooms(() => NAN);
		Assert.equal(RAID_RULES.rooms, rooms.size());
		Assert.false(rooms[0].kind === rooms[1].kind);
	}

	@Test
	public phasesGoLobbyRoomsBossAndEndOnce() {
		const run = newRaidRun("a", 0, () => 0.5);
		Assert.equal("lobby", stepRaid(run, 1, { failed: true, bossDefeated: true }));
		Assert.equal("room", stepRaid(run, 20, {}));
		Assert.equal("room", stepRaid(run, 21, { roomCleared: true }));
		Assert.equal(1, run.room);
		Assert.equal("boss", stepRaid(run, 500, {}));
		Assert.equal("lost", stepRaid(run, 5_000, {}));
		Assert.equal("lost", stepRaid(run, 5_001, { bossDefeated: true }));
		Assert.equal("won", wonRun("b").phase);
	}

	@Test
	public aRunPaysOnceAndTheDailyBonusOncePerDay() {
		const raid = must(findRaid("mines_guardian"));
		const record: RaidPlayerRecord = { paidRuns: [], bonusDay: 0 };
		Assert.equal(
			undefined,
			payRaid(
				raid,
				newRaidRun("x", 0, () => 0),
				record,
				DAY * 10,
			),
		);
		Assert.equal(40, payRaid(raid, wonRun("a"), record, DAY * 10));
		Assert.equal(undefined, payRaid(raid, wonRun("a"), record, DAY * 10));
		Assert.equal(20, payRaid(raid, wonRun("b"), record, DAY * 10 + 5));
		Assert.equal(20, payRaid(raid, wonRun("c"), record, DAY * 9));
		Assert.equal(40, payRaid(raid, wonRun("d"), record, DAY * 11));
		const lost = newRaidRun("e", 0, () => 0);
		stepRaid(lost, 100, {});
		stepRaid(lost, 101, { failed: true });
		Assert.equal(7, payRaid(raid, lost, record, DAY * 11));
		for (let i = 0; i < 100; i++) {
			payRaid(raid, wonRun(`many_${i}`), record, DAY * 11);
		}
		Assert.true(record.paidRuns.size() <= 30);
	}
}

export = RaidTests;
