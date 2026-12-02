import { Assert, Test } from "@rbxts/lunit";
import { RUN_FULL_SPEED, RUN_MIN_SPEED, RUN_OFFSETS } from "shared/config/animation/run-style";
import { POSE_SIGNS } from "shared/config/animation/combat-poses";
import { runBlend } from "./run-blend";

class RunBlendTests {
	@Test
	public offAtWalkingSpeedAndFullWhenFast() {
		Assert.equal(0, runBlend(0, 10, 22));
		Assert.equal(0, runBlend(10, 10, 22));
		Assert.equal(1, runBlend(22, 10, 22));
		Assert.equal(1, runBlend(100, 10, 22));
		Assert.equal(0.5, runBlend(16, 10, 22));
	}

	@Test
	public badInputGivesNoRunLook() {
		Assert.equal(0, runBlend(0 / 0, 10, 22));
		Assert.equal(0, runBlend(15, 22, 10));
		Assert.equal(0, runBlend(15, 10, 10));
		Assert.equal(0, runBlend(math.huge * -1, 10, 22));
		Assert.equal(1, runBlend(math.huge, 10, 22));
	}

	@Test
	public configIsSane() {
		Assert.true(RUN_MIN_SPEED < RUN_FULL_SPEED);
		for (const [name, rotation] of pairs(RUN_OFFSETS)) {
			Assert.true(POSE_SIGNS[name] !== undefined, `${name}: unknown joint`);
			for (const angle of rotation) {
				Assert.true(angle === angle && math.abs(angle) <= 60, `${name}: angle too big for a run look`);
			}
		}
	}
}

export = RunBlendTests;
