import { STRINGS } from "shared/config/i18n";
import { Assert, Test } from "@rbxts/lunit";
import {
	CLASS_DAMAGE_FACTOR,
	MAX_WEAPON_TIER,
	TIER_WAVE_GATE,
	TIER_WORLD,
	isWeaponTier,
	weaponTierStats,
} from "shared/config/combat/weapon-tiers";

const CLASSES = ["sword", "daggers", "spear", "scythe"];

function stats(tier: number, classId: string) {
	const found = weaponTierStats(tier, classId);
	Assert.true(found !== undefined, `tier ${tier} ${classId} must exist`);
	return found as NonNullable<typeof found>;
}

class WeaponTierTests {
	@Test
	public everyTierOfEveryClassExists() {
		for (const classId of CLASSES) {
			for (let tier = 1; tier <= MAX_WEAPON_TIER; tier++) {
				const found = stats(tier, classId);
				Assert.true(found.damage >= 1 && found.money > 0 && found.oreAmount > 0 && found.essence > 0);
				Assert.true(found.wave >= 1);
			}
		}
	}

	@Test
	public everyNumberGrowsWithTheTier() {
		for (const classId of CLASSES) {
			for (let tier = 2; tier <= MAX_WEAPON_TIER; tier++) {
				const before = stats(tier - 1, classId);
				const now = stats(tier, classId);
				Assert.true(now.damage > before.damage, `${classId} ${tier}: damage`);
				Assert.true(now.money > before.money, `${classId} ${tier}: money`);
				Assert.true(now.essence > before.essence, `${classId} ${tier}: essence`);
				Assert.true(now.oreAmount >= before.oreAmount, `${classId} ${tier}: ore`);
				Assert.true(now.wave > before.wave, `${classId} ${tier}: wave`);
			}
		}
	}

	@Test
	public classChangesDamageButNotThePrice() {
		for (let tier = 1; tier <= MAX_WEAPON_TIER; tier++) {
			const sword = stats(tier, "sword");
			Assert.true(stats(tier, "daggers").damage < sword.damage);
			Assert.true(stats(tier, "spear").damage > sword.damage);
			for (const classId of CLASSES) {
				Assert.equal(sword.money, stats(tier, classId).money);
				Assert.equal(sword.essence, stats(tier, classId).essence);
			}
		}
	}

	@Test
	public ratesStayInTheOldRange() {
		// The old list ran from a 150-money, 4-essence weapon to 3.5M money and 740 essence.
		Assert.equal(150, stats(1, "sword").money);
		Assert.equal(4, stats(1, "sword").essence);
		Assert.equal(12, stats(1, "sword").damage);
		Assert.true(stats(10, "sword").money < 5_000_000);
		Assert.true(stats(10, "sword").essence < 400);
		Assert.true(stats(10, "scythe").damage < 260);
		Assert.true(stats(10, "sword").oreAmount <= 25, "the recipe must fit a bag");
		Assert.equal(TIER_WAVE_GATE.size(), MAX_WEAPON_TIER);
		Assert.equal(TIER_WORLD.size(), MAX_WEAPON_TIER);
		for (const world of TIER_WORLD) {
			Assert.true(STRINGS.en[`combat.world.${world}` as never] !== undefined, world);
		}
	}

	@Test
	public pricesAreRoundedNicely() {
		Assert.equal(1_350, stats(3, "sword").money);
		Assert.equal(12_200, stats(5, "sword").money);
	}

	@Test
	public badTierGivesNothing() {
		const bad: Array<unknown> = [0, -1, 11, 1.5, 0 / 0, math.huge, -math.huge, "3", undefined, true, {}];
		for (const tier of bad) {
			Assert.equal(undefined, weaponTierStats(tier, "sword"));
			Assert.false(isWeaponTier(tier));
		}
		Assert.true(isWeaponTier(1) && isWeaponTier(MAX_WEAPON_TIER));
	}

	@Test
	public badClassGivesNothing() {
		const bad: Array<unknown> = ["hammer", "greatsword", "Sword", "", undefined, 5, true, {}, "__index"];
		for (const classId of bad) {
			Assert.equal(undefined, weaponTierStats(3, classId));
		}
	}

	@Test
	public classFactorsAreSane() {
		for (const [classId, factor] of pairs(CLASS_DAMAGE_FACTOR)) {
			Assert.true(factor > 0 && factor < 3, `${classId}: factor`);
		}
	}
}

export = WeaponTierTests;
