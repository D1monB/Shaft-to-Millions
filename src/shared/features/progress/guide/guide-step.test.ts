import { Assert, Test } from "@rbxts/lunit";
import { BAGS } from "shared/config/gear/bags";
import { LAYER_COUNT } from "shared/config/world/layers";
import { LINE_MACHINES } from "shared/config/world/line";
import { SHOES } from "shared/config/gear/shoes";
import { createDefaultProfileData, ProfileData } from "shared/features/profile";
import { guideStep } from "./guide-step";
import { TUTORIAL_ORE } from "./tutorial";

/** A player past the first lesson: mined, sold once, nothing in the bag, no money. */
function veteran(): ProfileData {
	const data = createDefaultProfileData();
	data.stats.oresMined = TUTORIAL_ORE;
	data.stats.totalEarned = 1;
	return data;
}

class GuideStepTests {
	@Test
	public plotComesBeforeEverything() {
		const data = veteran();
		data.money = 1e12;
		Assert.equal("plot", guideStep(data, false, true).kind);
	}

	@Test
	public newPlayerMinesTheFirstLayer() {
		const step = guideStep(createDefaultProfileData(), true, false);
		Assert.equal("mine", step.kind);
		Assert.equal(1, step.layer);
	}

	@Test
	public fullBagGoesToTheSellerAndToTheSiloOnceThereIsAMachine() {
		const data = veteran();
		data.bag.copper = BAGS[0].capacity;
		Assert.equal("sell", guideStep(data, true, false).kind);
		data.line.machines.push({ speed: 1, duplicate: 1, quality: 1, progress: 0, queue: [] });
		Assert.equal("silo", guideStep(data, true, false).kind);
	}

	@Test
	public firstSaleIsAskedForEvenWithAHalfEmptyBag() {
		const data = veteran();
		data.stats.totalEarned = 0;
		data.bag.copper = 1;
		Assert.equal("sell", guideStep(data, true, false).kind);
	}

	@Test
	public affordableGearIsOffered() {
		const data = veteran();
		data.money = BAGS[1].price;
		const step = guideStep(data, true, false);
		Assert.equal("gear", step.kind);
		Assert.equal("bag", step.slot);
		Assert.equal(BAGS[1].id, step.item);
		Assert.equal(BAGS[1].price, step.price);
	}

	@Test
	public affordableMachineIsOfferedWhenNoGearIsLeftInReach() {
		const data = veteran();
		data.gear.owned.push(BAGS[1].id, BAGS[2].id, SHOES[1].id, SHOES[2].id);
		data.money = LINE_MACHINES[0].price;
		const step = guideStep(data, true, false);
		Assert.equal("machine", step.kind);
		Assert.equal(LINE_MACHINES[0].id, step.item);
	}

	@Test
	public withoutMoneyItSavesForTheCheapestThing() {
		const step = guideStep(veteran(), true, false);
		Assert.equal("save", step.kind);
		// No machine yet, so shoes are not a target even though they are the cheapest.
		Assert.equal(math.min(BAGS[1].price, LINE_MACHINES[0].price), step.price);
	}

	@Test
	public aBetterPickaxeSendsThePlayerDeeper() {
		const data = veteran();
		data.gear.equipped.pickaxe = "pickaxe_copper";
		const step = guideStep(data, true, false);
		Assert.equal("descend", step.kind);
		Assert.equal(2, step.layer);
	}

	@Test
	public waitingRewardBeatsSaving() {
		Assert.equal("reward", guideStep(veteran(), true, true).kind);
	}

	@Test
	public brokenMoneyNeverBuysAnything() {
		for (const money of [0 / 0, -1, -math.huge]) {
			const data = veteran();
			data.money = money;
			Assert.equal("save", guideStep(data, true, false).kind);
		}
	}

	@Test
	public neverSendsBelowTheLastLayer() {
		const data = veteran();
		data.gear.equipped.pickaxe = "pickaxe_iridium";
		for (const deepest of [LAYER_COUNT, 1e9, math.huge]) {
			data.deepestLayer = deepest;
			Assert.notEqual("descend", guideStep(data, true, false).kind);
		}
	}

	@Test
	public unknownIdsFallBackToTheStarter() {
		const data = veteran();
		data.gear.equipped.pickaxe = "no_such_pickaxe";
		data.gear.equipped.bag = "no_such_bag";
		data.bag.copper = BAGS[0].capacity;
		Assert.equal("sell", guideStep(data, true, false).kind);
	}
}

export = GuideStepTests;
