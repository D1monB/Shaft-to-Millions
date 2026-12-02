import { Assert, Test } from "@rbxts/lunit";
import { STRINGS } from "shared/config/i18n";
import { ORES } from "shared/config/world/ores";
import { MAX_WEAPON_TIER, weaponTierStats } from "shared/config/combat/weapon-tiers";
import { STARTER_WEAPON, WEAPONS, WEAPON_CLASS_IDS } from "shared/config/combat/weapons";

const RARITY_OF_TIER = [
	"common",
	"common",
	"rare",
	"rare",
	"epic",
	"epic",
	"legendary",
	"legendary",
	"mythic",
	"mythic",
];

class WeaponsConfigTests {
	@Test
	public fourClassesTenTiersEach() {
		Assert.equal(4, WEAPON_CLASS_IDS.size());
		Assert.equal(40, WEAPONS.size());
		for (const classId of WEAPON_CLASS_IDS) {
			Assert.equal(MAX_WEAPON_TIER, WEAPONS.filter((weapon) => weapon.class === classId).size());
		}
	}

	@Test
	public everyWeaponMatchesItsTierFormula() {
		// Weapons are listed by tier, four classes in each tier, so the position gives the tier.
		WEAPONS.forEach((weapon, index) => {
			const tier = math.floor(index / WEAPON_CLASS_IDS.size()) + 1;
			const stats = weaponTierStats(tier, weapon.class);
			Assert.true(stats !== undefined, `${weapon.id}: no stats`);
			Assert.equal(stats?.damage, weapon.damage, `${weapon.id}: damage`);
			Assert.equal(RARITY_OF_TIER[tier - 1], weapon.rarity, `${weapon.id}: rarity`);
			if (weapon.id === STARTER_WEAPON) {
				Assert.equal(undefined, weapon.recipe);
				return;
			}
			const recipe = weapon.recipe;
			Assert.true(recipe !== undefined, `${weapon.id}: recipe`);
			Assert.equal(stats?.money, recipe?.money, `${weapon.id}: money`);
			Assert.equal(stats?.essence, recipe?.essence, `${weapon.id}: essence`);
			Assert.equal(stats?.wave, recipe?.wave, `${weapon.id}: wave`);
			let oreKinds = 0;
			for (const [ore, amount] of pairs(recipe?.ores ?? {})) {
				oreKinds++;
				Assert.true(ORES[ore as keyof typeof ORES] !== undefined, `${weapon.id}: unknown ore`);
				Assert.equal(stats?.oreAmount, amount, `${weapon.id}: ore amount`);
			}
			Assert.equal(1, oreKinds, `${weapon.id}: one ore`);
		});
	}

	@Test
	public idsAreUniqueAndStarterIsTierOneSword() {
		const ids = new Set<string>();
		for (const weapon of WEAPONS) {
			Assert.false(ids.has(weapon.id), `${weapon.id}: duplicate`);
			ids.add(weapon.id);
			Assert.true(weapon.id.sub(1, weapon.class.size() + 1) === `${weapon.class}_`, `${weapon.id}: id prefix`);
		}
		Assert.equal("sword", WEAPONS[0].class);
		Assert.equal(STARTER_WEAPON, WEAPONS[0].id);
	}

	@Test
	public everyWeaponHasANameAndColorInEveryLanguage() {
		for (const weapon of WEAPONS) {
			for (const channel of weapon.color) {
				Assert.true(channel >= 0 && channel <= 255, `${weapon.id}: colour`);
			}
			for (const [, words] of pairs(STRINGS)) {
				const name = (words as unknown as { [key: string]: string | undefined })[`weapon.${weapon.id}`];
				Assert.true(name !== undefined && name.size() > 0, `${weapon.id}: name`);
			}
		}
	}

	@Test
	public oldClassesAreGone() {
		for (const weapon of WEAPONS) {
			Assert.true(
				weapon.class === "sword" ||
					weapon.class === "daggers" ||
					weapon.class === "spear" ||
					weapon.class === "scythe",
			);
		}
	}
}

export = WeaponsConfigTests;
