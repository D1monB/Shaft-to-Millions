import { Assert, Test } from "@rbxts/lunit";
import { AutoCandidate, pickAutoTarget } from "./auto-target";

const block = (distance: number, mineable = true, depleted = false): AutoCandidate => ({
	distance,
	mineable,
	depleted,
});

class AutoTargetTests {
	@Test
	public picksTheNearestUsableBlock() {
		const list = [block(9), block(2, false), block(3, true, true), block(5)];
		Assert.equal(3, pickAutoTarget(list, 10));
	}

	@Test
	public staysOnTheCurrentBlockWhileItIsGood() {
		const list = [block(5), block(4)];
		Assert.equal(0, pickAutoTarget(list, 10, 0));
		Assert.equal(1, pickAutoTarget([block(5, true, true), block(4)], 10, 0));
		Assert.equal(1, pickAutoTarget(list, 10, 99));
	}

	@Test
	public nothingInReachOrBrokenDistancesGiveNoTarget() {
		Assert.undefined(pickAutoTarget([], 10));
		Assert.undefined(pickAutoTarget([block(11), block(0 / 0), block(math.huge)], 10));
	}
}

export = AutoTargetTests;
