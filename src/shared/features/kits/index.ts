// kits feature (shared): the player's saved choice of what to carry to the mine, the PvE arena and the PvP arena.
// Pure logic (docs/briefs/pvp-arena-plan.md). Public API of this feature. Other code imports only from this file.
export {
	KIT_PLACES,
	isKitPlace,
	isRiskKind,
	newKit,
	newKitState,
	ownedPart,
	parseRiskKey,
	repairKit,
	repairKits,
	riskKey,
	setRisk,
} from "./kits";
export type { Kit, KitPlace, KitState, Owned, RiskKind, RiskResult } from "./kits";
export { applyKit, captureKit, ownedOf, saveKit } from "./apply";
export type { ApplyReport, KitSubject } from "./apply";
export { KIT_MAX_ARMOR, KIT_MAX_ITEMS, KIT_MAX_RISK } from "./tuning";
export { KIT_APPLY_REMOTE, KIT_RISK_REMOTE, KIT_SAVE_REMOTE } from "./network";
