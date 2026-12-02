// Rebirth (prestige, decision 070): start the mine and the factory again for a permanent money bonus.
import {
	MAX_REBIRTHS,
	REBIRTH_CRYSTALS,
	REBIRTH_MONEY_BONUS,
	REBIRTH_PRICE,
	REBIRTH_PRICE_GROWTH,
} from "shared/config/goals/retention";
import { MAX_COUNTER } from "shared/lib/repair";
import { isFiniteNumber } from "shared/lib/validate";

function safeCount(rebirths: number): number {
	return isFiniteNumber(rebirths) ? math.clamp(math.floor(rebirths), 0, MAX_REBIRTHS) : 0;
}

/** Money needed for the next rebirth, or undefined at the maximum. */
export function rebirthPrice(rebirths: number): number | undefined {
	const count = safeCount(rebirths);
	if (count >= MAX_REBIRTHS) {
		return undefined;
	}
	// Money is capped at MAX_COUNTER, so a higher price could never be paid.
	return math.min(math.floor(REBIRTH_PRICE * math.pow(REBIRTH_PRICE_GROWTH, count)), MAX_COUNTER);
}

/** What every sale and the line are multiplied by after `rebirths`. */
export function rebirthMultiplier(rebirths: number): number {
	return 1 + safeCount(rebirths) * REBIRTH_MONEY_BONUS;
}

export function canRebirth(rebirths: number, money: number): boolean {
	const price = rebirthPrice(rebirths);
	return price !== undefined && money >= price;
}

export const REBIRTH_REWARD_CRYSTALS = REBIRTH_CRYSTALS;
