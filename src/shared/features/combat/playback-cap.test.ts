import { Assert, Test } from "@rbxts/lunit";
import { capPlaybackSpeed } from "./run-blend";

class PlaybackCapTests {
	@Test
	public fastClipsAreCappedAndSlowOnesKept() {
		Assert.equal(1.15, capPlaybackSpeed(2.4, 1.15));
		Assert.equal(0.8, capPlaybackSpeed(0.8, 1.15));
		Assert.equal(1.15, capPlaybackSpeed(math.huge, 1.15));
	}

	@Test
	public badInputNeverGivesNaN() {
		Assert.equal(1.15, capPlaybackSpeed(0 / 0, 1.15));
		Assert.equal(1, capPlaybackSpeed(0 / 0, 0 / 0));
	}
}

export = PlaybackCapTests;
