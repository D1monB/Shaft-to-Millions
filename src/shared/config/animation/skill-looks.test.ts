import { Assert, Test } from "@rbxts/lunit";
import { DODGE_COLOR, SKILL_LOOKS, skillLookOf } from "./skill-looks";

class SkillLooksTests {
	@Test
	public everyColourIsAValidRgb() {
		const all = [DODGE_COLOR];
		for (const [, look] of pairs(SKILL_LOOKS)) {
			if (look !== undefined) {
				all.push(look.color);
			}
		}
		for (const color of all) {
			for (const part of color) {
				Assert.true(part === part && part >= 0 && part <= 255);
			}
		}
	}

	@Test
	public aPlainSwingNeverHasASkillLook() {
		Assert.equal(undefined, skillLookOf("daggers", "swing"));
	}

	@Test
	public theDaggerFlurryAndShadowStepHaveTheirOwn() {
		Assert.true(skillLookOf("daggers", "spin") !== undefined);
		Assert.true(skillLookOf("daggers", "lunge") !== undefined);
		// another class using the same look is unaffected
		Assert.equal(undefined, skillLookOf("sword", "spin"));
	}
}

export = SkillLooksTests;
