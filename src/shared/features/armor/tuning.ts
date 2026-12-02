// Balance of armor: limits and what monsters drop.
import type { EnemyId } from "shared/config/combat/enemies";

/** Health of a character without armor. */
export const BASE_MAX_HEALTH = 100;
/** Armor never blocks more than this share of damage, so nobody becomes untouchable. */
export const DEFENSE_CAP = 0.35;
/** Pieces a player can keep. A drop that does not fit is sold at once. */
export const ARMOR_LIMIT = 40;

/** Chance that a defeated monster drops a piece for one player who earned it. Bosses always drop. */
export const DROP_CHANCE: { readonly [K in EnemyId]: number } = {
	crawler: 0.03,
	spitter: 0.05,
	brute: 0.08,
	golem: 1,
	crystal_tyrant: 1,
	ember_colossus: 1,
	brood_mother: 1,
	goblin_digger: 0.03,
	goblin_slinger: 0.05,
	goblin_bomber: 0.05,
	mud_slime: 0.03,
	coal_slime: 0.03,
	copper_slime: 0.08,
	skeleton_shoveler: 0.03,
	skeleton_shieldbearer: 0.08,
	skeleton_lamplighter: 0.08,
	cave_bat: 0.03,
	screech_bat: 0.05,
	ember_bat: 0.08,
	cart_mimic: 0.08,
	crate_mimic: 0.03,
	ore_mimic: 0.08,
	mole_foreman: 0.3,
	goblin_king: 1,
};
/** A mutated monster is tougher, so its drop chance is multiplied by this. */
export const MUTATED_DROP_FACTOR = 2;

export interface SetWeights {
	readonly fromWave: number;
	/** One weight per armor set, in level order. */
	readonly weights: ReadonlyArray<number>;
}

/** The further the wave, the better the set. In rising `fromWave` order; the first row starts at wave 1. */
export const DROP_SETS: ReadonlyArray<SetWeights> = [
	{ fromWave: 1, weights: [100, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
	{ fromWave: 6, weights: [60, 40, 0, 0, 0, 0, 0, 0, 0, 0] },
	{ fromWave: 11, weights: [15, 60, 25, 0, 0, 0, 0, 0, 0, 0] },
	{ fromWave: 21, weights: [0, 35, 50, 15, 0, 0, 0, 0, 0, 0] },
	{ fromWave: 31, weights: [0, 10, 45, 35, 10, 0, 0, 0, 0, 0] },
	{ fromWave: 41, weights: [0, 0, 20, 40, 30, 10, 0, 0, 0, 0] },
	{ fromWave: 51, weights: [0, 0, 5, 25, 35, 25, 10, 0, 0, 0] },
	{ fromWave: 61, weights: [0, 0, 0, 10, 25, 30, 25, 10, 0, 0] },
	{ fromWave: 71, weights: [0, 0, 0, 0, 10, 25, 30, 25, 10, 0] },
	{ fromWave: 81, weights: [0, 0, 0, 0, 0, 10, 25, 30, 25, 10] },
];

/** The market shows a new stock this often. */
export const MARKET_SECONDS = 1_800;
export const MARKET_OFFERS = 6;
/** A market price is the resale value times this, so buying to sell back always loses most of the money. */
export const MARKET_PRICE_FACTOR = 8;
/** How often each set shows up in the market, in level order. */
export const MARKET_SET_WEIGHTS: ReadonlyArray<number> = [20, 18, 16, 13, 11, 9, 6, 4, 2, 1];
/** Legendary pieces are loot only: the market never sells one. */
export const MARKET_RARITY_WEIGHTS: ReadonlyArray<number> = [50, 30, 15, 5, 0];
/**
 * The arena record needed to buy each set. Money can be bought for Robux, so it alone must not hand a new player
 * the best armor.
 */
export const MARKET_SET_WAVES: ReadonlyArray<number> = [0, 5, 10, 20, 30, 40, 50, 60, 70, 80];

/** One weight per rarity, in the order of ARMOR_RARITIES. */
export const DROP_RARITY_WEIGHTS: ReadonlyArray<number> = [60, 25, 10, 4, 1];
export const BOSS_RARITY_WEIGHTS: ReadonlyArray<number> = [30, 35, 22, 10, 3];
