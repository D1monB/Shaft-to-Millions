import { Assert, Test } from "@rbxts/lunit";
import { PlainTable } from "shared/lib/tables";
import { loadProfileData } from "../saves/load-profile-data";
import { createDefaultProfileData } from "../schema";

class SanitizeArmorTest {
	@Test
	public givesAnOlderSaveEmptyArmorAndKeepsTheRest() {
		const raw = createDefaultProfileData() as unknown as PlainTable;
		raw.armor = undefined;
		raw.money = 500;
		const result = loadProfileData(raw);
		Assert.true(result.ok);
		if (result.ok) {
			Assert.equal(result.data.armor.items.size(), 0);
			Assert.equal(result.data.armor.nextUid, 1);
			Assert.equal(result.data.money, 500);
		}
	}

	@Test
	public keepsOwnedAndWornArmor() {
		const raw = createDefaultProfileData();
		raw.armor = {
			items: [{ uid: "a1", id: "iron_chest", rarity: "epic" }],
			equipped: { chest: "a1" },
			nextUid: 2,
			marketRotation: 77,
			marketBought: [0, 4],
		};
		const result = loadProfileData(raw);
		Assert.true(result.ok && result.data.armor.equipped.chest === "a1");
		Assert.true(result.ok && result.data.armor.items.size() === 1);
		Assert.true(result.ok && result.data.armor.marketBought.size() === 2);
	}

	@Test
	public repairsBrokenMarketMarks() {
		const raw = createDefaultProfileData() as unknown as PlainTable;
		(raw.armor as PlainTable).marketBought = [1, 1, -2, 99, 0.5, "x"];
		(raw.armor as PlainTable).marketRotation = 0 / 0;
		const result = loadProfileData(raw);
		Assert.true(result.ok && result.data.armor.marketBought.size() === 1);
		Assert.true(result.ok && result.data.armor.marketRotation === 0);
	}
}

export = SanitizeArmorTest;
