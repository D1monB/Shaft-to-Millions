import { Assert, Test } from "@rbxts/lunit";
import { CHAIN_QUESTS, MONEY_BUYABLE_KINDS } from "shared/config/goals/quests";
import { claimChain, newQuestState, questCrystals } from "./quests";

class QuestCrystalTests {
	@Test
	public moneyBuyableQuestsPayNoCrystalsWhenRandomItemsAreRestricted() {
		for (const kind of MONEY_BUYABLE_KINDS) {
			Assert.equal(0, questCrystals(5, kind, false));
			Assert.equal(5, questCrystals(5, kind, true));
		}
	}

	@Test
	public playedQuestsAndTheStreakStillPay() {
		Assert.equal(5, questCrystals(5, "mineOre", false));
		Assert.equal(5, questCrystals(5, undefined, false));
	}

	@Test
	public aClaimTellsItsKind() {
		const state = newQuestState();
		state.chainCount = CHAIN_QUESTS[0].target;
		const result = claimChain(state, { machines: 0, deepestLayer: 1, ownedGear: [], beltLevel: 1, drills: 0 });
		Assert.true(result.ok);
		if (result.ok) {
			Assert.equal(CHAIN_QUESTS[0].kind, result.kind);
		}
	}
}

export = QuestCrystalTests;
