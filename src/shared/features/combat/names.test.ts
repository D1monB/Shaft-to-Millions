import { Assert, Test } from "@rbxts/lunit";
import { ARENA_MODIFIERS, BLESSING_IDS } from "shared/config/combat/arena";
import { ENEMIES } from "shared/config/combat/enemies";
import { STRINGS } from "shared/config/i18n";
import { SKILLS, WEAPONS, WEAPON_CLASS_IDS } from "shared/config/combat/weapons";

class CombatNamesTests {
	@Test
	public everyCombatThingHasANameInEveryLanguage() {
		const keys: string[] = [];
		WEAPONS.forEach((weapon) => keys.push(`weapon.${weapon.id}`, `rarity.${weapon.rarity}`));
		WEAPON_CLASS_IDS.forEach((id) => keys.push(`class.${id}`));
		for (const [id] of pairs(SKILLS)) {
			keys.push(`skill.${id}`);
		}
		for (const [id] of pairs(ENEMIES)) {
			keys.push(`enemy.${id}`);
		}
		BLESSING_IDS.forEach((id) => keys.push(`blessing.${id}`, `blessing.${id}.desc`));
		ARENA_MODIFIERS.forEach((rule) => keys.push(`modifier.${rule.id}`, `modifier.${rule.id}.desc`));
		for (const [, words] of pairs(STRINGS)) {
			for (const key of keys) {
				Assert.true((words as unknown as { [key: string]: string | undefined })[key] !== undefined);
			}
		}
	}
}

export = CombatNamesTests;
