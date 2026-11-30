// movement feature (server): applies walk speed from shoes and auras and checks character movement.
// Public API of this feature. Other code imports only from this file.
export {
	holdCharacter,
	lastHonestPosition,
	onHonestSample,
	teleportCharacter,
	setSpeedBonusProvider,
	setSpeedPenaltyProvider,
	startMovementService,
} from "./movement-service";
