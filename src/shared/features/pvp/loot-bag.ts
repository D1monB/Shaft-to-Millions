// The arena loot bag: fungible loot only (money, monster essence, ore), never a random item and never paid currency.
// It is empty on entry, fills from the arena, falls where the player dies and is banked in the safe zone.
import { isFiniteNumber } from "shared/lib/validate";
import { LOOT_BAG_MAX_ESSENCE, LOOT_BAG_MAX_MONEY, LOOT_BAG_MAX_ORE } from "./tuning";

export interface LootBag {
	money: number;
	essence: number;
	ore: number;
}

export function newLootBag(): LootBag {
	return { money: 0, essence: 0, ore: 0 };
}

export function isBagEmpty(bag: LootBag): boolean {
	return bag.money === 0 && bag.essence === 0 && bag.ore === 0;
}

/** A whole, non-negative amount; anything else (NaN, infinity, negative, a fraction) counts as nothing. */
function amountOf(value: unknown): number {
	return isFiniteNumber(value) && value > 0 ? math.floor(value) : 0;
}

/** Adds loot to the bag up to its limits and returns how much was really taken (the rest stays on the ground). */
export function addLoot(bag: LootBag, gain: { money?: number; essence?: number; ore?: number }): LootBag {
	const taken: LootBag = newLootBag();
	taken.money = math.max(0, math.min(amountOf(gain.money), LOOT_BAG_MAX_MONEY - bag.money));
	taken.essence = math.max(0, math.min(amountOf(gain.essence), LOOT_BAG_MAX_ESSENCE - bag.essence));
	taken.ore = math.max(0, math.min(amountOf(gain.ore), LOOT_BAG_MAX_ORE - bag.ore));
	bag.money += taken.money;
	bag.essence += taken.essence;
	bag.ore += taken.ore;
	return taken;
}

/** Death: the whole bag falls (the bag is emptied and what it held is returned for the ground). */
export function emptyBag(bag: LootBag): LootBag {
	const fallen = { money: bag.money, essence: bag.essence, ore: bag.ore };
	bag.money = 0;
	bag.essence = 0;
	bag.ore = 0;
	return fallen;
}

/** The safe zone: a living player's bag moves to their ordinary stores (the caller adds what comes back). */
export const bankBag = emptyBag;
