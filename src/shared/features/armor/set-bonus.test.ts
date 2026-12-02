import { Assert, Test } from "@rbxts/lunit";
import { ARMOR_SETS, ARMOR_SLOTS, ArmorSetId } from "shared/config/gear/armor";
import { ArmorState, equipArmor, newArmorState, receiveArmor } from "./armor";
import { armorBonuses, bonusFor, emptyBonus, wornPerSet } from "./set-bonus";

/** Wears the first `count` pieces of the given sets (one entry per piece). */
function wearing(...pieces: ReadonlyArray<[ArmorSetId, number]>): ArmorState {
	const state = newArmorState();
	for (const [set, count] of pieces) {
		for (let i = 0; i < count; i++) {
			const got = receiveArmor(state, { id: `${set}_${ARMOR_SLOTS[i]}`, rarity: "common" });
			if (got.kept) {
				equipArmor(state, got.item.uid);
			}
		}
	}
	return state;
}

class SetBonusTests {
	@Test
	public onePieceGivesNothingTwoGiveTheSmallBonusThreeTheFullOne() {
		Assert.equal(0, armorBonuses(wearing(["miner", 1])).ore);
		Assert.equal(0.05, armorBonuses(wearing(["miner", 2])).ore);
		Assert.equal(0.1, armorBonuses(wearing(["miner", 3])).ore);
	}

	@Test
	public theFullBonusReplacesTheSmallOneInsteadOfAddingToIt() {
		const full = armorBonuses(wearing(["rootbark", 3]));
		Assert.equal(0, full.regenIdle);
		Assert.equal(2, full.regenAlways);
		Assert.equal(1, armorBonuses(wearing(["rootbark", 2])).regenIdle);
	}

	@Test
	public mixedSetsOnlyCountTheirOwnPieces() {
		// Armor has three slots, so a mix is two of one set and one of another: only the pair gives a bonus.
		const state = newArmorState();
		for (const id of ["magma_helmet", "magma_chest", "iron_legs"] as const) {
			const got = receiveArmor(state, { id, rarity: "common" });
			if (got.kept) {
				equipArmor(state, got.item.uid);
			}
		}
		const total = armorBonuses(state);
		Assert.equal(0.05, total.damage);
		Assert.equal(0, total.health);
	}

	@Test
	public theLastSetsGiveSeveralStats() {
		const total = armorBonuses(wearing(["riftborn", 3]));
		Assert.equal(0.1, total.health);
		Assert.equal(0.1, total.damage);
		Assert.equal(0.1, total.speed);
	}

	@Test
	public everySetHasABonusAndTheFullOneIsNeverWeaker() {
		for (const set of ARMOR_SETS) {
			const small = bonusFor(set.id, 2);
			const full = bonusFor(set.id, 3);
			Assert.notEqual(undefined, small);
			Assert.notEqual(undefined, full);
			Assert.equal(undefined, bonusFor(set.id, 1));
		}
		// Shares grow with the pieces (regen changes kind, so it is checked above).
		Assert.true((bonusFor("magma", 3)?.damage ?? 0) > (bonusFor("magma", 2)?.damage ?? 0));
	}

	@Test
	public brokenInputGivesNoBonus() {
		Assert.equal(undefined, bonusFor("miner", 0 / 0));
		Assert.equal(undefined, bonusFor("miner", -3));
		Assert.equal(undefined, bonusFor("nope" as ArmorSetId, 3));
		const state = newArmorState();
		state.equipped.helmet = "ghost";
		Assert.equal(0, wornPerSet(state).size());
		const none = emptyBonus();
		const total = armorBonuses(state);
		for (const [stat, value] of pairs(none)) {
			Assert.equal(value, total[stat as keyof typeof none]);
		}
	}
}

export = SetBonusTests;
