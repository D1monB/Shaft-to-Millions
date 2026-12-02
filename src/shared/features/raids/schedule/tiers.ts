// Raid difficulty: which tiers a player may start, what a win records, and how the fight is summed up. Pure.
import { RAID_TIERS, RaidDef, RaidTier } from "shared/config/goals/raids";
import type { RaidSave } from "../save";

/** The tier at this position; anything else (a client can ask for it) is undefined. */
export function tierAt(index: unknown): RaidTier | undefined {
	if (!typeIs(index, "number") || index % 1 !== 0 || index < 0 || index >= RAID_TIERS.size()) {
		return undefined;
	}
	return RAID_TIERS[index];
}

export function tierUnlocked(cleared: number, index: number): boolean {
	return tierAt(index) !== undefined && index <= cleared;
}

/** The raid with this tier's pay. */
export function raidForTier(def: RaidDef, tier: RaidTier): RaidDef {
	return { ...def, tokens: math.floor(def.tokens * tier.tokenFactor) };
}

/** Remembers a paid win: opens the next tier and keeps the fastest time. Returns true for a new best. */
export function recordTierWin(save: RaidSave, index: number, seconds: number): boolean {
	const tier = tierAt(index);
	if (tier === undefined || !tierUnlocked(save.cleared, index)) {
		return false;
	}
	save.cleared = math.max(save.cleared, index + 1);
	// Written so that NaN and infinity set no record.
	if (!(seconds >= 1 && seconds < math.huge)) {
		return false;
	}
	const rounded = math.floor(seconds);
	const old = save.best[tier.id];
	if (old !== 0 && old <= rounded) {
		return false;
	}
	save.best[tier.id] = rounded;
	return true;
}

export interface RaidShare {
	readonly userId: number;
	/** Share of the guardian's health this player took, 0..1. */
	readonly share: number;
}

/** Who did how much to the guardian, the most first. */
export function raidShares(damage: ReadonlyMap<number, number>, bossHealth: number): RaidShare[] {
	const shares: RaidShare[] = [];
	for (const [userId, dealt] of damage) {
		const share = bossHealth > 0 && dealt > 0 ? math.min(1, dealt / bossHealth) : 0;
		shares.push({ userId, share });
	}
	return shares.sort((a, b) => (a.share === b.share ? a.userId < b.userId : a.share > b.share));
}
