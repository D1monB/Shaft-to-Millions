// Numbers of the PvP arena rules (docs/briefs/pvp-arena-plan.md, decision 130). Starting points for a Play test and a
// balance pass, not measured values. Times are seconds, distances studs.

/** After arriving a player cannot be hit this long; the first blow they throw ends it at once. */
export const SPAWN_PROTECTION_SECONDS = 5;
/** A blow given or taken in the last this-many seconds means "in a fight": leaving then counts as a death. */
export const IN_COMBAT_SECONDS = 15;

/** A killer and a victim pair can make one thing drop only this often (against a second account feeding a main). */
export const PAIR_DROP_COOLDOWN_SECONDS = 600;
/** A victim must have been in the arena this long before a death can make a thing drop. */
export const MIN_VICTIM_SECONDS = 120;
/** A picker must have been in the arena this long before they may pick a thing up. */
export const MIN_PICKER_SECONDS = 120;
/** Accounts younger than this many days neither drop nor pick up things. */
export const MIN_ACCOUNT_AGE_DAYS = 7;
/** The most things one victim can drop, and the most one player can pick up, in an hour. */
export const MAX_DROPS_PER_HOUR = 6;
export const MAX_PICKUPS_PER_HOUR = 12;

/** A dropped thing nobody picks up goes back to its owner after this long. */
export const DROP_LIFETIME_SECONDS = 60;
/** The most things that can wait to go back to their owner (the profile's return box). */
export const MAX_PENDING_DROPS = 20;
/** Pick-up reach, checked on the server against the server position. */
export const PICKUP_RANGE = 10;

/** Damage between players is the weapon's damage times this, and a single blow never takes more than the share below of the victim's health. */
export const PVP_DAMAGE_SCALE = 0.35;
export const PVP_MAX_HIT_SHARE = 0.4;

/** The arena loot bag holds at most this much of each kind; it is fungible loot only, never a random item. */
export const LOOT_BAG_MAX_MONEY = 50000;
export const LOOT_BAG_MAX_ESSENCE = 200;
export const LOOT_BAG_MAX_ORE = 500;
