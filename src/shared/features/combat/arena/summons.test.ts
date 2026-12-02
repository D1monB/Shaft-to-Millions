import { Assert, Test } from "@rbxts/lunit";
import { ENEMIES, SummonDef } from "shared/config/combat/enemies";
import { summonCount, summonHeal } from "./summons";

const NAN = 0 / 0;
const def = ENEMIES.brood_mother.summons as SummonDef;

class SummonTests {
	@Test
	public helpersComeOnTimeAndNeverAboveTheLimit() {
		Assert.equal(0, summonCount(def, 10, 9.9, 0));
		Assert.equal(def.count, summonCount(def, 10, 10, 0));
		Assert.equal(1, summonCount(def, 10, 11, def.maxAlive - 1));
		Assert.equal(0, summonCount(def, 10, 11, def.maxAlive));
		Assert.equal(0, summonCount(def, 10, 11, def.maxAlive + 3));
		for (const bad of [NAN, -1]) {
			Assert.equal(0, summonCount(def, 10, 11, bad));
		}
		Assert.equal(0, summonCount(def, 10, NAN, 0));
		Assert.equal(0, summonCount(def, NAN, 11, 0));
	}

	@Test
	public livingHelpersHealUpToFullHealthOnly() {
		Assert.equal(500 + 1_000 * def.healPerSecond * 2, summonHeal(def, 500, 1_000, 2, 1));
		Assert.equal(1_000, summonHeal(def, 999, 1_000, 4, 100));
		Assert.equal(500, summonHeal(def, 500, 1_000, 0, 1));
		Assert.equal(summonHeal(def, 500, 1_000, def.maxAlive, 1), summonHeal(def, 500, 1_000, 99, 1));
	}

	@Test
	public badTimeOrADefeatedBossHealNothing() {
		Assert.equal(0, summonHeal(def, 0, 1_000, 4, 1));
		Assert.equal(-5, summonHeal(def, -5, 1_000, 4, 1));
		for (const seconds of [NAN, -1, 0, math.huge]) {
			Assert.equal(500, summonHeal(def, 500, 1_000, 2, seconds), `seconds ${seconds}`);
		}
	}

	@Test
	public helpersNeverCallHelpers() {
		Assert.undefined(ENEMIES[def.enemy].summons);
		Assert.false(ENEMIES[def.enemy].boss);
	}
}

export = SummonTests;
