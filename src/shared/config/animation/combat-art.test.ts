import { Assert, Test } from "@rbxts/lunit";
import { COMBAT_ART, COMBAT_ART_NAMES } from "./combat-art";
import { isValidAssetId } from "../ui/sounds";

class CombatArtTests {
	@Test
	public everyNameHasAnEntryThatIsEmptyOrAnAssetId() {
		for (const name of COMBAT_ART_NAMES) {
			Assert.true(isValidAssetId(COMBAT_ART[name]), `${name}: bad asset id`);
		}
	}
}

export = CombatArtTests;
