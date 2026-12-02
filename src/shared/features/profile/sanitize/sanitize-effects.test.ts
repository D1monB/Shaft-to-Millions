import { Assert, Test } from "@rbxts/lunit";
import { PlainTable } from "shared/lib/tables";
import { loadProfileData } from "../saves/load-profile-data";
import { createDefaultProfileData } from "../schema";

function loadWith(mutate: (raw: PlainTable) => void) {
	const raw = createDefaultProfileData() as unknown as PlainTable;
	mutate(raw);
	const result = loadProfileData(raw);
	if (!result.ok) {
		Assert.fail(`load failed: ${result.reason}`);
		throw "unreachable";
	}
	return result;
}

// "Fewer effects": off for new and old saves and for every broken value.
class SanitizeEffectsTests {
	@Test
	public newAndOldSavesHaveAllEffects() {
		Assert.false(createDefaultProfileData().lessEffects);
		const old = loadWith((raw) => (raw.lessEffects = undefined));
		Assert.false(old.data.lessEffects);
		Assert.false(old.repairs.includes("lessEffects"));
	}

	@Test
	public keepsTheChoice() {
		Assert.true(loadWith((raw) => (raw.lessEffects = true)).data.lessEffects);
	}

	@Test
	public junkMeansAllEffects() {
		for (const junk of [0, 1, "true", 0 / 0, math.huge, {}]) {
			const result = loadWith((raw) => (raw.lessEffects = junk));
			Assert.false(result.data.lessEffects);
			Assert.true(result.repairs.includes("lessEffects"));
		}
	}
}

export = SanitizeEffectsTests;
