// Plays a code-driven pose (config/combat-poses.ts) on a character: every frame the joints are turned by the sampled
// offsets on top of whatever the character's own animations do. R15 joints are AnimationConstraints (older rigs: Motor6D);
// both expose `Transform`, which the Animator rewrites each frame, so the offset is applied after it, in PreSimulation.
import { setBladePassing } from "client/features/settings";
import { RunService, Workspace } from "@rbxts/services";
import { JOINT_NAMES, JointName, POSE_SIGNS, POSE_STRENGTH, PoseSpec } from "shared/config/animation/combat-poses";
import { samplePose, sampleShift } from "shared/features/combat";

type Joint = Motor6D | AnimationConstraint;

/** The pose fades in over this long, so the body does not snap from its walk or idle into the wind-up. */
const FADE_IN_SECONDS = 0.06;

interface Active {
	readonly character: Model;
	readonly spec: PoseSpec;
	/** Moves later when the move is frozen (hit stop), so the whole pose waits. */
	startedAt: number;
	/** How much longer or shorter than the data the move lasts (a faster swing plays the same pose faster). */
	readonly stretch: number;
	readonly joints: Map<JointName, Joint>;
	/** LowerTorso's root joint: the body slides forward on it for a lunge (visual only). */
	readonly root?: Joint;
}

/** What we wrote last and the pose underneath it, per joint: tells our own write from the Animator's. */
interface Written {
	set: CFrame;
	base: CFrame;
}

let active: Active | undefined;
/** While the clock is before this the move is frozen (hit stop). */
let frozenUntil = 0;
let lastStepAt = 0;
let connection: RBXScriptConnection | undefined;
const written = new Map<Joint, Written>();

function findJoints(character: Model): Map<JointName, Joint> {
	const found = new Map<JointName, Joint>();
	for (const descendant of character.GetDescendants()) {
		if (!descendant.IsA("Motor6D") && !descendant.IsA("AnimationConstraint")) {
			continue;
		}
		const name = JOINT_NAMES.find((candidate) => candidate === descendant.Name);
		if (name !== undefined && !found.has(name)) {
			found.set(name, descendant);
		}
	}
	return found;
}

/** Puts every joint back to the pose it had underneath, then forgets the move. */
function finish(): void {
	setBladePassing(false);
	if (active !== undefined) {
		const joints: Joint[] = [];
		active.joints.forEach((joint) => joints.push(joint));
		if (active.root !== undefined) {
			joints.push(active.root);
		}
		for (const joint of joints) {
			const record = written.get(joint);
			if (record !== undefined && joint.Transform === record.set) {
				joint.Transform = record.base;
			}
			written.delete(joint);
		}
	}
	active = undefined;
	connection?.Disconnect();
	connection = undefined;
}

function step(): void {
	const move = active;
	if (move === undefined) {
		return;
	}
	const now = os.clock();
	// Frozen: the move's own clock stands still, but its pose is still written every frame.
	if (now < frozenUntil) {
		move.startedAt += now - lastStepAt;
	}
	lastStepAt = now;
	const elapsed = now - move.startedAt;
	const duration = move.spec.totalSeconds * move.stretch;
	if (elapsed >= duration || !move.character.IsDescendantOf(Workspace)) {
		finish();
		return;
	}
	const poseTime = elapsed / move.stretch;
	setBladePassing(
		move.spec.trailStart !== undefined && poseTime >= move.spec.trailStart && poseTime < move.spec.hitAt,
	);
	const weight = math.clamp(elapsed / FADE_IN_SECONDS, 0, 1);
	const sampled = samplePose(move.spec, elapsed / move.stretch);
	for (const [name, joint] of move.joints) {
		const sample = sampled.find((candidate) => candidate.name === name);
		const current = joint.Transform;
		let record = written.get(joint);
		// If the value is not what we wrote, the Animator rewrote it: that is the new pose underneath.
		if (record === undefined || current !== record.set) {
			record = { set: current, base: current };
			written.set(joint, record);
		}
		if (sample === undefined) {
			continue;
		}
		const [rx, ry, rz] = sample.rotation;
		const [sx, sy, sz] = POSE_SIGNS[name];
		const turn = math.rad(POSE_STRENGTH);
		const target = record.base.mul(CFrame.Angles(rx * sx * turn, ry * sy * turn, rz * sz * turn));
		const blended = record.base.Lerp(target, weight);
		joint.Transform = blended;
		record.set = blended;
	}
	if (move.root !== undefined) {
		const shift = sampleShift(move.spec, elapsed / move.stretch);
		const current = move.root.Transform;
		let record = written.get(move.root);
		if (record === undefined || current !== record.set) {
			record = { set: current, base: current };
			written.set(move.root, record);
		}
		const carried = record.base.mul(new CFrame(0, 0, -shift * weight));
		move.root.Transform = carried;
		record.set = carried;
	}
}

/** Plays `spec` on `character`, lasting `seconds` (the data's own length when omitted). A new move replaces the old one. */
export function playPose(character: Model, spec: PoseSpec, seconds?: number): void {
	finish();
	const joints = findJoints(character);
	if (joints.size() === 0) {
		return;
	}
	const stretch = seconds !== undefined && seconds > 0 ? seconds / spec.totalSeconds : 1;
	frozenUntil = 0;
	lastStepAt = os.clock();
	const rootCandidate = character.FindFirstChild("LowerTorso")?.FindFirstChild("Root");
	const root =
		rootCandidate !== undefined && (rootCandidate.IsA("Motor6D") || rootCandidate.IsA("AnimationConstraint"))
			? rootCandidate
			: undefined;
	active = { character, spec, startedAt: os.clock(), stretch, joints, root };
	connection = RunService.PreSimulation.Connect(step);
}

/** When (os.clock) the current move's blow connects, or undefined when no move is playing or it has already landed. */
export function hitMoment(): number | undefined {
	if (active === undefined) {
		return undefined;
	}
	const moment = active.startedAt + active.spec.hitAt * active.stretch;
	return moment >= os.clock() ? moment : undefined;
}

/** Holds the current move still for a moment: the hit stop. Its clock stops while the freeze lasts. */
export function freezePose(seconds: number): void {
	if (active !== undefined && seconds > 0 && seconds <= 1) {
		frozenUntil = math.max(frozenUntil, os.clock() + seconds);
	}
}

/** Stops the current move at once, e.g. when the fighter leaves the arena or dies. */
export function stopPose(): void {
	finish();
}

/** True while a move is playing; the run look steps aside then. */
export function isPoseActive(): boolean {
	return active !== undefined;
}
