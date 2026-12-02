// Playtime gift rules. Pure and unit tested: the server counts the time and pays.
import { GIFT_MONEY_GROWTH, PLAYTIME_GIFTS, PlaytimeGift } from "shared/config/shop/gifts";
import { LAYER_COUNT } from "shared/config/world/layers";
import { MAX_COUNTER, repairInteger, repairTable } from "shared/lib/repair";
import { PlainTable } from "shared/lib/tables";

export interface GiftState {
	/** UTC day number the counters belong to. */
	day: number;
	/** Seconds played that day. */
	seconds: number;
	/** How many gifts of that day were taken, in order. */
	claimed: number;
}

const SECONDS_PER_DAY = 86_400;
const MAX_DAY = 1_000_000;

export function newGiftState(): GiftState {
	return { day: 0, seconds: 0, claimed: 0 };
}

/** Starts the counters again on a new day. */
export function rollGiftDay(state: GiftState, unixSeconds: number): void {
	const day = unixSeconds === unixSeconds && unixSeconds > 0 ? math.floor(unixSeconds / SECONDS_PER_DAY) : state.day;
	// Only forward: a clock that jumps back must not hand out the day's gifts again.
	if (day > state.day) {
		state.day = day;
		state.seconds = 0;
		state.claimed = 0;
	}
}

export function addPlaytime(state: GiftState, seconds: number): void {
	if (seconds === seconds && seconds > 0) {
		state.seconds = math.min(state.seconds + math.floor(seconds), SECONDS_PER_DAY);
	}
}

export interface NextGift {
	readonly gift: PlaytimeGift;
	/** 1-based number of the gift. */
	readonly number: number;
	readonly secondsLeft: number;
}

/** The next gift of today; undefined when all were taken. */
export function nextGift(state: GiftState): NextGift | undefined {
	const gift = PLAYTIME_GIFTS[state.claimed];
	if (gift === undefined) {
		return undefined;
	}
	return { gift, number: state.claimed + 1, secondsLeft: math.max(0, gift.minutes * 60 - state.seconds) };
}

export function giftMoney(gift: PlaytimeGift, deepestLayer: number): number {
	const layer = deepestLayer === deepestLayer ? math.clamp(math.floor(deepestLayer), 1, LAYER_COUNT) : 1;
	return math.floor((gift.money ?? 0) * GIFT_MONEY_GROWTH ** (layer - 1));
}

export interface GiftReward {
	readonly money: number;
	readonly crystals: number;
	readonly essence: number;
}

/** Takes the next gift if its time has come. The caller adds the reward in the same frame. */
export function claimGift(state: GiftState, deepestLayer: number): GiftReward | undefined {
	const upcoming = nextGift(state);
	if (upcoming === undefined || upcoming.secondsLeft > 0) {
		return undefined;
	}
	state.claimed += 1;
	return {
		money: giftMoney(upcoming.gift, deepestLayer),
		crystals: upcoming.gift.crystals ?? 0,
		essence: upcoming.gift.essence ?? 0,
	};
}

export function repairGifts(data: PlainTable, repairs: string[]): void {
	const gifts = repairTable(data, "gifts", "gifts", repairs);
	repairInteger(gifts, "day", 0, MAX_DAY, 0, "gifts.day", repairs);
	repairInteger(gifts, "seconds", 0, MAX_COUNTER, 0, "gifts.seconds", repairs);
	repairInteger(gifts, "claimed", 0, PLAYTIME_GIFTS.size(), 0, "gifts.claimed", repairs);
}
