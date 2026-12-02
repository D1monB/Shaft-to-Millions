// The walk-speed cap (so fast shoes do not flap the arms) and the run look: while the character moves fast on the ground, a small code pose (config/run-style.ts) is blended over
// Roblox's walk animation: a forward lean, bent arms and knees. Visual only, nothing here touches movement or the server.
// Writes joint Transforms after the Animator, like pose-player.ts; it stands down while a fight or pickaxe move plays.
import { Players, RunService } from "@rbxts/services";
import { JOINT_NAMES, JointName, POSE_SIGNS, POSE_STRENGTH } from "shared/config/animation/combat-poses";
import {
	RUN_FADE_PER_SECOND,
	RUN_FULL_SPEED,
	RUN_LOOK_ON,
	RUN_MIN_SPEED,
	RUN_OFFSETS,
} from "shared/config/animation/run-style";
import { capPlaybackSpeed, runBlend } from "shared/features/combat";
import { ANIMATE_CONTAINER, WALK_ANIMATION_MAX_SPEED } from "shared/config/animation/locomotion";
import { isLessEffects } from "client/features/settings";
import { isPoseActive } from "./pose-player";

type Joint = Motor6D | AnimationConstraint;

const player = Players.LocalPlayer;
let weight = 0;
let joints = new Map<JointName, Joint>();
let owner: Model | undefined;
/** What we wrote last and the pose underneath it, to tell our write from the Animator's. */
const written = new Map<Joint, { set: CFrame; base: CFrame }>();

function collect(character: Model): void {
	joints = new Map();
	written.clear();
	owner = character;
	for (const descendant of character.GetDescendants()) {
		if (descendant.IsA("Motor6D") || descendant.IsA("AnimationConstraint")) {
			const name = JOINT_NAMES.find((candidate) => candidate === descendant.Name);
			if (name !== undefined && !joints.has(name)) {
				joints.set(name, descendant);
			}
		}
	}
}

function groundSpeed(character: Model): number {
	const root = character.FindFirstChild("HumanoidRootPart");
	const humanoid = character.FindFirstChildOfClass("Humanoid");
	if (root === undefined || !root.IsA("BasePart") || humanoid === undefined) {
		return 0;
	}
	if (humanoid.FloorMaterial === Enum.Material.Air || humanoid.MoveDirection.Magnitude < 0.1) {
		return 0;
	}
	const velocity = root.AssemblyLinearVelocity;
	return new Vector3(velocity.X, 0, velocity.Z).Magnitude;
}

function step(dt: number): void {
	const character = player.Character;
	if (character === undefined || !character.IsDescendantOf(game.Workspace)) {
		return;
	}
	if (owner !== character) {
		collect(character);
	}
	const paused = !RUN_LOOK_ON || isPoseActive() || isLessEffects();
	const target = paused ? 0 : runBlend(groundSpeed(character), RUN_MIN_SPEED, RUN_FULL_SPEED);
	const move = math.min(1, RUN_FADE_PER_SECOND * dt);
	weight += math.clamp(target - weight, -move, move);
	if (weight <= 0.001 && target === 0) {
		// Fully faded: leave the joints to the Animator (a pose or the walk) and forget what we wrote.
		weight = 0;
		written.clear();
		return;
	}
	const turn = math.rad(POSE_STRENGTH);
	for (const [name, rotation] of pairs(RUN_OFFSETS)) {
		const joint = joints.get(name);
		if (joint === undefined || rotation === undefined) {
			continue;
		}
		const current = joint.Transform;
		let record = written.get(joint);
		if (record === undefined || current !== record.set) {
			record = { set: current, base: current };
			written.set(joint, record);
		}
		const [sx, sy, sz] = POSE_SIGNS[name];
		const full = record.base.mul(
			CFrame.Angles(
				rotation[0] * sx * turn * weight,
				rotation[1] * sy * turn * weight,
				rotation[2] * sz * turn * weight,
			),
		);
		joint.Transform = full;
		record.set = full;
	}
}

export function startRunLayer(): void {
	RunService.PreSimulation.Connect((dt) => {
		// pcall: a failure in a visual must never stop the game loop (CLAUDE.md pitfalls).
		pcall(step, dt);
		pcall(capWalkAnimation);
	});
}

/** Keeps the walk and run clips from playing faster than WALK_ANIMATION_MAX_SPEED, whatever the character's speed. */
function capWalkAnimation(): void {
	const humanoid = player.Character?.FindFirstChildOfClass("Humanoid");
	const animator = humanoid?.FindFirstChildOfClass("Animator");
	if (animator === undefined) {
		return;
	}
	for (const track of animator.GetPlayingAnimationTracks()) {
		const container = track.Animation?.Parent?.Name;
		if (container !== ANIMATE_CONTAINER.walk && container !== ANIMATE_CONTAINER.run) {
			continue;
		}
		const capped = capPlaybackSpeed(track.Speed, WALK_ANIMATION_MAX_SPEED);
		if (capped !== track.Speed) {
			track.AdjustSpeed(capped);
		}
	}
}
