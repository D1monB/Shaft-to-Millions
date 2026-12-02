// mining feature (shared): tool tiers, hits per node, swing cooldown, node respawn and ore yield.
// Pure logic, unit tested. The server feature applies it; the client only shows effects.
// Public API of this feature. Other code imports only from this file.
export {
	MiningSession,
	canMineTier,
	geodeReward,
	getPickaxe,
	hitsRequired,
	rollCrystals,
	scaleYield,
	treasureReward,
	veinYield,
} from "./mining";
export type { GeodeReward, HitResult, TreasureReward } from "./mining";
export { MINE_HIT_REMOTE, MINE_PROGRESS_REMOTE, NODE_BROKEN_REMOTE } from "./network";
export {
	CLICK_DISTANCE,
	MAX_MINING_DISTANCE,
	ORE_FILL_FRACTION,
	ORE_SHUFFLE_CLEAR_RADIUS,
	ORE_SHUFFLE_FRACTION,
	ORE_SHUFFLE_SECONDS,
	PORTAL_ORE_RADIUS,
	CRIT_CHANCE,
	GEODE_BOOST_SECONDS,
	GEODE_CHANCE,
	CRIT_MULTIPLIER,
	ORE_RUSH_EVERY_SECONDS,
	ORE_RUSH_RICH_SHARE,
	ORE_RUSH_SECONDS,
	RICH_ORE_CHANCE,
	RICH_YIELD_MULTIPLIER,
	TREASURE_EVERY_SECONDS,
} from "./tuning";
export { activeCount, pickRandom } from "./ore/ore-generation";
export { oreForSpawn, tierOf } from "./ore/ore-spawns";
export { parseHitRequest } from "./hits/hit-request";
export type { HitRequest } from "./hits/hit-request";
export { pickAutoTarget } from "./hits/auto-target";
export type { AutoCandidate } from "./hits/auto-target";
/** Set by the client on a block mined out for this player, so auto mining skips it until it returns. */
export const LOCAL_DEPLETED_ATTRIBUTE = "LocalDepleted";
