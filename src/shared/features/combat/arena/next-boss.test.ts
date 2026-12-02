import { Assert, Test } from "@rbxts/lunit";
import { ARENA } from "shared/config/combat/arena";
import { ARENA_BOSSES } from "shared/config/combat/enemies";
import { buildWave, nextBossAfter } from "./waves";

const EVERY = ARENA.bossEveryWaves;

class NextBossTests {
	@Test
	public aNewPlayerSeesTheFirstBoss() {
		const upcoming = nextBossAfter(0);
		Assert.equal(EVERY, upcoming.wave);
		Assert.equal(ARENA_BOSSES[0], upcoming.boss);
	}

	@Test
	public itAlwaysNamesTheBossThatReallyComes() {
		for (let best = 0; best < ARENA.maxWave; best++) {
			const upcoming = nextBossAfter(best);
			Assert.true(upcoming.wave > best && upcoming.wave % EVERY === 0, `record ${best}: wave ${upcoming.wave}`);
			Assert.true(upcoming.wave - best <= EVERY);
			Assert.equal(buildWave(upcoming.wave, 1, () => 0.99)[0].enemy, upcoming.boss, `wave ${upcoming.wave}`);
		}
	}

	@Test
	public theLastBossStaysAtTheTop() {
		Assert.equal(ARENA.maxWave, nextBossAfter(ARENA.maxWave).wave);
		Assert.equal(ARENA.maxWave, nextBossAfter(ARENA.maxWave * 3).wave);
	}

	@Test
	public brokenRecordsCountAsNone() {
		for (const bad of [0 / 0, -7, -math.huge, math.huge]) {
			Assert.equal(EVERY, nextBossAfter(bad).wave, `record ${bad}`);
		}
	}
}

export = NextBossTests;
