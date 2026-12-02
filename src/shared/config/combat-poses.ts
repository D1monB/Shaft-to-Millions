// Code-driven poses for attacks and skills (decision 119). No Animation assets are needed: the client turns the R15 joints
// by these offsets, over the character's own animations. Pure data; the numbers were drafted by an AI animator and are
// meant to be tuned by looking at them in Studio. Rotations are degrees [rx, ry, rz] in each joint's own space, relative
// to its rest pose (0, 0, 0). A joint missing from a key rests (0, 0, 0) at that key.
import type { WeaponClassId } from "./weapons";

export const JOINT_NAMES = [
	"Waist",
	"Neck",
	"RightShoulder",
	"RightElbow",
	"RightWrist",
	"LeftShoulder",
	"LeftElbow",
	"LeftWrist",
	"RightHip",
	"RightKnee",
	"LeftHip",
	"LeftKnee",
] as const;

export type JointName = (typeof JOINT_NAMES)[number];
export type Rotation = readonly [number, number, number];
export type PoseEase = "Quad" | "Back" | "Sine" | "Linear";

export interface PoseKey {
	/** Seconds from the start of the move. */
	readonly t: number;
	/** How the joints travel TO this key from the previous one. */
	readonly ease: PoseEase;
	readonly joints: { readonly [K in JointName]?: Rotation };
}

export interface PoseSpec {
	readonly totalSeconds: number;
	/** The moment the blow connects; the hit stop, sparks and sound are meant to land here. */
	readonly hitAt: number;
	readonly keys: ReadonlyArray<PoseKey>;
}

/**
 * The ONE place to correct how the drafted angles turn the body. A joint's rotation axes follow its part in an R15
 * rig: X to the character's right, Y up, Z backward (Roblox faces -Z). A positive turn about X lifts a hanging limb
 * FORWARD and leans a torso BACK; a positive turn about Y turns toward the character's LEFT. The drafted numbers use
 * "negative X = forward, positive Y = right", so limbs flip X and every joint flips Y. If a joint still moves the wrong
 * way in Studio, flip the sign of that joint here (or all its angles at once), nothing else needs touching.
 */
export const POSE_SIGNS: { readonly [K in JointName]: Rotation } = {
	Waist: [1, -1, 1],
	Neck: [1, -1, 1],
	RightShoulder: [-1, -1, 1],
	RightElbow: [-1, -1, 1],
	RightWrist: [-1, -1, 1],
	LeftShoulder: [-1, -1, 1],
	LeftElbow: [-1, -1, 1],
	LeftWrist: [-1, -1, 1],
	RightHip: [-1, -1, 1],
	RightKnee: [-1, -1, 1],
	LeftHip: [-1, -1, 1],
	LeftKnee: [-1, -1, 1],
};

/** Every angle of every move is multiplied by this: 1 as drafted, above 1 for more exaggeration, 0 for none. */
export const POSE_STRENGTH = 1.3;

/** The pose that ends every move: everything back to rest. */
const rest = (t: number): PoseKey => ({ t, ease: "Sine", joints: {} });
const key = (t: number, ease: PoseEase, joints: PoseKey["joints"]): PoseKey => ({ t, ease, joints });

export interface ClassPoses {
	/** One per combo hit, in order. */
	readonly attacks: ReadonlyArray<PoseSpec>;
	/** By skill id. */
	readonly skills: { readonly [skillId: string]: PoseSpec | undefined };
}

const SWORD: ClassPoses = {
	attacks: [
		// 1: right-to-left sweeping slash
		{
			totalSeconds: 0.55,
			hitAt: 0.21,
			keys: [
				key(0, "Sine", {
					Waist: [-6, -18, 4],
					Neck: [4, 14, 0],
					RightShoulder: [18, -35, -25],
					RightElbow: [-42, 0, 0],
					RightWrist: [10, -15, 0],
					LeftShoulder: [-15, 20, 12],
					LeftElbow: [-35, 0, 0],
					RightHip: [-12, -8, 0],
					RightKnee: [18, 0, 0],
					LeftHip: [10, 6, 0],
					LeftKnee: [-14, 0, 0],
				}),
				key(0.14, "Quad", {
					Waist: [-14, -42, 10],
					Neck: [8, 28, -4],
					RightShoulder: [36, -65, -45],
					RightElbow: [-55, 0, -10],
					RightWrist: [18, -25, 0],
					LeftShoulder: [-24, 28, 18],
					LeftElbow: [-48, 0, 0],
					RightHip: [-20, -14, 0],
					RightKnee: [28, 0, 0],
					LeftHip: [16, 10, 0],
					LeftKnee: [-22, 0, 0],
				}),
				key(0.21, "Back", {
					Waist: [-22, 38, -14],
					Neck: [12, -22, 6],
					RightShoulder: [-28, 52, 22],
					RightElbow: [-14, 0, 8],
					RightWrist: [-12, 18, 0],
					LeftShoulder: [22, -25, -16],
					LeftElbow: [-22, 0, 0],
					RightHip: [14, 12, 0],
					RightKnee: [-18, 0, 0],
					LeftHip: [-28, -12, 0],
					LeftKnee: [34, 0, 0],
				}),
				key(0.27, "Linear", {
					Waist: [-24, 44, -16],
					Neck: [12, -26, 6],
					RightShoulder: [-34, 60, 26],
					RightElbow: [-10, 0, 10],
					RightWrist: [-14, 20, 0],
					LeftShoulder: [26, -28, -18],
					LeftElbow: [-20, 0, 0],
					RightHip: [16, 14, 0],
					RightKnee: [-20, 0, 0],
					LeftHip: [-30, -14, 0],
					LeftKnee: [36, 0, 0],
				}),
				rest(0.55),
			],
		},
		// 2: left-to-right rising slash
		{
			totalSeconds: 0.55,
			hitAt: 0.22,
			keys: [
				key(0, "Sine", {
					Waist: [-8, 22, -6],
					Neck: [5, -16, 4],
					RightShoulder: [-12, 30, 16],
					RightElbow: [-48, 0, 0],
					RightWrist: [-10, 15, 0],
					LeftShoulder: [18, -32, -18],
					LeftElbow: [-40, 0, 0],
					RightHip: [12, 8, 0],
					RightKnee: [-16, 0, 0],
					LeftHip: [-16, -8, 0],
					LeftKnee: [22, 0, 0],
				}),
				key(0.14, "Quad", {
					Waist: [-16, 46, -12],
					Neck: [9, -30, 6],
					RightShoulder: [-22, 54, 28],
					RightElbow: [-62, 0, 10],
					RightWrist: [-16, 24, 0],
					LeftShoulder: [30, -48, -26],
					LeftElbow: [-52, 0, 0],
					RightHip: [18, 14, 0],
					RightKnee: [-24, 0, 0],
					LeftHip: [-24, -14, 0],
					LeftKnee: [30, 0, 0],
				}),
				key(0.22, "Back", {
					Waist: [-20, -42, 14],
					Neck: [10, 26, -6],
					RightShoulder: [-42, -48, -24],
					RightElbow: [-16, 0, -8],
					RightWrist: [14, -20, 0],
					LeftShoulder: [-24, 34, 18],
					LeftElbow: [-24, 0, 0],
					RightHip: [-26, -14, 0],
					RightKnee: [32, 0, 0],
					LeftHip: [14, 12, 0],
					LeftKnee: [-18, 0, 0],
				}),
				key(0.28, "Linear", {
					Waist: [-22, -48, 16],
					Neck: [11, 30, -8],
					RightShoulder: [-48, -56, -28],
					RightElbow: [-12, 0, -10],
					RightWrist: [16, -22, 0],
					LeftShoulder: [-28, 38, 20],
					LeftElbow: [-20, 0, 0],
					RightHip: [-28, -16, 0],
					RightKnee: [34, 0, 0],
					LeftHip: [16, 14, 0],
					LeftKnee: [-20, 0, 0],
				}),
				rest(0.55),
			],
		},
		// 3: heavy overhead finisher
		{
			totalSeconds: 0.55,
			hitAt: 0.24,
			keys: [
				key(0, "Sine", {
					Waist: [10, 0, 0],
					Neck: [-10, 0, 0],
					RightShoulder: [-55, -12, -10],
					RightElbow: [-45, 0, 0],
					RightWrist: [12, 0, 0],
					LeftShoulder: [-50, 12, 10],
					LeftElbow: [-45, 0, 0],
					LeftWrist: [-12, 0, 0],
					RightHip: [-18, 0, 0],
					RightKnee: [26, 0, 0],
					LeftHip: [-18, 0, 0],
					LeftKnee: [26, 0, 0],
				}),
				key(0.16, "Quad", {
					Waist: [22, -10, 0],
					Neck: [-18, 8, 0],
					RightShoulder: [-115, -18, -14],
					RightElbow: [-32, 0, 0],
					RightWrist: [22, 0, 0],
					LeftShoulder: [-108, 16, 14],
					LeftElbow: [-32, 0, 0],
					LeftWrist: [-22, 0, 0],
					RightHip: [-28, -6, 0],
					RightKnee: [38, 0, 0],
					LeftHip: [14, 6, 0],
					LeftKnee: [-18, 0, 0],
				}),
				key(0.24, "Back", {
					Waist: [-38, 12, 0],
					Neck: [24, -10, 0],
					RightShoulder: [-24, -8, -8],
					RightElbow: [-12, 0, 0],
					RightWrist: [-20, 0, 0],
					LeftShoulder: [-22, 8, 8],
					LeftElbow: [-14, 0, 0],
					LeftWrist: [20, 0, 0],
					RightHip: [20, 6, 0],
					RightKnee: [-24, 0, 0],
					LeftHip: [-42, -6, 0],
					LeftKnee: [52, 0, 0],
				}),
				key(0.32, "Linear", {
					Waist: [-42, 14, 0],
					Neck: [26, -10, 0],
					RightShoulder: [-18, -8, -8],
					RightElbow: [-10, 0, 0],
					RightWrist: [-24, 0, 0],
					LeftShoulder: [-18, 8, 8],
					LeftElbow: [-12, 0, 0],
					LeftWrist: [24, 0, 0],
					RightHip: [22, 6, 0],
					RightKnee: [-26, 0, 0],
					LeftHip: [-44, -6, 0],
					LeftKnee: [54, 0, 0],
				}),
				rest(0.55),
			],
		},
	],
	skills: {
		// A 360 degree spinning cleave.
		whirl: {
			totalSeconds: 0.72,
			hitAt: 0.26,
			keys: [
				key(0, "Sine", {
					Waist: [-10, -45, 0],
					Neck: [6, 35, 0],
					RightShoulder: [0, -75, -65],
					RightElbow: [-25, 0, 0],
					LeftShoulder: [0, 55, 55],
					LeftElbow: [-35, 0, 0],
					RightHip: [-15, -15, 0],
					RightKnee: [22, 0, 0],
					LeftHip: [-15, 15, 0],
					LeftKnee: [22, 0, 0],
				}),
				key(0.16, "Quad", {
					Waist: [-14, -95, -6],
					Neck: [8, 70, 0],
					RightShoulder: [-10, -90, -80],
					RightElbow: [-15, 0, 0],
					LeftShoulder: [-10, 75, 70],
					LeftElbow: [-25, 0, 0],
					RightHip: [-20, -20, 0],
					RightKnee: [28, 0, 0],
					LeftHip: [-20, 20, 0],
					LeftKnee: [28, 0, 0],
				}),
				key(0.26, "Linear", {
					Waist: [-16, 45, 6],
					Neck: [8, -30, 0],
					RightShoulder: [-12, -90, -85],
					RightElbow: [-10, 0, 0],
					LeftShoulder: [-12, 75, 75],
					LeftElbow: [-20, 0, 0],
					RightHip: [-22, 12, 0],
					RightKnee: [30, 0, 0],
					LeftHip: [-22, -12, 0],
					LeftKnee: [30, 0, 0],
				}),
				key(0.42, "Back", {
					Waist: [-18, 165, 8],
					Neck: [10, -110, 0],
					RightShoulder: [-14, -90, -85],
					RightElbow: [-12, 0, 0],
					LeftShoulder: [-14, 75, 75],
					LeftElbow: [-22, 0, 0],
					RightHip: [-24, 20, 0],
					RightKnee: [32, 0, 0],
					LeftHip: [-24, -20, 0],
					LeftKnee: [32, 0, 0],
				}),
				rest(0.72),
			],
		},
		// A slash released into a flying wave.
		blade_wave: {
			totalSeconds: 0.68,
			hitAt: 0.25,
			keys: [
				key(0, "Sine", {
					Waist: [8, -32, 6],
					Neck: [-6, 24, 0],
					RightShoulder: [-45, -45, -20],
					RightElbow: [-55, 0, 0],
					RightWrist: [15, -18, 0],
					LeftShoulder: [-25, 25, 15],
					LeftElbow: [-45, 0, 0],
					RightHip: [-16, -10, 0],
					RightKnee: [24, 0, 0],
					LeftHip: [12, 10, 0],
					LeftKnee: [-16, 0, 0],
				}),
				key(0.17, "Quad", {
					Waist: [14, -55, 10],
					Neck: [-10, 38, 0],
					RightShoulder: [-85, -60, -30],
					RightElbow: [-40, 0, 0],
					RightWrist: [24, -24, 0],
					LeftShoulder: [-35, 32, 20],
					LeftElbow: [-50, 0, 0],
					RightHip: [-22, -16, 0],
					RightKnee: [32, 0, 0],
					LeftHip: [16, 14, 0],
					LeftKnee: [-20, 0, 0],
				}),
				key(0.25, "Back", {
					Waist: [-28, 48, -14],
					Neck: [14, -30, 4],
					RightShoulder: [-32, 58, 22],
					RightElbow: [-10, 0, 6],
					RightWrist: [-18, 22, 0],
					LeftShoulder: [24, -28, -16],
					LeftElbow: [-20, 0, 0],
					RightHip: [18, 12, 0],
					RightKnee: [-22, 0, 0],
					LeftHip: [-36, -12, 0],
					LeftKnee: [44, 0, 0],
				}),
				key(0.34, "Linear", {
					Waist: [-30, 52, -16],
					Neck: [15, -32, 4],
					RightShoulder: [-36, 62, 24],
					RightElbow: [-8, 0, 8],
					RightWrist: [-20, 24, 0],
					LeftShoulder: [26, -30, -18],
					LeftElbow: [-18, 0, 0],
					RightHip: [20, 14, 0],
					RightKnee: [-24, 0, 0],
					LeftHip: [-38, -14, 0],
					LeftKnee: [46, 0, 0],
				}),
				rest(0.68),
			],
		},
	},
};

// ---------------------------------------------------------------- shared move shapes
// Every other class is built from a few readable shapes, so each blow reads at a glance: a wind-up that is clearly
// bigger than the strike (the anime "anticipation"), the strike itself, and a short hold on the end pose after the hit.
// `power` stretches the angles (1 = like the sword), so a hammer winds up and falls further than a dagger.

type Joints = PoseKey["joints"];

const scaled = (joints: Joints, power: number): Joints => {
	const result: { -readonly [K in JointName]?: Rotation } = {};
	for (const name of JOINT_NAMES) {
		const rotation = joints[name];
		if (rotation !== undefined) {
			result[name] = [rotation[0] * power, rotation[1] * power, rotation[2] * power];
		}
	}
	return result;
};

/** Wind-up, strike, hold, rest. `hold` is how long the end pose stays after the blow lands. */
function shape(total: number, hitAt: number, windup: Joints, strike: Joints, power: number, hold = 0.07): PoseSpec {
	return {
		totalSeconds: total,
		hitAt,
		keys: [
			key(0, "Sine", scaled(windup, power * 0.6)),
			key(hitAt * 0.62, "Quad", scaled(windup, power)),
			key(hitAt, "Back", scaled(strike, power)),
			key(math.min(hitAt + hold, total - 0.02), "Linear", scaled(strike, power * 1.06)),
			rest(total),
		],
	};
}

/** A sideways sweep; `s` is 1 or -1 for the side it starts from. */
const sweep = (total: number, hitAt: number, s: number, power: number): PoseSpec =>
	shape(
		total,
		hitAt,
		{
			Waist: [-10, -34 * s, 6 * s],
			Neck: [6, 22 * s, 0],
			RightShoulder: [26, -52 * s, -34],
			RightElbow: [-48, 0, 0],
			LeftShoulder: [-20, 26 * s, 14],
			LeftElbow: [-40, 0, 0],
			RightHip: [-16, -10, 0],
			RightKnee: [24, 0, 0],
			LeftHip: [12, 8, 0],
			LeftKnee: [-18, 0, 0],
		},
		{
			Waist: [-22, 42 * s, -14 * s],
			Neck: [12, -24 * s, 6],
			RightShoulder: [-30, 56 * s, 24],
			RightElbow: [-12, 0, 8],
			LeftShoulder: [24, -26 * s, -16],
			LeftElbow: [-22, 0, 0],
			RightHip: [14, 12, 0],
			RightKnee: [-18, 0, 0],
			LeftHip: [-30, -12, 0],
			LeftKnee: [38, 0, 0],
		},
		power,
	);

/** Two hands over the head, then down with the whole body. */
const overhead = (total: number, hitAt: number, power: number): PoseSpec =>
	shape(
		total,
		hitAt,
		{
			Waist: [20, 0, 0],
			Neck: [-16, 0, 0],
			RightShoulder: [-120, -16, -12],
			RightElbow: [-30, 0, 0],
			LeftShoulder: [-112, 14, 12],
			LeftElbow: [-30, 0, 0],
			RightHip: [-26, -6, 0],
			RightKnee: [36, 0, 0],
			LeftHip: [14, 6, 0],
			LeftKnee: [-16, 0, 0],
		},
		{
			Waist: [-44, 10, 0],
			Neck: [28, -8, 0],
			RightShoulder: [-22, -8, -8],
			RightElbow: [-10, 0, 0],
			LeftShoulder: [-20, 8, 8],
			LeftElbow: [-12, 0, 0],
			RightHip: [22, 6, 0],
			RightKnee: [-26, 0, 0],
			LeftHip: [-46, -6, 0],
			LeftKnee: [56, 0, 0],
		},
		power,
		0.12,
	);

/** Pull the arm back, then drive it straight forward with a lunge. */
const thrust = (total: number, hitAt: number, power: number): PoseSpec =>
	shape(
		total,
		hitAt,
		{
			Waist: [6, 30, 0],
			Neck: [-4, -20, 0],
			RightShoulder: [-26, -26, -14],
			RightElbow: [-95, 0, 0],
			LeftShoulder: [-52, 22, 12],
			LeftElbow: [-40, 0, 0],
			RightHip: [14, 8, 0],
			RightKnee: [-16, 0, 0],
			LeftHip: [-14, -6, 0],
			LeftKnee: [30, 0, 0],
		},
		{
			Waist: [-30, -22, 0],
			Neck: [14, 16, 0],
			RightShoulder: [-92, 0, -4],
			RightElbow: [-4, 0, 0],
			LeftShoulder: [24, -16, -14],
			LeftElbow: [-34, 0, 0],
			RightHip: [-36, 0, 0],
			RightKnee: [48, 0, 0],
			LeftHip: [24, 0, 0],
			LeftKnee: [-30, 0, 0],
		},
		power,
	);

/** A punch with one fist; `side` is 1 for the right and -1 for the left. */
const punch = (total: number, hitAt: number, side: number, power: number): PoseSpec => {
	const mine = side === 1 ? "Right" : "Left";
	const other = side === 1 ? "Left" : "Right";
	return shape(
		total,
		hitAt,
		{
			Waist: [-6, -26 * side, 0],
			Neck: [4, 16 * side, 0],
			[`${mine}Shoulder`]: [10, 0, -8 * side],
			[`${mine}Elbow`]: [-100, 0, 0],
			[`${other}Shoulder`]: [-48, 0, 8 * side],
			[`${other}Elbow`]: [-95, 0, 0],
			RightHip: [-14, -6, 0],
			RightKnee: [20, 0, 0],
			LeftHip: [12, 6, 0],
			LeftKnee: [-14, 0, 0],
		},
		{
			Waist: [-14, 30 * side, 0],
			Neck: [8, -20 * side, 0],
			[`${mine}Shoulder`]: [-92, 0, 0],
			[`${mine}Elbow`]: [-3, 0, 0],
			[`${other}Shoulder`]: [-30, 0, 10 * side],
			[`${other}Elbow`]: [-110, 0, 0],
			RightHip: [side === 1 ? -22 : 18, 0, 0],
			RightKnee: [side === 1 ? 30 : -14, 0, 0],
			LeftHip: [side === 1 ? 18 : -22, 0, 0],
			LeftKnee: [side === 1 ? -14 : 30, 0, 0],
		},
		power,
		0.05,
	);
};

/**
 * Both blades cross in front: the arms start spread wide, then snap together in an X. The light hits of a dagger pair
 * alternate sides; this is the third beat of the combo, so the series does not read as the same swing three times.
 */
const crossSlash = (total: number, hitAt: number, power: number): PoseSpec =>
	shape(
		total,
		hitAt,
		{
			Waist: [-6, 0, 0],
			Neck: [4, 0, 0],
			RightShoulder: [24, -62, -34],
			RightElbow: [-36, 0, 0],
			LeftShoulder: [24, 62, 34],
			LeftElbow: [-36, 0, 0],
			RightHip: [-12, -6, 0],
			RightKnee: [20, 0, 0],
			LeftHip: [10, 6, 0],
			LeftKnee: [-14, 0, 0],
		},
		{
			Waist: [-20, 0, 0],
			Neck: [12, 0, 0],
			RightShoulder: [-72, 28, 12],
			RightElbow: [-16, 0, 0],
			LeftShoulder: [-72, -28, -12],
			LeftElbow: [-16, 0, 0],
			RightHip: [-26, 0, 0],
			RightKnee: [34, 0, 0],
			LeftHip: [20, 0, 0],
			LeftKnee: [-22, 0, 0],
		},
		power,
		0.08,
	);

/** The fist comes from low and rises, with the whole body going up. */
const uppercut = (total: number, hitAt: number): PoseSpec =>
	shape(
		total,
		hitAt,
		{
			Waist: [14, -16, 0],
			Neck: [-8, 10, 0],
			RightShoulder: [34, 0, -6],
			RightElbow: [-70, 0, 0],
			LeftShoulder: [-50, 0, 8],
			LeftElbow: [-100, 0, 0],
			RightHip: [-12, 0, 0],
			RightKnee: [44, 0, 0],
			LeftHip: [-12, 0, 0],
			LeftKnee: [44, 0, 0],
		},
		{
			Waist: [-24, 24, 0],
			Neck: [-16, -12, 0],
			RightShoulder: [-150, 0, -6],
			RightElbow: [-6, 0, 0],
			LeftShoulder: [-26, 0, 10],
			LeftElbow: [-110, 0, 0],
			RightHip: [-8, 0, 0],
			RightKnee: [-6, 0, 0],
			LeftHip: [-8, 0, 0],
			LeftKnee: [-6, 0, 0],
		},
		1,
		0.12,
	);

/** Arms lifted and held: a caster raising or releasing power. */
const channel = (total: number, hitAt: number, spread: number): PoseSpec =>
	shape(
		total,
		hitAt,
		{
			Waist: [-8, 0, 0],
			Neck: [-10, 0, 0],
			RightShoulder: [-40, -10 * spread, -12 * spread],
			RightElbow: [-60, 0, 0],
			LeftShoulder: [-30, 10 * spread, 12 * spread],
			LeftElbow: [-50, 0, 0],
			RightHip: [-10, 0, 0],
			RightKnee: [16, 0, 0],
			LeftHip: [8, 0, 0],
			LeftKnee: [-10, 0, 0],
		},
		{
			Waist: [14, 0, 0],
			Neck: [-14, 0, 0],
			RightShoulder: [-110, -18 * spread, -30 * spread],
			RightElbow: [-14, 0, 0],
			LeftShoulder: [-100, 18 * spread, 30 * spread],
			LeftElbow: [-14, 0, 0],
			RightHip: [-20, 0, 0],
			RightKnee: [30, 0, 0],
			LeftHip: [10, 0, 0],
			LeftKnee: [-14, 0, 0],
		},
		1,
		0.2,
	);

/** Several quick blows in a row: the key list of each is the previous one's rest, so they flow into one flurry. */
function chain(total: number, parts: ReadonlyArray<PoseSpec>): PoseSpec {
	const keys: Array<PoseKey> = [];
	let offset = 0;
	for (const part of parts) {
		for (const k of part.keys) {
			// Each part's rest is the next part's start, so only the very last one is kept as the rest pose.
			if (k.t < part.totalSeconds) {
				keys.push({ ...k, t: offset + k.t + (offset > 0 ? 0.0001 : 0) });
			}
		}
		offset += part.totalSeconds;
	}
	keys.push(rest(total));
	return { totalSeconds: total, hitAt: parts[0].hitAt, keys };
}

const GREATSWORD: ClassPoses = {
	attacks: [sweep(0.8, 0.34, 1, 1.25), sweep(0.8, 0.34, -1, 1.25), overhead(0.85, 0.4, 1.15)],
	skills: { cleave: sweep(0.8, 0.32, 1, 1.5), earthsplit: overhead(0.9, 0.4, 1.35) },
};

const DAGGERS: ClassPoses = {
	// Each hit has its own silhouette, so the series reads as a rhythm: right slash (small, quick), left slash (a bit
	// bigger), crossed blades (both arms), then the finisher: both blades chopped down from overhead with the whole
	// body, with the longest end hold, which is what makes it feel heavy next to the light hits.
	attacks: [sweep(0.3, 0.1, 1, 0.75), sweep(0.3, 0.1, -1, 0.9), crossSlash(0.3, 0.1, 1), overhead(0.32, 0.14, 1.05)],
	skills: {
		// Five quick blows with the whole body: right, left, crossed blades, right again, then a chop from above.
		flurry: chain(0.8, [
			sweep(0.16, 0.06, 1, 0.95),
			sweep(0.16, 0.06, -1, 0.95),
			crossSlash(0.16, 0.06, 1.1),
			sweep(0.16, 0.06, 1, 1),
			overhead(0.16, 0.07, 0.9),
		]),
		shadow_step: thrust(0.4, 0.12, 1.3),
	},
};

const SPEAR: ClassPoses = {
	attacks: [thrust(0.6, 0.24, 1), thrust(0.6, 0.24, 1.1), thrust(0.6, 0.26, 1.35)],
	skills: { pierce: thrust(0.7, 0.3, 1.5), sweep: sweep(0.7, 0.28, 1, 1.4) },
};

const HAMMER: ClassPoses = {
	attacks: [overhead(1.0, 0.46, 1.2), overhead(1.0, 0.5, 1.5)],
	skills: { ground_slam: overhead(1.0, 0.5, 1.6), meteor: overhead(1.05, 0.56, 1.6) },
};

const SCYTHE: ClassPoses = {
	attacks: [sweep(0.75, 0.3, 1, 1.3), sweep(0.75, 0.3, -1, 1.3), sweep(0.75, 0.34, 1, 1.6)],
	skills: { reap: sweep(0.75, 0.3, 1, 1.7), soul_harvest: SWORD.skills["whirl"] },
};

const GAUNTLETS: ClassPoses = {
	attacks: [
		punch(0.32, 0.1, 1, 1),
		punch(0.32, 0.1, -1, 1),
		punch(0.32, 0.1, 1, 1),
		punch(0.32, 0.1, -1, 1),
		uppercut(0.34, 0.14),
	],
	skills: {
		uppercut: uppercut(0.5, 0.2),
		rapid_fists: chain(0.64, [
			punch(0.16, 0.06, 1, 1.1),
			punch(0.16, 0.06, -1, 1.1),
			punch(0.16, 0.06, 1, 1.1),
			punch(0.16, 0.06, -1, 1.1),
		]),
	},
};

const STAFF: ClassPoses = {
	attacks: [channel(0.6, 0.26, 0.6), channel(0.6, 0.26, 0.6), channel(0.65, 0.3, 1)],
	skills: { orb_burst: channel(0.7, 0.3, 0.8), star_rain: channel(0.9, 0.4, 1.5) },
};

/** Classes without an entry keep the plain placeholder swing. */
export const COMBAT_POSES: { readonly [K in WeaponClassId]?: ClassPoses } = {
	sword: SWORD,
	greatsword: GREATSWORD,
	daggers: DAGGERS,
	spear: SPEAR,
	hammer: HAMMER,
	scythe: SCYTHE,
	gauntlets: GAUNTLETS,
	staff: STAFF,
};

/** The pickaxe swing in the mine: an overhead chop, played by the mining feature over the Tool's own slash. */
export const PICKAXE_POSE: PoseSpec = overhead(0.5, 0.2, 0.8);

/** The low forward dash, the same for every class. */
export const DASH_POSE: PoseSpec = {
	totalSeconds: 0.18,
	hitAt: 0.04,
	keys: [
		key(0, "Quad", {
			Waist: [-28, -14, 0],
			Neck: [22, 10, 0],
			RightShoulder: [28, -12, -18],
			RightElbow: [-35, 0, 0],
			LeftShoulder: [36, 14, 24],
			LeftElbow: [-25, 0, 0],
			RightHip: [-34, -8, 0],
			RightKnee: [44, 0, 0],
			LeftHip: [22, 8, 0],
			LeftKnee: [-28, 0, 0],
		}),
		key(0.06, "Linear", {
			Waist: [-38, -10, 0],
			Neck: [30, 8, 0],
			RightShoulder: [36, -10, -24],
			RightElbow: [-28, 0, 0],
			LeftShoulder: [44, 12, 28],
			LeftElbow: [-18, 0, 0],
			RightHip: [-42, -6, 0],
			RightKnee: [52, 0, 0],
			LeftHip: [28, 6, 0],
			LeftKnee: [-34, 0, 0],
		}),
		rest(0.18),
	],
};
