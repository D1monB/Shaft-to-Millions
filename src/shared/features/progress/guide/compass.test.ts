import { Assert, Test } from "@rbxts/lunit";
import { BAGS } from "shared/config/gear/bags";
import { LINE_MACHINES } from "shared/config/world/line";
import { PICKAXES } from "shared/config/gear/pickaxes";
import { SHOES } from "shared/config/gear/shoes";
import { findWeapon, nextWeapon } from "shared/features/combat";
import { createDefaultProfileData, ProfileData } from "shared/features/profile";
import { FIRST_FIGHT_MACHINES, guideStep } from "./guide-step";
import { TUTORIAL_ORE } from "./tutorial";
import { weaponNeeds } from "./weapon-needs";

function player(machines: number): ProfileData {
	const data = createDefaultProfileData();
	data.stats.oresMined = TUTORIAL_ORE;
	data.stats.totalEarned = 1;
	for (let i = 0; i < machines; i++) {
		data.line.machines.push({ speed: 1, duplicate: 1, quality: 1, progress: 0, queue: [] });
	}
	return data;
}

/** Everything the next weapon asks for. */
function readyToForge(): ProfileData {
	const data = player(5);
	data.combat.bestWave = 100;
	const recipe = findWeapon(nextWeapon(data.combat)?.id)?.recipe;
	data.money = recipe?.money ?? 0;
	data.combat.essence = recipe?.essence ?? 0;
	for (const [ore, amount] of pairs(recipe?.ores ?? {})) {
		data.bag[ore] = amount;
	}
	return data;
}

class CompassTests {
	@Test
	public theFirstFightIsSuggestedOnlyInItsWindow() {
		const [from, to] = FIRST_FIGHT_MACHINES;
		Assert.notEqual("fight", guideStep(player(from - 1), true, false).kind);
		Assert.equal("fight", guideStep(player(from), true, false).kind);
		Assert.equal("fight", guideStep(player(to), true, false).kind);
		Assert.notEqual("fight", guideStep(player(to + 1), true, false).kind);
	}

	@Test
	public afterTheFirstWaveTheFightIsNotAskedAgain() {
		const data = player(1);
		data.combat.bestWave = 1;
		Assert.notEqual("fight", guideStep(data, true, false).kind);
	}

	@Test
	public somethingAffordableStillComesBeforeFighting() {
		const data = player(1);
		data.money = BAGS[1].price;
		Assert.equal("gear", guideStep(data, true, false).kind);
	}

	@Test
	public aFullBagComesBeforeFighting() {
		const data = player(1);
		data.bag.copper = BAGS[0].capacity;
		Assert.equal("silo", guideStep(data, true, false).kind);
	}

	@Test
	public shoesBecomeATargetOnlyWithAMachine() {
		const data = player(3);
		data.money = SHOES[1].price;
		data.gear.owned.push(BAGS[1].id, BAGS[2].id);
		Assert.equal("shoes", guideStep(data, true, false).slot);
		const without = player(0);
		without.money = SHOES[1].price;
		Assert.notEqual("shoes", guideStep(without, true, false).slot);
	}

	@Test
	public aWeaponWithEveryPartIsOfferedForForging() {
		const data = readyToForge();
		// Everything that is merely affordable is bought already, so the weapon is the next thing.
		const step = guideStep(ownEveryUpgrade(data), true, false);
		Assert.equal("forge", step.kind);
		Assert.equal(nextWeapon(data.combat)?.id, step.item);
	}

	@Test
	public aMissingPartKeepsTheForgeAway() {
		const data = ownEveryUpgrade(readyToForge());
		const recipe = findWeapon(nextWeapon(data.combat)?.id)?.recipe;
		data.money = (recipe?.money ?? 0) - 1;
		Assert.notEqual("forge", guideStep(data, true, false).kind);
	}

	@Test
	public noWeaponGoalBeforeTheFirstWave() {
		Assert.undefined(weaponNeeds(player(2)));
	}

	@Test
	public theNeedsStayInRangeWithBrokenNumbers() {
		const data = player(2);
		data.combat.bestWave = 1;
		data.money = 1e15;
		data.combat.essence = -5;
		data.bag.copper = 0 / 0;
		const needs = weaponNeeds(data);
		Assert.equal(nextWeapon(data.combat)?.id, needs?.weapon);
		for (const entry of needs?.parts ?? []) {
			Assert.true(entry.need > 0);
			Assert.true(entry.have >= 0 && entry.have <= entry.need, `${entry.kind} ${entry.have}/${entry.need}`);
		}
	}

	@Test
	public aFullRecipeShowsEveryPartAsMet() {
		for (const entry of weaponNeeds(readyToForge())?.parts ?? []) {
			Assert.equal(entry.need, entry.have, entry.kind);
		}
	}

	@Test
	public nothingIsLeftToShowOnceEveryWeaponIsOwned() {
		const data = readyToForge();
		let upcoming = nextWeapon(data.combat);
		while (upcoming !== undefined) {
			data.combat.weapons.push(upcoming.id);
			upcoming = nextWeapon(data.combat);
		}
		Assert.undefined(weaponNeeds(data));
	}
}

/** Owns all gear and machines, so the guide has nothing left to sell. */
function ownEveryUpgrade(data: ProfileData): ProfileData {
	for (const item of [...PICKAXES, ...BAGS, ...SHOES]) {
		data.gear.owned.push(item.id);
	}
	while (data.line.machines.size() < LINE_MACHINES.size()) {
		data.line.machines.push({ speed: 1, duplicate: 1, quality: 1, progress: 0, queue: [] });
	}
	return data;
}

export = CompassTests;
