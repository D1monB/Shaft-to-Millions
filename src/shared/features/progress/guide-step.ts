// The whole-game guide (decision 071): the single most useful thing to do right now and where. Pure: the client
// feeds it numbers from its view and draws the arrow. The player may switch it off and on at any time.
import { LAYER_COUNT } from "shared/config/layers";
import { LINE_MACHINES } from "shared/config/line";
import { ORES, ORE_IDS } from "shared/config/ores";
import { bagCapacity, bagTotal } from "shared/features/bag";
import { baseEffects } from "shared/features/base";
import { getPickaxe } from "shared/features/mining";
import type { ProfileData } from "shared/features/profile";
import { GEAR_SLOTS, GearSlot, nextGearToBuy } from "shared/features/upgrades";
import { TUTORIAL_ORE, tutorialStep } from "./tutorial";
import { tutorialStatsOf } from "./stats";

export type GuideKind = "plot" | "mine" | "silo" | "sell" | "gear" | "machine" | "descend" | "reward" | "save";

export interface GuideStep {
	readonly kind: GuideKind;
	/** Layer to mine or go down to. */
	readonly layer?: number;
	/** The shop to visit. */
	readonly slot?: GearSlot;
	/** The gear item or machine to buy, or to save up for. */
	readonly item?: string;
	readonly price?: number;
}

/** The deepest layer, up to `deepest`, whose ore this pickaxe tier can mine. */
function mineableLayer(deepest: number, tier: number): number {
	let best = 1;
	for (const id of ORE_IDS) {
		const ore = ORES[id];
		if (ore.layer <= deepest && ore.requiredTier <= tier && ore.layer > best) {
			best = ore.layer;
		}
	}
	return best;
}

/** True when some ore of `layer` can be mined with this pickaxe tier. */
function canDig(layer: number, tier: number): boolean {
	return ORE_IDS.some((id) => ORES[id].layer === layer && ORES[id].requiredTier <= tier);
}

interface Wanted {
	readonly slot?: GearSlot;
	readonly item: string;
	readonly price: number;
}

/** What could be bought next: the next pickaxe, bag and shoes, and the next machine. */
function wishList(data: ProfileData): Wanted[] {
	const list: Wanted[] = [];
	for (const slot of GEAR_SLOTS) {
		const tier = slot === "pickaxe" ? getPickaxe(data.gear.equipped.pickaxe).tier : undefined;
		const upcoming = nextGearToBuy(slot, data.gear, tier);
		if (upcoming !== undefined) {
			list.push({ slot, item: upcoming.id, price: upcoming.price });
		}
	}
	const machine = LINE_MACHINES[data.line.machines.size()];
	if (machine !== undefined) {
		list.push({ item: machine.id, price: machine.price });
	}
	return list;
}

export function guideStep(data: ProfileData, hasPlot: boolean, rewardReady: boolean): GuideStep {
	// The factory plot comes first: the seller and the silo stand on it.
	if (!hasPlot) {
		return { kind: "plot" };
	}
	const stats = tutorialStatsOf(data, hasPlot);
	if (tutorialStep(stats) === "mine" && data.stats.oresMined < TUTORIAL_ORE) {
		return { kind: "mine", layer: 1 };
	}
	const used = bagTotal(data.bag);
	const capacity = bagCapacity(data.gear.equipped.bag, baseEffects(data.base).bagBonus);
	if (used >= capacity) {
		return { kind: data.line.machines.size() > 0 ? "silo" : "sell" };
	}
	if (data.stats.totalEarned <= 0 && used > 0) {
		return { kind: "sell" };
	}
	const wishes = wishList(data);
	// A pickaxe first (it opens new ore), then whatever else is affordable, in the order of the list.
	const affordable = wishes.find((wish) => data.money >= wish.price);
	if (affordable !== undefined) {
		return affordable.slot !== undefined
			? { kind: "gear", slot: affordable.slot, item: affordable.item, price: affordable.price }
			: { kind: "machine", item: affordable.item, price: affordable.price };
	}
	const tier = getPickaxe(data.gear.equipped.pickaxe).tier;
	const deeper = data.deepestLayer + 1;
	if (deeper <= LAYER_COUNT && canDig(deeper, tier)) {
		return { kind: "descend", layer: deeper };
	}
	if (rewardReady) {
		return { kind: "reward" };
	}
	const layer = mineableLayer(data.deepestLayer, tier);
	// Name what the player is saving for: the cheapest thing they cannot afford yet.
	let goal: Wanted | undefined;
	for (const wish of wishes) {
		if (goal === undefined || wish.price < goal.price) {
			goal = wish;
		}
	}
	return goal !== undefined
		? { kind: "save", layer, slot: goal.slot, item: goal.item, price: goal.price }
		: { kind: "mine", layer };
}
