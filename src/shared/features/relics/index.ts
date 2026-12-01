// relics feature (shared): raid relics (decision 107). Pure logic, not wired yet.
// Public API of this feature. Other code imports only from this file.
export {
	activeRelic,
	applyBuyRelic,
	beaconReduction,
	chooseRelic,
	isRelicId,
	newRelicState,
	nextRelicPrice,
	relicLevel,
	repairRelics,
	secondWind,
	thunderDamage,
	tryBuyRelic,
} from "./relics";
export type { ActiveRelic, RelicPurchase, RelicState } from "./relics";
