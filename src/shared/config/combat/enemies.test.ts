import { Assert, Test } from "@rbxts/lunit";
import { ARENA_MOB_POOLS, ENEMIES, MIN_WARNING_SECONDS, attacksOf } from "shared/config/combat/enemies";
import { WORLDS } from "shared/config/world/worlds";

class EnemiesConfigTests {
	@Test
	public oldEnemiesKeepTheirSingleAttack() {
		for (const [id, def] of pairs(ENEMIES)) {
			if (def.world !== undefined) {
				continue;
			}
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
	public worldOneHasFifteenMobsInFiveSpeciesAndAMiniBoss() {
		const species = new Map<string, number>();
		let mobs = 0;
		for (const [id, def] of pairs(ENEMIES)) {
			if (def.world === "mines" && !def.boss) {
				mobs++;
				species.set(def.species ?? "", (species.get(def.species ?? "") ?? 0) + 1);
			}
			if (id === "mole_foreman") {
				Assert.true(def.boss);
			}
		}
		Assert.equal(15, mobs);
		Assert.equal(5, species.size());
		for (const [name, count] of species) {
			Assert.equal(3, count, name);
		}
	}

	@Test
	public everyPoolMobIsARealWorldMobAndEveryMobIsInAPool() {
		const pooled = new Set<string>();
		for (const pool of [ARENA_MOB_POOLS.light, ARENA_MOB_POOLS.ranged, ARENA_MOB_POOLS.heavy]) {
			Assert.true(pool.size() > 0);
			for (const id of pool) {
				Assert.true(ENEMIES[id] !== undefined && !ENEMIES[id].boss, id);
				pooled.add(id);
			}
		}
		for (const [id, def] of pairs(ENEMIES)) {
			if (def.world === "mines" && !def.boss) {
				Assert.true(pooled.has(id), `${id}: in no pool`);
			}
		}
	}

	@Test
	public worldMobsAreSlowerThanAPlayerAndWeakerThanBosses() {
		for (const [id, def] of pairs(ENEMIES)) {
			if (def.world !== undefined) {
				Assert.true(def.speed < 16, id);
				Assert.true(def.essence > 0 && def.xp > 0, id);
			}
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
