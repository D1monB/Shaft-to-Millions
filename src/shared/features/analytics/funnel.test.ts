import { Assert, Test } from "@rbxts/lunit";
import { FUNNEL_STEPS, FunnelStats, isBrandNew, takeNewSteps } from "./funnel";

const NEWBIE: FunnelStats = {
	oresMined: 0,
	totalEarned: 0,
	boughtGear: false,
	hasPlot: false,
	machines: 0,
	deepestLayer: 1,
};

class FunnelTests {
	@Test
	public eachStepIsReportedOnce() {
		const seen = new Set<number>();
		Assert.deepEqual([1], takeNewSteps(NEWBIE, seen));
		Assert.deepEqual([2, 3], takeNewSteps({ ...NEWBIE, oresMined: 3, totalEarned: 5 }, seen));
		Assert.equal(0, takeNewSteps({ ...NEWBIE, oresMined: 9, totalEarned: 9 }, seen).size());
	}

	@Test
	public everythingCanBeReached() {
		const done: FunnelStats = {
			oresMined: 1,
			totalEarned: 1,
			boughtGear: true,
			hasPlot: true,
			machines: 1,
			deepestLayer: 2,
		};
		Assert.equal(FUNNEL_STEPS.size(), takeNewSteps(done, new Set<number>()).size());
		Assert.false(isBrandNew(done));
		Assert.true(isBrandNew(NEWBIE));
	}

	@Test
	public brokenNumbersReachNothingExtra() {
		const broken: FunnelStats = { ...NEWBIE, oresMined: 0 / 0, totalEarned: -1, deepestLayer: 0 / 0 };
		Assert.deepEqual([1], takeNewSteps(broken, new Set<number>()));
	}
}

export = FunnelTests;
