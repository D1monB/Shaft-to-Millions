import { Assert, Test } from "@rbxts/lunit";
import { healthAfterArmor } from "./health";

class ArmorHealthTest {
	@Test
	public aNewUnhurtBodyStartsFull() {
		Assert.equal(healthAfterArmor({ health: 100, maxHealth: 100 }, 180, true).health, 180);
	}

	@Test
	public aHurtBodyIsNeverHealed() {
		Assert.equal(healthAfterArmor({ health: 40, maxHealth: 100 }, 180, true).health, 40);
		Assert.equal(healthAfterArmor({ health: 40, maxHealth: 100 }, 180, false).health, 40);
	}

	@Test
	public takingArmorOffAndOnAgainGivesNothingBack() {
		const off = healthAfterArmor({ health: 180, maxHealth: 180 }, 100, false);
		Assert.equal(off.health, 100);
		const on = healthAfterArmor(off, 180, false);
		Assert.equal(on.health, 100);
		Assert.equal(on.maxHealth, 180);
	}
}

export = ArmorHealthTest;
