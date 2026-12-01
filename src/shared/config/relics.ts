// Raid relics (decision 107, wired with raids R1). Raid relics (docs/briefs/raids-and-arena.md, section 7): bought for raid
// tokens at fixed prices, never random and never for Robux or money. Only one is active at a time. These three work in
// fights; the ones that depend on the new map and the factory come later.

export type RelicId = "second_wind" | "thunder_echo" | "party_beacon";

export const RELIC_IDS: ReadonlyArray<RelicId> = ["second_wind", "thunder_echo", "party_beacon"];

export const MAX_RELIC_LEVEL = 3;

export interface RelicDef {
	/** Raid tokens for levels 1, 2 and 3. */
	readonly prices: ReadonlyArray<number>;
}

export const RELICS: { readonly [K in RelicId]: RelicDef } = {
	second_wind: { prices: [60, 180, 360] },
	thunder_echo: { prices: [60, 180, 360] },
	party_beacon: { prices: [60, 150, 300] },
};

/** "Second wind": the share of health a player is left with after the blow that would have defeated them. */
export const SECOND_WIND_HEALTH: ReadonlyArray<number> = [0.2, 0.3, 0.4];

/** "Thunder echo": every N-th hit also jumps to one nearby enemy ... */
export const THUNDER_EVERY: ReadonlyArray<number> = [8, 6, 4];
/** ... for this share of the hit's damage ... */
export const THUNDER_DAMAGE_SHARE = 0.6;
/** ... if it stands this close, in studs. */
export const THUNDER_REACH = 14;

/** "Party beacon": the share of damage taken away from allies near its owner. Several beacons do not add up. */
export const BEACON_REDUCTION: ReadonlyArray<number> = [0.05, 0.08, 0.12];
export const BEACON_REACH = 20;
