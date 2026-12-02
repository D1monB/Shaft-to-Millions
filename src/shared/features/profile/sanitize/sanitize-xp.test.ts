import { Assert, Test } from "@rbxts/lunit";
import { MAX_COUNTER } from "shared/lib/repair";
import { PlainTable } from "shared/lib/tables";
import { loadProfileData } from "../saves/load-profile-data";
import { createDefaultProfileData } from "../schema";

function loadedXp(xp: unknown): number | undefined {
	const raw = createDefaultProfileData() as unknown as PlainTable;
	raw.xp = xp;
	const result = loadProfileData(raw);
	return result.ok ? result.data.xp : undefined;
}

class SanitizeXpTest {
	@Test
	public givesAnOlderSaveNoExperienceAndKeepsTheRest() {
		const raw = createDefaultProfileData() as unknown as PlainTable;
		raw.xp = undefined;
		raw.money = 500;
		const result = loadProfileData(raw);
		Assert.true(result.ok);
		if (result.ok) {
			Assert.equal(result.data.xp, 0);
			Assert.equal(result.data.money, 500);
		}
	}

	@Test
	public keepsAValidTotal() {
		Assert.equal(loadedXp(4_321), 4_321);
	}

	@Test
	public repairsBrokenTotals() {
		Assert.equal(loadedXp(-10), 0);
		Assert.equal(loadedXp(0 / 0), 0);
		Assert.equal(loadedXp("lots"), 0);
		Assert.equal(loadedXp(MAX_COUNTER * 2), MAX_COUNTER);
	}
}

export = SanitizeXpTest;
