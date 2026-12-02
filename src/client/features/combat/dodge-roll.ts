// The dodge roll: a quick forward somersault done in code (decision 124). The whole body turns about its side axis once,
// by writing the character's root joint (LowerTorso "Root") after the Animator, the same way pose-player.ts writes the
// arms and legs. It lasts exactly as long as the dash, then the joint is put back. Visual only: the dash itself (how
// far, how long, who may hit you) is decided elsewhere and is not touched here.
import { RunService, Workspace } from "@rbxts/services";

/**
 * Which way "forward" is for the somersault: -1 turns the head forward and down, +1 the other way. If the flip goes
 * backwards in Studio, change this one sign.
 */
const ROLL_DIRECTION = -1;
/** How far the body sinks in the middle of the roll (studs): the tuck. */
const TUCK_DEPTH = 0.7;

interface Active {
	readonly joint: Motor6D | AnimationConstraint;
	readonly humanoid: Humanoid;
	readonly autoRotate: boolean;
	set: CFrame;
	base: CFrame;
}

let active: Active | undefined;
let connection: RBXScriptConnection | undefined;

/** Puts the root joint and the turning of the character back at once. Safe to call when no roll is playing. */
export function stopRoll(): void {
	connection?.Disconnect();
	connection = undefined;
	if (active !== undefined) {
		if (active.joint.Transform === active.set) {
			active.joint.Transform = active.base;
		}
		active.humanoid.AutoRotate = active.autoRotate;
	}
	active = undefined;
}

/** Plays the roll over `seconds`. False when the character has no root joint (the caller then uses its plain dash pose). */
export function playRoll(character: Model, humanoid: Humanoid, seconds: number): boolean {
	stopRoll();
	const joint = character.FindFirstChild("LowerTorso")?.FindFirstChild("Root");
	if (joint === undefined || !(joint.IsA("Motor6D") || joint.IsA("AnimationConstraint")) || !(seconds > 0)) {
		return false;
	}
	const move: Active = {
		joint,
		humanoid,
		autoRotate: humanoid.AutoRotate,
		set: joint.Transform,
		base: joint.Transform,
	};
	active = move;
	// The character must not steer itself out of the roll.
	humanoid.AutoRotate = false;
	const startedAt = os.clock();
	connection = RunService.PreSimulation.Connect(() => {
		const progress = (os.clock() - startedAt) / seconds;
		if (progress >= 1 || !character.IsDescendantOf(Workspace) || humanoid.Health <= 0) {
			stopRoll();
			return;
		}
		// What the Animator wrote this frame is the pose underneath; our own last write is not.
		if (joint.Transform !== move.set) {
			move.base = joint.Transform;
		}
		// Smooth start and finish of the turn, so the flip is sharp in the middle and lands softly.
		const turn = (1 - math.cos(math.pi * progress)) / 2;
		const tuck = math.sin(math.pi * progress) * TUCK_DEPTH;
		const target = move.base
			.mul(new CFrame(0, -tuck, 0))
			.mul(CFrame.Angles(ROLL_DIRECTION * 2 * math.pi * turn, 0, 0));
		joint.Transform = target;
		move.set = target;
	});
	return true;
}
