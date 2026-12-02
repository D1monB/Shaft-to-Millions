import { Assert, Test } from "@rbxts/lunit";
import { FEEL, MAX_FLASH, MAX_FOV, MAX_HIT_STOP, MAX_SHAKE, MAX_SHAKE_SECONDS, FeelKey, feelOf } from "./combat-fx";
import { SOUNDS } from "../ui/sounds";

class CombatFxTests {
	@Test
	public everyFeelIsInsideTheLimits() {
		for (const [key, feel] of pairs(FEEL)) {
			const name = key as FeelKey;
			Assert.true(feel.shake >= 0 && feel.shake <= MAX_SHAKE, `${name}: shake out of range`);
			Assert.true(feel.shakeSeconds >= 0 && feel.shakeSeconds <= MAX_SHAKE_SECONDS, `${name}: shake time`);
			Assert.true(feel.hitStop >= 0 && feel.hitStop <= MAX_HIT_STOP, `${name}: hit stop`);
			Assert.true(feel.fov >= 0 && feel.fov <= MAX_FOV, `${name}: fov`);
			Assert.true(feel.fovSeconds >= 0 && feel.fovSeconds <= MAX_SHAKE_SECONDS, `${name}: fov time`);
			Assert.true(feel.flash >= 0 && feel.flash <= MAX_FLASH, `${name}: flash`);
			Assert.true(SOUNDS[feel.castSound] !== undefined, `${name}: unknown sound`);
		}
	}

	@Test
	public theLastHitOfAComboIsHeavier() {
		Assert.true(feelOf("swing", true).hitStop > feelOf("swing", false).hitStop);
		Assert.true(feelOf("swing", true).shake > feelOf("swing", false).shake);
	}

	@Test
	public skillsUseTheirOwnFeel() {
		Assert.equal(FEEL.slam, feelOf("slam", false));
		Assert.equal(FEEL.slam, feelOf("slam", true));
	}
}

export = CombatFxTests;
