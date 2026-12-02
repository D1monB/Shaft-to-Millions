import { Assert, Test } from "@rbxts/lunit";
import { ARMOR_SETS, ARMOR_SLOTS } from "shared/config/gear/armor";
import { PlainTable } from "shared/lib/tables";
import {
	ArmorState,
	armorSellValue,
	armorStats,
	damageThroughArmor,
	equipArmor,
	findArmorPiece,
	maxHealthFor,
	newArmorState,
	receiveArmor,
	sellArmor,
	unequipArmor,
} from "./armor";
import { pickWeighted, rollArmorDrop, setWeightsFor } from "./drops";
import { repairArmor } from "./repair";
import { ARMOR_LIMIT, BASE_MAX_HEALTH, DEFENSE_CAP, DROP_SETS } from "./tuning";

function wearing(set: "miner" | "magma", rarity: "common" | "legendary"): ArmorState {
	const state = newArmorState();
	for (const slot of ARMOR_SLOTS) {
		const got = receiveArmor(state, { id: `${set}_${slot}`, rarity });
		if (got.kept) {
			equipArmor(state, got.item.uid);
		}
	}
	return state;
}

/** Rolls the given values in turn. */
function rolls(...values: number[]): () => number {
	let index = 0;
	return () => values[index++] ?? 0;
}

function repaired(armor: unknown): ArmorState {
	const data = { armor } as unknown as PlainTable;
	repairArmor(data, []);
	return data.armor as unknown as ArmorState;
}

class ArmorTest {
	@Test
	public fullSetsAddUpToTheNumbersOfTheDesign() {
		Assert.equal(armorStats(wearing("miner", "common")).health, 15);
		Assert.true(math.abs(armorStats(wearing("miner", "common")).defense - 0.04) < 1e-9);
		Assert.equal(armorStats(wearing("magma", "legendary")).health, 411);
		Assert.true(math.abs(armorStats(wearing("magma", "legendary")).defense - 0.28) < 1e-9);
		Assert.equal(maxHealthFor(newArmorState()), BASE_MAX_HEALTH);
	}

	@Test
	public noArmorPassesTheDefenseCap() {
		for (const set of ARMOR_SETS) {
			let total = 0;
			for (const slot of ARMOR_SLOTS) {
				total += (set.defense[slot] * 1.75) / 100;
			}
			Assert.true(total <= DEFENSE_CAP);
		}
	}

	@Test
	public defenseCutsAMonsterHit() {
		Assert.equal(damageThroughArmor(20, newArmorState()), 20);
		Assert.true(math.abs(damageThroughArmor(100, wearing("magma", "legendary")) - 72) < 1e-6);
	}

	@Test
	public wearingReplacesTheSlotAndTakingOffRemovesTheBonus() {
		const state = wearing("miner", "common");
		const better = receiveArmor(state, { id: "magma_chest", rarity: "common" });
		Assert.true(better.kept);
		if (better.kept) {
			Assert.true(equipArmor(state, better.item.uid));
			Assert.false(equipArmor(state, better.item.uid));
			Assert.equal(state.equipped.chest, better.item.uid);
			Assert.true(unequipArmor(state, better.item.uid));
			Assert.false(unequipArmor(state, better.item.uid));
			Assert.equal(armorStats(state).health, 8);
		}
		Assert.false(equipArmor(state, "a999"));
		Assert.false(equipArmor(state, ""));
	}

	@Test
	public onlySpareOwnedArmorIsSoldAndOnlyOnce() {
		const state = wearing("miner", "common");
		const worn = state.equipped.helmet as string;
		Assert.equal(sellArmor(state, worn), 0);
		unequipArmor(state, worn);
		Assert.equal(sellArmor(state, worn), 40);
		Assert.equal(sellArmor(state, worn), 0);
		Assert.equal(sellArmor(state, "nope"), 0);
		Assert.equal(armorSellValue({ id: "magma_legs", rarity: "legendary" }), 105_000);
	}

	@Test
	public aDropWithoutRoomBecomesMoneyAndUidsNeverRepeat() {
		const state = newArmorState();
		for (let i = 0; i < ARMOR_LIMIT; i++) {
			Assert.true(receiveArmor(state, { id: "miner_helmet", rarity: "common" }).kept);
		}
		const extra = receiveArmor(state, { id: "iron_chest", rarity: "rare" });
		Assert.false(extra.kept);
		if (!extra.kept) {
			Assert.equal(extra.money, 375);
		}
		Assert.equal(state.items.size(), ARMOR_LIMIT);
		sellArmor(state, "a1");
		const after = receiveArmor(state, { id: "miner_legs", rarity: "common" });
		Assert.true(after.kept && after.item.uid === `a${ARMOR_LIMIT + 1}`);
	}

	@Test
	public findsOnlyRealPieces() {
		Assert.equal(findArmorPiece("magma_legs")?.level, 7);
		for (const bad of ["", "magma", "magma_boots", "gold_helmet", 5, undefined]) {
			Assert.undefined(findArmorPiece(bad));
		}
	}

	@Test
	public bossesAlwaysDropAndAFailedRollDropsNothing() {
		Assert.true(rollArmorDrop("golem", false, 5, rolls(0.999, 0, 0, 0)) !== undefined);
		Assert.undefined(rollArmorDrop("crawler", false, 5, rolls(0.03)));
		Assert.true(rollArmorDrop("crawler", true, 5, rolls(0.05, 0, 0, 0)) !== undefined);
		Assert.undefined(rollArmorDrop("crawler", false, 5, rolls(0 / 0)));
	}

	@Test
	public laterWavesDropBetterSets() {
		Assert.equal(rollArmorDrop("golem", false, 1, rolls(0, 0.999, 0, 0))?.id, "miner_helmet");
		const late = rollArmorDrop("golem", false, 40, rolls(0, 0.999, 0.999, 0.999));
		Assert.equal(late?.id, "rootbark_legs");
		Assert.equal(late?.rarity, "legendary");
		Assert.equal(setWeightsFor(0 / 0), DROP_SETS[0].weights);
	}

	@Test
	public theTenSetsAreInTierOrderAndGrowStrongerButNeverPastTheCap() {
		Assert.equal(10, ARMOR_SETS.size());
		let health = 0;
		for (const set of ARMOR_SETS) {
			const total = set.health.helmet + set.health.chest + set.health.legs;
			Assert.true(total > health);
			health = total;
			const defense = set.defense.helmet + set.defense.chest + set.defense.legs;
			Assert.true((defense * 1.75) / 100 <= DEFENSE_CAP + 1e-9);
		}
		// The far end of the ladder is reachable and the last set only drops very late.
		Assert.equal(rollArmorDrop("golem", false, 90, rolls(0, 0.999, 0.999, 0.999))?.id, "riftborn_legs");
		Assert.equal(findArmorPiece("riftborn_helmet")?.level, 10);
	}

	@Test
	public everyWeightRowCoversEverySet() {
		for (const row of DROP_SETS) {
			Assert.equal(row.weights.size(), ARMOR_SETS.size());
		}
		Assert.equal(pickWeighted([0, 5, 5], 0), 1);
		Assert.equal(pickWeighted([1, 1], math.huge), 1);
		Assert.equal(pickWeighted([1, 1], -3), 0);
	}

	@Test
	public repairDropsBrokenPiecesAndBadSlots() {
		const state = repaired({
			items: [
				{ uid: "a3", id: "iron_helmet", rarity: "rare" },
				{ uid: "a3", id: "iron_chest", rarity: "rare" },
				{ uid: "zz", id: "iron_chest", rarity: "rare" },
				{ uid: "a4", id: "gold_chest", rarity: "rare" },
				{ uid: "a5", id: "iron_legs", rarity: "mythic" },
				"junk",
			],
			equipped: { helmet: "a3", chest: "a3", legs: 7 },
			nextUid: 1,
		});
		Assert.equal(state.items.size(), 1);
		Assert.equal(state.equipped.helmet, "a3");
		Assert.undefined(state.equipped.chest);
		Assert.undefined(state.equipped.legs);
		Assert.equal(state.nextUid, 4);
	}

	@Test
	public repairSurvivesAnythingAtAll() {
		for (const bad of [5, "armor", { items: { x: 1 }, equipped: 3, nextUid: 0 / 0 }]) {
			const state = repaired(bad);
			Assert.equal(state.items.size(), 0);
			Assert.equal(state.nextUid, 1);
		}
		const many: defined[] = [];
		for (let i = 1; i <= ARMOR_LIMIT + 10; i++) {
			many.push({ uid: `a${i}`, id: "miner_legs", rarity: "common" });
		}
		Assert.equal(repaired({ items: many, equipped: {}, nextUid: 100 }).items.size(), ARMOR_LIMIT);
	}
}

export = ArmorTest;
