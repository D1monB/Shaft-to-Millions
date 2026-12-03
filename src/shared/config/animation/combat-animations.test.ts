import { Assert, Test } from "@rbxts/lunit";
import { WEAPON_CLASS_IDS } from "../combat/weapons";
import { COMBAT_ANIMATIONS, PICKAXE_ANIMATION } from "./combat-animations";

class CombatAnimationsTests {
	@Test
	public everyIdIsEmptyOrAnAssetId() {
		const ids: string[] = [PICKAXE_ANIMATION];
		for (const classId of WEAPON_CLASS_IDS) {
			const set = COMBAT_ANIMATIONS[classId];
			for (const id of set.attacks) ids.push(id);
			ids.push(set.skill1, set.skill2, set.dash, set.backstep);
		}
		for (const id of ids) {
			Assert.true(id === "" || id.match("^rbxassetid://%d+$")[0] !== undefined);
		}
	}
}

export = CombatAnimationsTests;
