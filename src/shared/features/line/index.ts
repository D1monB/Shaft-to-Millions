// line feature (shared): the tycoon production line on the player's plot (decisions 027).
// Public API of this feature. Other code imports only from this file.
export {
	advanceLine,
	advanceOffline,
	applyBuyLineMachine,
	applyLineUpgrade,
	BELT_TRACK_FIELD,
	beltSpeed,
	beltTrackLevels,
	beltTrackNow,
	hopperCapacity,
	depositOre,
	intakeRoom,
	isLineIdle,
	itemValue,
	lineIncome,
	MAX_LINE_MOVES,
	machineAction,
	newLineState,
	nextLineMachine,
	nextBeltLevel,
	nextLineUpgrade,
	tryBeltUpgrade,
	tryBuyLineMachine,
	tryLineUpgrade,
	upgradeValue,
	moveBagToBelt,
} from "./line";
export type {
	BeltUpgradeResult,
	BuyLineMachineResult,
	LineMachineState,
	LineMove,
	LineState,
	LineTickResult,
	LineUpgradeResult,
	MachineAction,
	NextLineUpgrade,
	OreValueOf,
	RandomFn,
} from "./line";
export {
	BELT_PATH_VALUE,
	ITEM_TEMPLATES_FOLDER,
	LABEL_HEIGHT_ATTRIBUTE,
	LINE_DISTANCE,
	LINE_FLOW_REMOTE,
	BELT_POINT_TAG,
	UPGRADE_BELT_REMOTE,
	UPGRADE_LINE_MACHINE_REMOTE,
	UPGRADE_POINT_TAG,
	SEND_UP_REMOTE,
} from "./network";
export { formatUpgradeValue, machineGauge, machineLevel, upgradeRows } from "./line-view";
export type { GaugeStatus, MachineGauge, UpgradeRow } from "./line-view";
export { gapAround, splitStretch } from "./belt/belt-gap";
export type { Span } from "./belt/belt-gap";
export type { BeltPiece } from "./belt/belt-path";
export {
	chainPoints,
	cornerPiece,
	nearestIndex,
	orderPieces,
	parseBeltPath,
	pathBetween,
	routeFor,
	straightPiece,
} from "./belt/belt-path";
export type { BeltRoute, StoredBeltPath, Vec3 } from "./belt/belt-path";
