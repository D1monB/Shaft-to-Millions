import { Assert, Test } from "@rbxts/lunit";
import { KNOCKBACK_SPEED, MAX_KNOCKBACK_STUDS, knockbackGoal, knockbackSeconds } from "./knockback";

const CENTER = { x: 0, z: 0 };
const RADIUS = 50;

class KnockbackTests {
	@Test
	public pushesAwayFromTheBlow() {
		const goal = knockbackGoal({ x: 0, z: 0 }, { x: 10, z: 0 }, 6, CENTER, RADIUS);
		Assert.true(math.abs(goal.x - 16) < 1e-9 && math.abs(goal.z) < 1e-9);
	}

	@Test
	public neverLeavesTheArena() {
		const goal = knockbackGoal({ x: 0, z: 0 }, { x: 48, z: 0 }, 10, CENTER, RADIUS);
		Assert.equal(RADIUS, goal.x);
		const corner = knockbackGoal({ x: -40, z: -40 }, { x: 45, z: 45 }, 14, CENTER, RADIUS);
		Assert.true(corner.x <= RADIUS && corner.z <= RADIUS);
	}

	@Test
	public isCappedWhateverTheDataSays() {
		const goal = knockbackGoal({ x: 0, z: 0 }, { x: 1, z: 0 }, 9999, CENTER, 1000);
		Assert.true(math.abs(goal.x - (1 + MAX_KNOCKBACK_STUDS)) < 1e-9);
		Assert.equal(MAX_KNOCKBACK_STUDS / KNOCKBACK_SPEED, knockbackSeconds(9999));
	}

	@Test
	public badInputStaysPut() {
		const enemy = { x: 5, z: 5 };
		for (const studs of [0, -3, 0 / 0, math.huge, -math.huge]) {
			const goal = knockbackGoal({ x: 0, z: 0 }, enemy, studs, CENTER, RADIUS);
			Assert.true(goal.x === enemy.x && goal.z === enemy.z, `studs ${studs}`);
			Assert.equal(0, knockbackSeconds(studs));
		}
		// from exactly on top of the enemy: no direction, no push
		const same = knockbackGoal({ x: 5, z: 5 }, enemy, 6, CENTER, RADIUS);
		Assert.true(same.x === 5 && same.z === 5);
	}

	@Test
	public theGoalIsNeverNaN() {
		const goal = knockbackGoal({ x: 0 / 0, z: 0 }, { x: 5, z: 5 }, 6, CENTER, RADIUS);
		Assert.true(goal.x === goal.x && goal.z === goal.z);
	}
}

export = KnockbackTests;
