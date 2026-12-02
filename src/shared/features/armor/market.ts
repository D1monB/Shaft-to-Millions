// The armor market (decision 094): a few offers that change every half hour. The stock is worked out from the time
// alone, so every server shows the same one and nothing about it has to be saved. The player sees exactly what a
// price buys, and there is no paid refresh: nothing here is random for the buyer.
import { ARMOR_RARITIES, ARMOR_SETS, ARMOR_SLOTS, ArmorId } from "shared/config/gear/armor";
import { ArmorDrop, ArmorItem, ArmorState, armorSellValue, findArmorPiece, receiveArmor } from "./armor";
import { pickWeighted } from "./drops";
import {
	ARMOR_LIMIT,
	MARKET_OFFERS,
	MARKET_PRICE_FACTOR,
	MARKET_RARITY_WEIGHTS,
	MARKET_SECONDS,
	MARKET_SET_WAVES,
	MARKET_SET_WEIGHTS,
} from "./tuning";

export interface MarketOffer extends ArmorDrop {
	/** Dollars. */
	readonly price: number;
	/** The arena record needed to buy this set. */
	readonly needWave: number;
}

function safeTime(unixSeconds: number): number {
	return unixSeconds === unixSeconds && unixSeconds > 0 && unixSeconds < math.huge ? unixSeconds : 0;
}

/** Which stock is on sale at this time. */
export function marketRotationAt(unixSeconds: number): number {
	return math.floor(safeTime(unixSeconds) / MARKET_SECONDS);
}

export function marketSecondsLeft(unixSeconds: number): number {
	return math.ceil(MARKET_SECONDS - (safeTime(unixSeconds) % MARKET_SECONDS));
}

/** A small repeatable generator (Park-Miller): the same seed gives the same numbers on server and client. */
function seededRoll(seed: number): () => number {
	const modulus = 2_147_483_647;
	let state = ((seed * 2_654_435_761) % (modulus - 1)) + 1;
	const advance = () => {
		state = (state * 48_271) % modulus;
		return (state - 1) / (modulus - 1);
	};
	// Neighbouring seeds start alike: the first numbers are thrown away.
	advance();
	advance();
	advance();
	return advance;
}

export function marketPrice(drop: ArmorDrop): number {
	return armorSellValue(drop) * MARKET_PRICE_FACTOR;
}

export function marketStock(rotation: number): MarketOffer[] {
	const roll = seededRoll(marketRotationAt(rotation * MARKET_SECONDS));
	const offers: MarketOffer[] = [];
	for (let index = 0; index < MARKET_OFFERS; index++) {
		const level = pickWeighted(MARKET_SET_WEIGHTS, roll());
		// The slots take turns, so every stock offers each of them.
		const slot = ARMOR_SLOTS[index % ARMOR_SLOTS.size()];
		const drop: ArmorDrop = {
			id: `${ARMOR_SETS[level].id}_${slot}` as ArmorId,
			rarity: ARMOR_RARITIES[pickWeighted(MARKET_RARITY_WEIGHTS, roll())],
		};
		offers.push({ ...drop, price: marketPrice(drop), needWave: MARKET_SET_WAVES[level] });
	}
	return offers;
}

/** Whether this offer of this stock was already bought by the player. */
export function isOfferSold(state: ArmorState, rotation: number, index: number): boolean {
	return state.marketRotation === rotation && state.marketBought.includes(index);
}

export interface MarketBuyer {
	readonly money: number;
	readonly bestWave: number;
}

export type MarketBuyResult =
	| { readonly ok: true; readonly item: ArmorItem; readonly price: number }
	| {
			readonly ok: false;
			readonly reason: "stale" | "unknown" | "sold" | "locked" | "not-enough-money" | "full";
	  };

/**
 * Buys one offer of the stock the buyer saw. On success the armor and the "sold" mark are written and the caller takes
 * the price in the same frame; on a refusal nothing changes.
 */
export function buyFromMarket(
	state: ArmorState,
	buyer: MarketBuyer,
	seenRotation: number,
	currentRotation: number,
	index: number,
): MarketBuyResult {
	// The stock changed under the buyer's finger: never sell them something else than what they saw.
	// A server whose clock is behind the one that sold last must not open an older stock's offers again.
	if (seenRotation !== currentRotation || currentRotation < state.marketRotation) {
		return { ok: false, reason: "stale" };
	}
	const stock = marketStock(currentRotation);
	if (!(index >= 0 && index < stock.size() && index % 1 === 0)) {
		return { ok: false, reason: "unknown" };
	}
	const offer = stock[index];
	if (findArmorPiece(offer.id) === undefined) {
		return { ok: false, reason: "unknown" };
	}
	if (isOfferSold(state, currentRotation, index)) {
		return { ok: false, reason: "sold" };
	}
	if (!(buyer.bestWave >= offer.needWave)) {
		return { ok: false, reason: "locked" };
	}
	if (!(buyer.money >= offer.price)) {
		return { ok: false, reason: "not-enough-money" };
	}
	// A purchase is never turned into resale money the way a drop is.
	if (state.items.size() >= ARMOR_LIMIT) {
		return { ok: false, reason: "full" };
	}
	const received = receiveArmor(state, { id: offer.id, rarity: offer.rarity });
	if (!received.kept) {
		return { ok: false, reason: "full" };
	}
	if (state.marketRotation !== currentRotation) {
		state.marketRotation = currentRotation;
		state.marketBought = [];
	}
	state.marketBought.push(index);
	return { ok: true, item: received.item, price: offer.price };
}
