// Samples a code-driven pose (config/combat-poses.ts) at a moment. Pure maths, so it is tested without Studio.
import { JOINT_NAMES, JointName, PoseEase, PoseSpec, Rotation } from "shared/config/animation/combat-poses";

const ZERO: Rotation = [0, 0, 0];
// Gentle overshoot: the classic 1.70158 pushed every strike key ~10% past its angle, which read as a jerk.
const BACK_OVERSHOOT = 0.9;
/** How much of the stop-at-each-key deceleration is kept (0 = straight line, 1 = full ease-out). Less = flows through keys. */
const EASE_AMOUNT = 0.5;

/** Eases from 0 to 1 and decelerates into the target ("Out"), so a strike snaps and then settles. */
export function easeOut(style: PoseEase, alpha: number): number {
	const a = math.clamp(alpha, 0, 1);
	// Each segment of a move eases separately, so a full ease-out stops the limb at every key (stop-and-go). Mixing in a
	// straight line keeps some speed through the keys and makes the joints flow.
	if (style === "Quad") {
		return a + (1 - (1 - a) * (1 - a) - a) * EASE_AMOUNT;
	}
	if (style === "Sine") {
		return a + (math.sin((a * math.pi) / 2) - a) * EASE_AMOUNT;
	}
	if (style === "Back") {
		const c3 = BACK_OVERSHOOT + 1;
		return 1 + c3 * math.pow(a - 1, 3) + BACK_OVERSHOOT * math.pow(a - 1, 2);
	}
	return a;
}

export interface JointRotation {
	readonly name: JointName;
	readonly rotation: Rotation;
}

function lerp(from: Rotation, to: Rotation, alpha: number): Rotation {
	return [
		from[0] + (to[0] - from[0]) * alpha,
		from[1] + (to[1] - from[1]) * alpha,
		from[2] + (to[2] - from[2]) * alpha,
	];
}

/** The forward carry of the whole body (studs) `time` seconds into the move, eased like the joints. 0 for a bad time. */
export function sampleShift(spec: PoseSpec, time: number): number {
	const keys = spec.keys;
	if (keys.size() === 0 || time !== time) {
		return 0;
	}
	const at = math.clamp(time, 0, spec.totalSeconds);
	let nextIndex = keys.findIndex((candidate) => candidate.t >= at);
	if (nextIndex === -1) {
		nextIndex = keys.size() - 1;
	}
	const after = keys[nextIndex];
	const before = nextIndex === 0 ? after : keys[nextIndex - 1];
	const span = after.t - before.t;
	const alpha = nextIndex === 0 || span <= 0 ? 1 : easeOut(after.ease, (at - before.t) / span);
	const from = before.shift ?? 0;
	return from + ((after.shift ?? 0) - from) * alpha;
}

/** The rotation of every joint the move touches, `time` seconds into it. A time outside the move holds its ends. */
export function samplePose(spec: PoseSpec, time: number): ReadonlyArray<JointRotation> {
	const keys = spec.keys;
	if (keys.size() === 0 || time !== time) {
		return [];
	}
	const at = math.clamp(time, 0, spec.totalSeconds);
	let nextIndex = keys.findIndex((candidate) => candidate.t >= at);
	if (nextIndex === -1) {
		nextIndex = keys.size() - 1;
	}
	const after = keys[nextIndex];
	const before = nextIndex === 0 ? after : keys[nextIndex - 1];
	const span = after.t - before.t;
	const alpha = nextIndex === 0 || span <= 0 ? 1 : easeOut(after.ease, (at - before.t) / span);
	const result: JointRotation[] = [];
	for (const name of JOINT_NAMES) {
		const from = before.joints[name];
		const to = after.joints[name];
		if (from === undefined && to === undefined) {
			continue;
		}
		result.push({ name, rotation: lerp(from ?? ZERO, to ?? ZERO, alpha) });
	}
	return result;
}
