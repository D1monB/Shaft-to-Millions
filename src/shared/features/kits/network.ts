// Remotes of kits (docs/briefs/pvp-arena-plan.md). The client only names a place; the server does the rest.

/** Client -> server: (place). Saves what the player wears now as the kit of that place. */
export const KIT_SAVE_REMOTE = "KitSave";
/** Client -> server: (place). Puts the saved kit of that place on. */
export const KIT_APPLY_REMOTE = "KitApply";
/** Client -> server: (place, riskKey, on). Puts one thing of the PvP kit at risk, or takes it off. */
export const KIT_RISK_REMOTE = "KitRisk";
