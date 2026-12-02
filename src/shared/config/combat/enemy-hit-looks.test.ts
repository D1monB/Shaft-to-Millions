import { Assert, Test } from "@rbxts/lunit";
import { ENEMY_HIT_LOOKS } from "../animation/combat-fx";
import { ENEMIES } from "./enemies";

class EnemyHitLookTests {
	@Test
	public everyEnemyHasASaneHitLook() {
		for (const [id] of pairs(ENEMIES)) {
			const look = ENEMY_HIT_LOOKS[id];
			Assert.true(look !== undefined, `${id}: no hit look`);
			if (look === undefined) {
				continue;
			}
			Assert.true(look.burst > 0 && look.burst <= 3, `${id}: burst out of range`);
			for (const channel of look.color) {
				Assert.true(channel >= 0 && channel <= 255, `${id}: colour channel out of range`);
			}
		}
	}

	@Test
	public unknownEnemyHasNoLook() {
		Assert.equal(undefined, ENEMY_HIT_LOOKS["not_an_enemy"]);
	}
}

export = EnemyHitLookTests;
