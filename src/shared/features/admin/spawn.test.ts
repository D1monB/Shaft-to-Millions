import { Assert, Test } from "@rbxts/lunit";
import { ENEMIES } from "shared/config/combat/enemies";
import { MAX_ENEMIES_FOR_SPAWN, parseSpawnRequest } from "./admin";

class SpawnRequestTests {
	@Test
	public everyEnemyIdIsAccepted() {
		for (const [id] of pairs(ENEMIES)) {
			Assert.equal(id, parseSpawnRequest([id]));
		}
	}

	@Test
	public badArgumentsAreRefused() {
		Assert.equal(undefined, parseSpawnRequest([]));
		Assert.equal(undefined, parseSpawnRequest(["goblin_king", "extra"]));
		Assert.equal(undefined, parseSpawnRequest(["nope"]));
		Assert.equal(undefined, parseSpawnRequest([""]));
		Assert.equal(undefined, parseSpawnRequest([5]));
		Assert.equal(undefined, parseSpawnRequest([undefined]));
		Assert.equal(undefined, parseSpawnRequest([{}]));
		Assert.equal(undefined, parseSpawnRequest(["goblin_king ".rep(20)]));
		// Names of the table's own fields are not enemies.
		Assert.equal(undefined, parseSpawnRequest(["__index"]));
	}

	@Test
	public theCapIsSmall() {
		Assert.true(MAX_ENEMIES_FOR_SPAWN > 0 && MAX_ENEMIES_FOR_SPAWN <= 40);
	}
}

export = SpawnRequestTests;
