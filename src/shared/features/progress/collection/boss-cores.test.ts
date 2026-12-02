import { Assert, Test } from "@rbxts/lunit";
import { ARENA } from "shared/config/combat/arena";
import { BAGS } from "shared/config/gear/bags";
import { createDefaultProfileData } from "shared/features/profile";
import { bossCores, coreBonuses, coreKind, nextCoreWave, playerBagCapacity } from "./boss-cores";
import { BOSS_CORE_BAG_BONUS, BOSS_CORE_LINE_SPEED, MAX_BOSS_CORES } from "../tuning";

const EVERY = ARENA.bossEveryWaves;

class BossCoreTests {
	@Test
	public aCoreLightsExactlyOnTheBossWave() {
		Assert.equal(0, bossCores(0));
		Assert.equal(0, bossCores(EVERY - 1));
		Assert.equal(1, bossCores(EVERY));
		Assert.equal(1, bossCores(2 * EVERY - 1));
		Assert.equal(2, bossCores(2 * EVERY));
	}

	@Test
	public coresStopAtTheLimit() {
		Assert.equal(MAX_BOSS_CORES, bossCores(MAX_BOSS_CORES * EVERY));
		Assert.equal(MAX_BOSS_CORES, bossCores(ARENA.maxWave * 10));
		Assert.undefined(nextCoreWave(MAX_BOSS_CORES * EVERY));
	}

	@Test
	public brokenRecordsLightNothing() {
		for (const bad of [0 / 0, -1, math.huge, -math.huge]) {
			Assert.equal(0, bossCores(bad), `record ${bad}`);
			Assert.equal(1, coreBonuses(bad).lineSpeed);
			Assert.equal(0, coreBonuses(bad).bagBonus);
			Assert.equal(EVERY, nextCoreWave(bad));
		}
	}

	@Test
	public coresTakeTurnsAndAddUp() {
		Assert.equal("line", coreKind(1));
		Assert.equal("bag", coreKind(2));
		const one = coreBonuses(EVERY);
		Assert.true(math.abs(one.lineSpeed - (1 + BOSS_CORE_LINE_SPEED)) < 1e-9);
		Assert.equal(0, one.bagBonus);
		const all = coreBonuses(MAX_BOSS_CORES * EVERY);
		Assert.true(math.abs(all.lineSpeed - (1 + math.ceil(MAX_BOSS_CORES / 2) * BOSS_CORE_LINE_SPEED)) < 1e-9);
		Assert.true(math.abs(all.bagBonus - math.floor(MAX_BOSS_CORES / 2) * BOSS_CORE_BAG_BONUS) < 1e-9);
	}

	@Test
	public theTotalStaysSmall() {
		// A bonus, never a must: not fighting must stay a fine way to play.
		const all = coreBonuses(ARENA.maxWave);
		Assert.true(all.lineSpeed <= 1.15);
		Assert.true(all.bagBonus <= 0.15);
	}

	@Test
	public theBagCountsTheWarehouseAndTheCoresTogether() {
		const data = createDefaultProfileData();
		Assert.equal(BAGS[0].capacity, playerBagCapacity(data));
		data.combat.bestWave = 2 * EVERY;
		Assert.equal(math.floor(BAGS[0].capacity * (1 + BOSS_CORE_BAG_BONUS) + 0.000001), playerBagCapacity(data));
		data.base.levels.warehouse = 2;
		Assert.true(playerBagCapacity(data) > math.floor(BAGS[0].capacity * (1 + BOSS_CORE_BAG_BONUS) + 0.000001));
	}
}

export = BossCoreTests;
