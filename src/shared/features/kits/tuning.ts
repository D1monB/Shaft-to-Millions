// Limits of kits (docs/briefs/pvp-arena-plan.md). A kit is only a saved choice, so these limits just keep a save small.

/** The most things a player may put at risk in the PvP arena (decision 130). */
export const KIT_MAX_RISK = 3;
/** Armor pieces and pets/auras a kit may name. Far above what can be worn, so a real choice always fits. */
export const KIT_MAX_ARMOR = 12;
export const KIT_MAX_ITEMS = 12;
/** Longest id kept in a kit; a longer one is a broken save. */
export const KIT_MAX_ID_LENGTH = 64;
