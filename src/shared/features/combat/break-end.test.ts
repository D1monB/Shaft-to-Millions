import { Assert, Test } from "@rbxts/lunit";
import { breakEndAfterPick } from "./break-end";

class BreakEndTests {
	@Test
	public startsSoonOnceNobodyIsChoosing() {
		Assert.equal(111, breakEndAfterPick(130, 110, false, 1));
	}

	@Test
	public waitsWhileSomeoneStillChooses() {
		Assert.equal(130, breakEndAfterPick(130, 110, true, 1));
	}

	@Test
	public neverLastsLongerThanPlanned() {
		Assert.equal(130, breakEndAfterPick(130, 129.5, false, 1));
	}

	@Test
	public brokenNumbersKeepThePlan() {
		Assert.equal(130, breakEndAfterPick(130, 0 / 0, false, 1));
		Assert.equal(130, breakEndAfterPick(130, math.huge, false, 1));
		Assert.equal(130, breakEndAfterPick(130, 110, false, 0 / 0));
		Assert.equal(130, breakEndAfterPick(130, 110, false, -5));
	}
}

export = BreakEndTests;
