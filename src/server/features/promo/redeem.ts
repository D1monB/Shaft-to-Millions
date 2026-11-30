// The decision logic of redeeming a promo code, without Roblox API, so every path is unit tested.
// promo-service.ts wires the real profile, DataStore and save into these ports.
import { ProfileData } from "shared/features/profile";
import { MAX_REDEEMED_CODES, PromoRecord } from "shared/features/promo";
import { MAX_COUNTER } from "shared/lib/repair";

export interface RedeemPorts {
	/** The player's live data right now, or undefined if they are not loaded. */
	readonly getData: () => ProfileData | undefined;
	/** YIELDS. Takes one use of the code in the store; undefined for unknown or used up. */
	readonly takeUse: (code: string) => PromoRecord | undefined;
}

export type RedeemResult =
	| { readonly status: "paid"; readonly reward: PromoRecord }
	| { readonly status: "already-used" | "invalid" | "session-changed" | "not-loaded" };

function alreadyUsed(data: ProfileData, code: string): boolean {
	return data.redeemedCodes.includes(code) || data.redeemedCodes.size() >= MAX_REDEEMED_CODES;
}

export function redeemCode(code: string, ports: RedeemPorts): RedeemResult {
	const before = ports.getData();
	if (before === undefined) {
		return { status: "not-loaded" };
	}
	if (alreadyUsed(before, code)) {
		return { status: "already-used" };
	}
	const reward = ports.takeUse(code);
	if (reward === undefined) {
		return { status: "invalid" };
	}
	// takeUse yields. The player may have left and joined again meanwhile: only the same loaded session is paid,
	// and the "already used" check is repeated. The taken use is then lost, which is better than paying twice.
	const data = ports.getData();
	if (data === undefined || data !== before) {
		return { status: "session-changed" };
	}
	if (alreadyUsed(data, code)) {
		return { status: "already-used" };
	}
	// Paid and remembered with no yield in between.
	data.redeemedCodes.push(code);
	data.money = math.min(data.money + reward.money, MAX_COUNTER);
	data.crystals = math.min(data.crystals + reward.crystals, MAX_COUNTER);
	return { status: "paid", reward };
}
