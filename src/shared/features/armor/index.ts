// armor feature (shared): pieces, what they add up to, owning and wearing them, and monster drops.
// Public API of this feature. Other code imports only from this file.
export {
	armorSellValue,
	armorStats,
	damageThroughArmor,
	equipArmor,
	findArmorItem,
	findArmorPiece,
	isArmorEquipped,
	maxHealthFor,
	newArmorState,
	pieceStats,
	receiveArmor,
	sellArmor,
	unequipArmor,
} from "./armor";
export type {
	ArmorDrop,
	ArmorItem,
	ArmorPiece,
	ArmorState,
	ArmorStats,
	EquippedArmor,
	ReceiveArmorResult,
} from "./armor";
export { dropChance, rollArmorDrop } from "./drops";
export { armorBonuses, bonusFor, emptyBonus, wornPerSet } from "./set-bonus";
export type { BonusTotals } from "./set-bonus";
export { healthAfterArmor } from "./health";
export { repairArmor } from "./repair";
export { BUY_ARMOR_REMOTE, EQUIP_ARMOR_REMOTE, SELL_ARMOR_REMOTE, UNEQUIP_ARMOR_REMOTE } from "./network";
export { buyFromMarket, isOfferSold, marketRotationAt, marketSecondsLeft, marketStock } from "./market";
export type { MarketBuyResult, MarketBuyer, MarketOffer } from "./market";
export { ARMOR_LIMIT, BASE_MAX_HEALTH } from "./tuning";
