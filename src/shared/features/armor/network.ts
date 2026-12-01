/** Client -> server: (uid). Wears an owned piece. Refused in the middle of an arena wave. */
export const EQUIP_ARMOR_REMOTE = "EquipArmor";
/** Client -> server: (uid). Takes a worn piece off. Refused in the middle of an arena wave. */
export const UNEQUIP_ARMOR_REMOTE = "UnequipArmor";
/** Client -> server: (rotation, offer index). Buys that offer of the market stock the player is looking at. */
export const BUY_ARMOR_REMOTE = "BuyArmor";
/** Client -> server: (uid). Sells a spare piece; the server works out the price. */
export const SELL_ARMOR_REMOTE = "SellArmor";
