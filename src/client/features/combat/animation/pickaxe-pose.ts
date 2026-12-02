// The pickaxe chop in the mine: the same code-driven pose system as the fights (decision 119), so mining and fighting
// look like one game. Visual only; the server decides every hit.
import { PICKAXE_POSE } from "shared/config/animation/combat-poses";
import { playPose } from "./pose-player";

/** `seconds` is the pickaxe's swing time, so a faster pickaxe chops faster. */
export function playPickaxePose(character: Model, seconds: number): void {
	if (seconds > 0 && seconds < 5) {
		playPose(character, PICKAXE_POSE, seconds);
	}
}
