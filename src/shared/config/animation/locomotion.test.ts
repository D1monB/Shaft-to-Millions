import { Assert, Test } from "@rbxts/lunit";
import { ANIMATE_CONTAINER, COMBAT_LOCOMOTION, LOCOMOTION_STATES, WORLD_LOCOMOTION } from "./locomotion";
import { isValidAssetId } from "../ui/sounds";

class LocomotionConfigTests {
	@Test
	public everyStateHasAContainerAndAValidOrEmptyId() {
		for (const state of LOCOMOTION_STATES) {
			Assert.true(ANIMATE_CONTAINER[state] !== "", `${state}: no container name`);
			Assert.true(isValidAssetId(COMBAT_LOCOMOTION[state]), `${state}: bad animation id`);
			Assert.true(isValidAssetId(WORLD_LOCOMOTION[state]), `${state}: bad world animation id`);
		}
	}

	@Test
	public everyStateIsListedOnce() {
		const seen = new Set<string>();
		for (const state of LOCOMOTION_STATES) {
			Assert.false(seen.has(state), `${state}: listed twice`);
			seen.add(state);
		}
		Assert.equal(5, seen.size());
	}
}

export = LocomotionConfigTests;
