// Who may hit whom in the PvP arena, how hard, and whether a death may make a thing drop. Pure logic, no Roblox calls
// (docs/briefs/pvp-arena-plan.md). The server fills these structs from its own data; the client is never trusted for any
// field. Every check returns a reason so the server can log it and tests can name it.
import { isFiniteNumber } from "shared/lib/validate";
import {
	IN_COMBAT_SECONDS,
	MAX_DROPS_PER_HOUR,
	MAX_PICKUPS_PER_HOUR,
	MIN_ACCOUNT_AGE_DAYS,
	MIN_PICKER_SECONDS,
	MIN_VICTIM_SECONDS,
	PAIR_DROP_COOLDOWN_SECONDS,
	PICKUP_RANGE,
	PVP_DAMAGE_SCALE,
	PVP_MAX_HIT_SHARE,
} from "./tuning";

/** What the server knows about one fighter at the moment of a blow. */
export interface Combatant {
	readonly userId: number;
	readonly alive: boolean;
	readonly inArena: boolean;
	/** The safe zone is decided by the server from the position at the moment of the blow. */
	readonly inSafeZone: boolean;
	/** Server clock until which the fighter cannot be hit (arrival protection); 0 = none. */
	readonly protectedUntil: number;
	/** Friends and party members never hurt each other; undefined = no group. */
	readonly groupId?: number;
}

export type HitRefusal = "self" | "dead" | "not-in-arena" | "safe-zone" | "protected" | "same-group" | "bad-clock";

/** "ok", or why a blow from `attacker` to `victim` does nothing. */
export function hitCheck(attacker: Combatant, victim: Combatant, now: number): "ok" | HitRefusal {
	if (!isFiniteNumber(now)) {
		return "bad-clock";
	}
	if (attacker.userId === victim.userId) {
		return "self";
	}
	if (!attacker.alive || !victim.alive) {
		return "dead";
	}
	if (!attacker.inArena || !victim.inArena) {
		return "not-in-arena";
	}
	// Nobody in the safe zone can hit or be hit; leaving it ends the safety at once because the zone is checked each blow.
	if (attacker.inSafeZone || victim.inSafeZone) {
		return "safe-zone";
	}
	if (attacker.groupId !== undefined && attacker.groupId === victim.groupId) {
		return "same-group";
	}
	if (now < victim.protectedUntil) {
		return "protected";
	}
	return "ok";
}

/** Arrival protection ends with the fighter's own first blow: the new protected-until value after they attack. */
export function protectionAfterAttack(): number {
	return 0;
}

/** Damage one player does to another: the weapon's damage scaled for PvP, never more than a share of the victim's health. */
export function playerDamage(rawDamage: number, victimMaxHealth: number): number {
	if (!isFiniteNumber(rawDamage) || !isFiniteNumber(victimMaxHealth) || rawDamage <= 0 || victimMaxHealth <= 0) {
		return 0;
	}
	return math.min(rawDamage * PVP_DAMAGE_SCALE, victimMaxHealth * PVP_MAX_HIT_SHARE);
}

/** Whether a blow given or taken at `lastBlowAt` still counts as "in a fight" (leaving then is a death). */
export function inCombat(lastBlowAt: number | undefined, now: number): boolean {
	if (lastBlowAt === undefined || !isFiniteNumber(lastBlowAt) || !isFiniteNumber(now)) {
		return false;
	}
	return now - lastBlowAt >= 0 && now - lastBlowAt <= IN_COMBAT_SECONDS;
}

/**
 * Which of the things put at risk falls. `roll` is a number in [0, 1) from the server's random; anything else counts as
 * 0. Exactly one thing, never several, and undefined when nothing is at risk.
 */
export function chooseDrop(risk: ReadonlyArray<string>, roll: number): string | undefined {
	if (risk.size() === 0) {
		return undefined;
	}
	const safeRoll = isFiniteNumber(roll) ? math.clamp(roll, 0, 0.999999) : 0;
	return risk[math.floor(safeRoll * risk.size())];
}

/** What decides whether a death makes a thing drop. */
export interface DropContext {
	/** True when another player landed the killing blow; falls, resets and own skills are not kills. */
	readonly killedByPlayer: boolean;
	readonly killerUserId: number;
	readonly victimUserId: number;
	readonly victimSecondsInArena: number;
	readonly killerAccountAgeDays: number;
	readonly victimAccountAgeDays: number;
	/** Friends or the same group: no drops between them. */
	readonly sameGroup: boolean;
	/** Server clock of the last drop for this killer-victim pair, if any. */
	readonly lastPairDropAt?: number;
	readonly now: number;
	readonly victimDropsLastHour: number;
	/** PolicyService.IsPaidItemTradingAllowed for each side; when false the exchange of things is switched off for them. */
	readonly killerMayTrade: boolean;
	readonly victimMayTrade: boolean;
	/** How many things the victim put at risk. */
	readonly riskCount: number;
}

export type DropRefusal =
	| "not-by-player"
	| "self"
	| "no-risk"
	| "victim-too-new-in-arena"
	| "young-account"
	| "same-group"
	| "pair-cooldown"
	| "victim-limit"
	| "policy"
	| "bad-clock";

/**
 * "ok" if this death makes one thing drop. When it does not, the thing at risk stays with its owner (a refused drop is
 * never a loss): the server sends it nowhere.
 */
export function dropCheck(context: DropContext): "ok" | DropRefusal {
	if (!isFiniteNumber(context.now) || !isFiniteNumber(context.victimSecondsInArena)) {
		return "bad-clock";
	}
	if (!context.killedByPlayer) {
		return "not-by-player";
	}
	if (context.killerUserId === context.victimUserId) {
		return "self";
	}
	if (context.riskCount <= 0) {
		return "no-risk";
	}
	if (!context.killerMayTrade || !context.victimMayTrade) {
		return "policy";
	}
	if (context.sameGroup) {
		return "same-group";
	}
	if (context.victimSecondsInArena < MIN_VICTIM_SECONDS) {
		return "victim-too-new-in-arena";
	}
	if (
		!(context.killerAccountAgeDays >= MIN_ACCOUNT_AGE_DAYS) ||
		!(context.victimAccountAgeDays >= MIN_ACCOUNT_AGE_DAYS)
	) {
		return "young-account";
	}
	if (context.lastPairDropAt !== undefined && context.now - context.lastPairDropAt < PAIR_DROP_COOLDOWN_SECONDS) {
		return "pair-cooldown";
	}
	if (context.victimDropsLastHour >= MAX_DROPS_PER_HOUR) {
		return "victim-limit";
	}
	return "ok";
}

/** What decides whether a player may pick a dropped thing up. */
export interface PickupContext {
	readonly pickerUserId: number;
	readonly pickerSecondsInArena: number;
	readonly pickerAccountAgeDays: number;
	readonly pickerMayTrade: boolean;
	readonly pickupsLastHour: number;
	/** Server-measured distance between the picker and the thing. */
	readonly distance: number;
	/** The drop is already taken, or already returned. */
	readonly claimed: boolean;
	/** The drop's age in seconds, against DROP_LIFETIME_SECONDS. */
	readonly ageSeconds: number;
	readonly lifetimeSeconds: number;
}

export type PickupRefusal =
	"claimed" | "expired" | "too-far" | "too-new-in-arena" | "young-account" | "limit" | "policy" | "bad-number";

export function pickupCheck(context: PickupContext): "ok" | PickupRefusal {
	if (
		!isFiniteNumber(context.distance) ||
		!isFiniteNumber(context.ageSeconds) ||
		!isFiniteNumber(context.pickerSecondsInArena)
	) {
		return "bad-number";
	}
	// Claimed is checked first: the first handler sets it with no yield in between, so a second one sees it taken.
	if (context.claimed) {
		return "claimed";
	}
	if (context.ageSeconds >= context.lifetimeSeconds) {
		return "expired";
	}
	if (context.distance < 0 || context.distance > PICKUP_RANGE) {
		return "too-far";
	}
	if (!context.pickerMayTrade) {
		return "policy";
	}
	if (context.pickerSecondsInArena < MIN_PICKER_SECONDS) {
		return "too-new-in-arena";
	}
	if (!(context.pickerAccountAgeDays >= MIN_ACCOUNT_AGE_DAYS)) {
		return "young-account";
	}
	if (context.pickupsLastHour >= MAX_PICKUPS_PER_HOUR) {
		return "limit";
	}
	return "ok";
}
