// pvp feature (shared): pure rules of the PvP arena - who may hit whom, what drops, who may pick it up, the loot bag.
// docs/briefs/pvp-arena-plan.md, decision 130. Public API of this feature. Other code imports only from this file.
export { chooseDrop, dropCheck, hitCheck, inCombat, pickupCheck, playerDamage, protectionAfterAttack } from "./rules";
export type { Combatant, DropContext, DropRefusal, HitRefusal, PickupContext, PickupRefusal } from "./rules";
export {
	claimDrop,
	completeClaim,
	expiredDrops,
	releaseClaim,
	releaseStaleClaims,
	returnToOwner,
	settlePending,
	startDrop,
} from "./drops";
export type { PendingDrop, Picker } from "./drops";
export { addLoot, bankBag, emptyBag, isBagEmpty, newLootBag } from "./loot-bag";
export type { LootBag } from "./loot-bag";
export {
	DROP_LIFETIME_SECONDS,
	IN_COMBAT_SECONDS,
	MAX_PENDING_DROPS,
	PICKUP_RANGE,
	SPAWN_PROTECTION_SECONDS,
} from "./tuning";
