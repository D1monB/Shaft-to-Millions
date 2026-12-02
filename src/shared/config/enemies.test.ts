import { Assert, Test } from "@rbxts/lunit";
import { ENEMIES, MIN_WARNING_SECONDS, attacksOf } from "shared/config/enemies";
import { WORLDS } from "shared/config/worlds";

class EnemiesConfigTests {
	@Test
	public oldEnemiesKeepTheirSingleAttack() {
		for (const [id, def] of pairs(ENEMIES)) {
			Assert.equal(undefined, def.attacks, id);
			const attacks = attacksOf(def);
			Assert.equal(1, attacks.size(), id);
			Assert.equal("circle", attacks[0].shape);
			Assert.equal(def.attackRadius, attacks[0].reach);
			Assert.equal(def.windupSeconds, attacks[0].windupSeconds);
			Assert.equal(1, attacks[0].damageShare);
		}
	}

	@Test
	public everyAttackWarnsLongEnoughAndHasSaneNumbers() {
		for (const [id, def] of pairs(ENEMIES)) {
			for (const attack of attacksOf(def)) {
				Assert.true(attack.windupSeconds >= MIN_WARNING_SECONDS, `${id}: warning too short`);
				Assert.true(attack.reach > 0 && attack.reach < 100, `${id}: reach`);
				Assert.true(attack.damageShare > 0 && attack.damageShare <= 5, `${id}: damage share`);
				Assert.true(attack.shape === "circle" || attack.width > 0, `${id}: width`);
			}
		}
	}

	@Test
	public anAttackListIsNeverEmpty() {
		for (const [id, def] of pairs(ENEMIES)) {
			Assert.true(def.attacks === undefined || def.attacks.size() > 0, id);
		}
	}

	@Test
	public worldMobsPointToRealWorlds() {
		const worlds = new Set<string>(WORLDS.map((world) => world.id));
		for (const [id, def] of pairs(ENEMIES)) {
			if (def.world !== undefined) {
				Assert.true(worlds.has(def.world), `${id}: unknown world`);
				Assert.true(def.species !== undefined, `${id}: species`);
			}
		}
	}
}

export = EnemiesConfigTests;
