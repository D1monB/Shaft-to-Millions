// settings feature (client): player preferences in the "More" menu (sound, fewer effects).
// Public API of this feature. Other code imports only from this file.
export { startSoundController } from "./sound-controller";
export {
	isLessEffects,
	pulseWeapon,
	setBladePassing,
	startEffectsController,
	weaponGlowTint,
} from "./effects-controller";
