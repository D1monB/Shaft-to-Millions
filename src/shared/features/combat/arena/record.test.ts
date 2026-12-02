import { Assert, Test } from "@rbxts/lunit";
import { ARENA } from "shared/config/combat/arena";
import { checkpointWave, recordAfter } from "./waves";

class ArenaRecordTests {
	@Test
	public theNextWaveRaisesTheRecord() {
		Assert.equal(1, recordAfter(1, 0));
		Assert.equal(8, recordAfter(8, 7));
	}

	@Test
	public aCarriedBossWaveRaisesNothing() {
		Assert.equal(0, recordAfter(ARENA.bossEveryWaves, 0));
		Assert.equal(4, recordAfter(6, 4));
		Assert.equal(0, recordAfter(ARENA.maxWave, 0));
	}

	@Test
	public oldWavesNeverLowerIt() {
		Assert.equal(12, recordAfter(3, 12));
	}

	@Test
	public brokenWavesChangeNothing() {
		for (const bad of [0 / 0, math.huge]) {
			Assert.equal(7, recordAfter(bad, 7), `wave ${bad}`);
		}
	}

	@Test
	public aRunFromTheCheckpointCanAlwaysGrowTheRecord() {
		for (let best = 0; best < ARENA.maxWave; best++) {
			let record = best;
			for (let wave = checkpointWave(best); wave <= best + 1; wave++) {
				record = recordAfter(wave, record);
			}
			Assert.equal(best + 1, record, `from record ${best}`);
		}
	}
}

export = ArenaRecordTests;
