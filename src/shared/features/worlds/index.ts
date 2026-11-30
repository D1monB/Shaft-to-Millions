// worlds feature (shared): world and zone gates and the next goal below ground.
// CONTENT PACK: not used by the game yet (decision 078). Public API of this feature.
export {
	checkWorld,
	checkZone,
	findWorld,
	findZone,
	isWorldOpen,
	isZoneOpen,
	nextWorldGoal,
	worldOfMaterial,
	zonesForOldLayer,
} from "./worlds";
export type { GateCheck, WorldGoal, WorldSnapshot } from "./worlds";
