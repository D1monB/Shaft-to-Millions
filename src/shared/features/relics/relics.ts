// Rules of raid relics. Pure: the server will own the state and call these; nothing here is wired or saved yet.
import {
	BEACON_REDUCTION,
	MAX_RELIC_LEVEL,
	RELICS,
	RELIC_IDS,
	RelicId,
	SECOND_WIND_HEALTH,
	THUNDER_DAMAGE_SHARE,
	THUNDER_EVERY,
} from "shared/config/relics";

export interface RelicState {
	/** Bought level per relic; missing = not owned. */
	levels: { [key: string]: number | undefined };
	/** The one relic that works now. */
	active?: string;
}

export interface ActiveRelic {
	readonly id: RelicId;
	readonly level: number;
}

export function newRelicState(): RelicState {
	return { levels: {} };
}

export function isRelicId(value: unknown): value is RelicId {
	return typeIs(value, "string") && RELIC_IDS.includes(value as RelicId);
}

/** A level that can be trusted: a whole number from 0 (not owned) to the top. */
function levelValue(raw: unknown): number {
	if (!typeIs(raw, "number") || raw !== raw || raw < 1) {
		return 0;
	}
	return math.min(math.floor(raw), MAX_RELIC_LEVEL);
}

export function relicLevel(state: RelicState, id: RelicId): number {
	return levelValue(state.levels[id]);
}

/** Tokens for the next level, or undefined at the top. */
export function nextRelicPrice(state: RelicState, id: RelicId): number | undefined {
	return RELICS[id].prices[relicLevel(state, id)];
}

export type RelicPurchase =
	| { readonly ok: true; readonly id: RelicId; readonly level: number; readonly tokens: number }
	| { readonly ok: false; readonly reason: "unknown" | "maxed" | "not-enough-tokens" };

/** Decides a purchase; changes nothing. Safe on client input. */
export function tryBuyRelic(state: RelicState, tokens: number, id: unknown): RelicPurchase {
	if (!isRelicId(id)) {
		return { ok: false, reason: "unknown" };
	}
	const price = nextRelicPrice(state, id);
	if (price === undefined) {
		return { ok: false, reason: "maxed" };
	}
	// Written so that NaN tokens can never pay.
	if (!(tokens >= price) || tokens === math.huge) {
		return { ok: false, reason: "not-enough-tokens" };
	}
	return { ok: true, id, level: relicLevel(state, id) + 1, tokens: tokens - price };
}

/** Applies a purchase made by `tryBuyRelic` on the same state. The first relic starts working at once. */
export function applyBuyRelic(state: RelicState, purchase: RelicPurchase): void {
	if (!purchase.ok || purchase.level !== relicLevel(state, purchase.id) + 1) {
		return;
	}
	state.levels[purchase.id] = purchase.level;
	if (state.active === undefined) {
		state.active = purchase.id;
	}
}

/**
 * Switches the working relic, or none. `inFight` (in the arena or a raid) refuses: otherwise a player would carry the
 * beacon into the fight and swap to "second wind" just before a hit.
 */
export function chooseRelic(state: RelicState, id: unknown, inFight: boolean): boolean {
	if (inFight) {
		return false;
	}
	if (id === undefined) {
		const changed = state.active !== undefined;
		state.active = undefined;
		return changed;
	}
	if (!isRelicId(id) || relicLevel(state, id) < 1 || state.active === id) {
		return false;
	}
	state.active = id;
	return true;
}

export function activeRelic(state: RelicState): ActiveRelic | undefined {
	const id = state.active;
	if (!isRelicId(id)) {
		return undefined;
	}
	const level = relicLevel(state, id);
	return level < 1 ? undefined : { id, level };
}

/** The share of health to leave after a fatal blow, or undefined if this relic does not save (or already did). */
export function secondWind(relic: ActiveRelic | undefined, usedThisRun: boolean): number | undefined {
	if (relic === undefined || relic.id !== "second_wind" || usedThisRun) {
		return undefined;
	}
	return SECOND_WIND_HEALTH[relic.level - 1];
}

/** For the `hit`-th landed hit of a run (counted from 1): the damage that jumps to a second enemy, 0 for none. */
export function thunderDamage(relic: ActiveRelic | undefined, hit: number, damage: number): number {
	if (relic === undefined || relic.id !== "thunder_echo") {
		return 0;
	}
	const every = THUNDER_EVERY[relic.level - 1];
	if (every === undefined || !(hit >= 1) || hit % every !== 0 || !(damage > 0) || damage === math.huge) {
		return 0;
	}
	return math.floor(damage * THUNDER_DAMAGE_SHARE);
}

/** Damage reduction from the beacons in reach: the best one only. `nearby` holds the active relics of those players. */
export function beaconReduction(nearby: ReadonlyArray<ActiveRelic | undefined>): number {
	let best = 0;
	for (const relic of nearby) {
		if (relic !== undefined && relic.id === "party_beacon") {
			best = math.max(best, BEACON_REDUCTION[relic.level - 1] ?? 0);
		}
	}
	return best;
}

/** Forces saved relic data into shape; unknown ids are kept, so a newer server's relic is not lost. */
export function repairRelics(raw: unknown): RelicState {
	const state = newRelicState();
	if (!typeIs(raw, "table")) {
		return state;
	}
	const saved = raw as { levels?: unknown; active?: unknown };
	if (typeIs(saved.levels, "table")) {
		let kept = 0;
		for (const [id, value] of pairs(saved.levels as { [key: string]: unknown })) {
			const level = levelValue(value);
			if (typeIs(id, "string") && id.size() <= 64 && level > 0 && kept < MAX_SAVED_RELICS) {
				state.levels[id] = level;
				kept += 1;
			}
		}
	}
	if (typeIs(saved.active, "string") && state.levels[saved.active] !== undefined) {
		state.active = saved.active;
	}
	return state;
}

/** Far above the number of relics; only stops a broken save from growing without end. */
const MAX_SAVED_RELICS = 100;
