import { Assert, Test } from "@rbxts/lunit";
import { auraDetail } from "./aura-detail";

class AuraDetailTests {
	@Test
	public fallsOffWithDistance() {
		Assert.equal("full", auraDetail(0, false, false));
		Assert.equal("full", auraDetail(60, false, false));
		Assert.equal("simple", auraDetail(61, false, false));
		Assert.equal("simple", auraDetail(120, false, false));
		Assert.equal("off", auraDetail(121, false, false));
	}

	@Test
	public lessEffectsKeepsOnlyTheOwnAuraAndSimplifiesIt() {
		Assert.equal("simple", auraDetail(5, true, true));
		Assert.equal("off", auraDetail(5, false, true));
	}

	@Test
	public brokenDistanceDrawsNothing() {
		Assert.equal("off", auraDetail(0 / 0, false, false));
		Assert.equal("off", auraDetail(math.huge, false, false));
	}
}

export = AuraDetailTests;
