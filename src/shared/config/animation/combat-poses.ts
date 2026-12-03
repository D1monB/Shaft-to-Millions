// Code-driven poses for attacks and skills (decision 119). No Animation assets are needed: the client turns the R15 joints
// by these offsets, over the character's own animations. Pure data; the numbers were drafted by an AI animator and are
// meant to be tuned by looking at them in Studio. Rotations are degrees [rx, ry, rz] in each joint's own space, relative
// to its rest pose (0, 0, 0). A joint missing from a key rests (0, 0, 0) at that key.
import type { WeaponClassId } from "../combat/weapons";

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
	/** Studs the whole body is carried forward at this key (negative = leaned back). Visual only; 0 when missing. */
	readonly shift?: number;
}

export interface PoseSpec {
	/** Start of the blade pass, in unscaled pose seconds. */
	readonly trailStart?: number;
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
			hitAt: 0.205,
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
				key(0.16, "Quad", {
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
				key(0.205, "Back", {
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
				key(0.25, "Linear", {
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
			hitAt: 0.26,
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
				key(0.18, "Quad", {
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
				key(0.26, "Back", {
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
				key(0.36, "Linear", {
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
			trailStart: 0.16,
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
function shape(total: number, hitAt: number, windup: Joints, strike: Joints, power: number, hold = 0.045): PoseSpec {
	return {
		totalSeconds: total,
		hitAt,
		keys: [
			key(0, "Sine", scaled(windup, power * 0.22)),
			key(hitAt * (hold >= 0.08 ? 0.78 : 0.64), "Quad", scaled(windup, power)),
			key(hitAt, "Back", scaled(strike, power)),
			key(math.min(hitAt + hold, total - 0.02), "Linear", scaled(strike, power * 0.94)),
			rest(total),
		],
	};
}

/** A sideways sweep; `s` is 1 or -1 for the side it starts from. */
const sweep = (total: number, hitAt: number, s: number, power: number, hold?: number): PoseSpec =>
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
		hold,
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

/** A short, quick poke: little wind-up, body stays upright. The first beat of the spear combo. */
const jab = (total: number, hitAt: number, power: number): PoseSpec =>
	shape(
		total,
		hitAt,
		{
			Waist: [2, 14, 0],
			Neck: [-2, -10, 0],
			RightShoulder: [-14, -12, -6],
			RightElbow: [-62, 0, 0],
			LeftShoulder: [-40, 18, 10],
			LeftElbow: [-34, 0, 0],
			RightHip: [8, 4, 0],
			RightKnee: [-8, 0, 0],
			LeftHip: [-8, -4, 0],
			LeftKnee: [14, 0, 0],
		},
		{
			Waist: [-14, -10, 0],
			Neck: [8, 8, 0],
			RightShoulder: [-92, 0, -4],
			RightElbow: [-4, 0, 0],
			LeftShoulder: [20, -12, -10],
			LeftElbow: [-28, 0, 0],
			RightHip: [-18, 0, 0],
			RightKnee: [24, 0, 0],
			LeftHip: [12, 0, 0],
			LeftKnee: [-16, 0, 0],
		},
		power,
	);

/** A deep, low lunge: the whole body drops and drives forward. The last beat of the spear combo and the pierce. */
const lungeStab = (total: number, hitAt: number, power: number): PoseSpec =>
	shape(
		total,
		hitAt,
		{
			Waist: [18, 34, 0],
			Neck: [-8, -22, 0],
			RightShoulder: [-30, -30, -16],
			RightElbow: [-100, 0, 0],
			LeftShoulder: [-56, 24, 14],
			LeftElbow: [-44, 0, 0],
			RightHip: [20, 10, 0],
			RightKnee: [-22, 0, 0],
			LeftHip: [-18, -8, 0],
			LeftKnee: [40, 0, 0],
		},
		{
			Waist: [-40, -26, 0],
			Neck: [18, 18, 0],
			RightShoulder: [-88, 0, -4],
			RightElbow: [-2, 0, 0],
			LeftShoulder: [30, -18, -16],
			LeftElbow: [-36, 0, 0],
			RightHip: [-52, 0, 0],
			RightKnee: [66, 0, 0],
			LeftHip: [32, 0, 0],
			LeftKnee: [-44, 0, 0],
		},
		power,
		0.12,
	);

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

const DAGGERS: ClassPoses = {
	// Each hit has its own silhouette, so the series reads as a rhythm: right slash (small, quick), left slash (a bit
	// bigger), crossed blades (both arms), then the finisher: both blades chopped down from overhead with the whole
	// body, with the longest end hold, which is what makes it feel heavy next to the light hits.
	attacks: [
		sweep(0.3, 0.1, 1, 0.75),
		sweep(0.3, 0.1, -1, 0.9),
		crossSlash(0.3, 0.085, 0.95),
		overhead(0.32, 0.195, 1.14),
	],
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
	// Poke, full thrust, then a deep lunge: the three beats read as different shapes of the body.
	attacks: [jab(0.6, 0.24, 1), thrust(0.6, 0.24, 1.1), lungeStab(0.6, 0.32, 1.2)],
	skills: {
		pierce: { ...lungeStab(0.7, 0.3, 1.5), trailStart: 0.234 },
		sweep: { ...sweep(0.7, 0.28, 1, 1.4), trailStart: 0.18 },
	},
};

function scytheSwing(totalSeconds: number, holdUntil: number, load: PoseKey, cut: PoseKey, impact: PoseKey): PoseSpec {
	return {
		totalSeconds,
		trailStart: load.t,
		hitAt: impact.t,
		keys: [rest(0), load, cut, impact, { ...impact, t: holdUntil }, rest(totalSeconds)],
	};
}

const SCYTHE: ClassPoses = {
	attacks: [
		// Low draw cut: sink onto the rear leg, then pull the blade across at hip height.
		scytheSwing(
			0.75,
			0.39,
			key(0.165, "Sine", {
				Waist: [8, 36, 9],
				RightShoulder: [-29, 36, -50],
				RightElbow: [-42, 0, 0],
				LeftShoulder: [-45, -25, 27],
				LeftElbow: [-14, 0, 0],
				RightHip: [-18, 8, -7],
				RightKnee: [-31, 0, 0],
				LeftHip: [-8, -10, 11],
				LeftKnee: [-46, 0, 0],
			}),
			key(0.23, "Linear", {
				Waist: [-6, 8, 2],
				RightShoulder: [-61, 7, -54],
				RightElbow: [-28, 0, 0],
				LeftShoulder: [-64, -10, 34],
				LeftElbow: [-31, 0, 0],
				RightHip: [-22, 0, -8],
				RightKnee: [-36, 0, 0],
				LeftHip: [-4, -3, 9],
				LeftKnee: [-30, 0, 0],
			}),
			{
				...key(0.3, "Quad", {
					Waist: [-12, -50, -8],
					RightShoulder: [-41, -54, -21],
					RightElbow: [-16, 0, 0],
					LeftShoulder: [-54, 27, 51],
					LeftElbow: [-49, 0, 0],
					RightHip: [-17, -10, -11],
					RightKnee: [-33, 0, 0],
					LeftHip: [7, 10, 8],
					LeftKnee: [-21, 0, 0],
				}),
				shift: 0.2,
			},
		),
		// Rising return: crouch across the body and uncoil into a high diagonal.
		scytheSwing(
			0.75,
			0.4,
			key(0.155, "Sine", {
				Waist: [-19, -39, -12],
				RightShoulder: [-19, -41, -21],
				RightElbow: [-56, 0, 0],
				LeftShoulder: [-22, 31, 43],
				LeftElbow: [-38, 0, 0],
				RightHip: [-11, -6, -10],
				RightKnee: [-44, 0, 0],
				LeftHip: [-23, 9, 10],
				LeftKnee: [-37, 0, 0],
			}),
			key(0.225, "Linear", {
				Waist: [-8, -6, -7],
				RightShoulder: [-49, -17, -37],
				RightElbow: [-43, 0, 0],
				LeftShoulder: [-53, 8, 36],
				LeftElbow: [-34, 0, 0],
				RightHip: [-7, -1, -9],
				RightKnee: [-30, 0, 0],
				LeftHip: [-20, 4, 8],
				LeftKnee: [-34, 0, 0],
			}),
			{
				...key(0.3, "Quad", {
					Waist: [8, 48, 13],
					RightShoulder: [-112, 32, -45],
					RightElbow: [-24, 0, 0],
					LeftShoulder: [-84, -31, 20],
					LeftElbow: [-42, 0, 0],
					RightHip: [9, 9, -11],
					RightKnee: [-18, 0, 0],
					LeftHip: [-17, -9, 11],
					LeftKnee: [-29, 0, 0],
				}),
				shift: 0.26,
			},
		),
		// Finisher: raise the haft behind the shoulder, then drop into a cross-body chop.
		scytheSwing(
			0.75,
			0.54,
			key(0.245, "Sine", {
				Waist: [13, 47, 10],
				RightShoulder: [-128, 29, -36],
				RightElbow: [-69, 0, 0],
				LeftShoulder: [-97, -22, 27],
				LeftElbow: [-47, 0, 0],
				RightHip: [-12, 10, -10],
				RightKnee: [-36, 0, 0],
				LeftHip: [-25, -9, 13],
				LeftKnee: [-55, 0, 0],
			}),
			key(0.335, "Linear", {
				Waist: [-5, 12, 4],
				RightShoulder: [-99, 3, -41],
				RightElbow: [-36, 0, 0],
				LeftShoulder: [-79, -8, 31],
				LeftElbow: [-37, 0, 0],
				RightHip: [-28, 2, -10],
				RightKnee: [-48, 0, 0],
				LeftHip: [-9, -5, 13],
				LeftKnee: [-42, 0, 0],
			}),
			{
				...key(0.41, "Quad", {
					Waist: [-33, -41, -11],
					RightShoulder: [-37, -41, -27],
					RightElbow: [-15, 0, 0],
					LeftShoulder: [-41, 28, 47],
					LeftElbow: [-58, 0, 0],
					RightHip: [-35, -12, -12],
					RightKnee: [-62, 0, 0],
					LeftHip: [11, 8, 10],
					LeftKnee: [-25, 0, 0],
				}),
				shift: 0.72,
			},
		),
	],
	skills: {
		// Reap (Q): extend into a broad, level crescent with a wide stance.
		reap: scytheSwing(
			0.75,
			0.42,
			key(0.135, "Sine", {
				Waist: [-5, 66, 8],
				RightShoulder: [-46, 56, -70],
				RightElbow: [-17, 0, 0],
				LeftShoulder: [-52, -32, 23],
				LeftElbow: [-57, 0, 0],
				RightHip: [-16, 15, -18],
				RightKnee: [-40, 0, 0],
				LeftHip: [-21, -13, 17],
				LeftKnee: [-48, 0, 0],
			}),
			key(0.215, "Linear", {
				Waist: [-10, 9, 1],
				RightShoulder: [-86, 11, -46],
				RightElbow: [-13, 0, 0],
				LeftShoulder: [-76, -8, 38],
				LeftElbow: [-52, 0, 0],
				RightHip: [-24, 4, -17],
				RightKnee: [-42, 0, 0],
				LeftHip: [-13, -7, 15],
				LeftKnee: [-38, 0, 0],
			}),
			{
				...key(0.3, "Quad", {
					Waist: [-8, -72, -6],
					RightShoulder: [-64, -62, -27],
					RightElbow: [-17, 0, 0],
					LeftShoulder: [-69, 48, 63],
					LeftElbow: [-45, 0, 0],
					RightHip: [-21, -15, -19],
					RightKnee: [-40, 0, 0],
					LeftHip: [-3, 14, 16],
					LeftKnee: [-28, 0, 0],
				}),
				shift: 0.42,
			},
		),
		// Soul Harvest (E): gather low, lift the haft through center, and open into a high reap.
		soul_harvest: scytheSwing(
			0.72,
			0.4,
			key(0.1, "Sine", {
				Waist: [-28, -55, -9],
				RightShoulder: [-31, -58, -17],
				RightElbow: [-61, 0, 0],
				LeftShoulder: [-42, 34, 32],
				LeftElbow: [-63, 0, 0],
				RightHip: [-28, -10, -14],
				RightKnee: [-57, 0, 0],
				LeftHip: [-31, 9, 13],
				LeftKnee: [-56, 0, 0],
			}),
			key(0.18, "Linear", {
				Waist: [-8, 4, 0],
				RightShoulder: [-101, -5, -26],
				RightElbow: [-51, 0, 0],
				LeftShoulder: [-98, 7, 24],
				LeftElbow: [-55, 0, 0],
				RightHip: [-19, 0, -13],
				RightKnee: [-41, 0, 0],
				LeftHip: [-22, 0, 12],
				LeftKnee: [-41, 0, 0],
			}),
			{
				...key(0.26, "Quad", {
					Waist: [12, 76, 7],
					RightShoulder: [-128, 51, -58],
					RightElbow: [-23, 0, 0],
					LeftShoulder: [-104, -46, 42],
					LeftElbow: [-24, 0, 0],
					RightHip: [-7, 12, -13],
					RightKnee: [-25, 0, 0],
					LeftHip: [-13, -12, 13],
					LeftKnee: [-30, 0, 0],
				}),
				shift: 0.12,
			},
		),
	},
};

/**
 * The same move with the body carried forward: a short pull back during the wind-up, the full step at the blow, and a
 * slow settle until the rest key. Visual only (the character's body slides on its root joint, the real position and the
 * hitbox do not move), so the server and the movement check never see it.
 */
function withLunge(spec: PoseSpec, studs: number): PoseSpec {
	if (!(studs > 0)) {
		return spec;
	}
	return {
		...spec,
		keys: spec.keys.map((poseKey) => {
			const last = poseKey.t >= spec.totalSeconds - 0.001;
			const shift = last
				? 0
				: poseKey.t < spec.hitAt - 0.001
					? -studs * 0.2 * (poseKey.t / spec.hitAt)
					: poseKey.t <= spec.hitAt + 0.001
						? studs
						: studs * 0.85;
			return { ...poseKey, shift };
		}),
	};
}

/** How far each beat of a class's combo carries the body, in studs: light hits barely, the finisher boldly. */
type LungedClassId = Exclude<WeaponClassId, "scythe">;

const LUNGE_STUDS: { readonly [K in LungedClassId]: ReadonlyArray<number> } = {
	daggers: [0.18, 0.26, 0.34, 0.85],
	sword: [0.26, 0.4, 0.85],
	spear: [0.3, 0.62, 1.35],
};

function lunged(poses: ClassPoses, classId: LungedClassId): ClassPoses {
	return {
		...poses,
		attacks: poses.attacks.map((spec, index) => {
			const windup = spec.keys.find((frame, frameIndex) => {
				const following = spec.keys[frameIndex + 1];
				return frame.t < spec.hitAt && following !== undefined && following.t >= spec.hitAt;
			});
			const trailStart = math.max(windup?.t ?? 0, spec.hitAt * 0.5);
			return withLunge({ ...spec, trailStart }, LUNGE_STUDS[classId][index] ?? 0);
		}),
		skills: {
			...poses.skills,
			pierce: poses.skills.pierce === undefined ? undefined : withLunge(poses.skills.pierce, 1.55),
		},
	};
}

/** Classes without an entry keep the plain placeholder swing. */
export const COMBAT_POSES: { readonly [K in WeaponClassId]?: ClassPoses } = {
	sword: lunged(SWORD, "sword"),
	daggers: lunged(DAGGERS, "daggers"),
	spear: lunged(SPEAR, "spear"),
	scythe: SCYTHE,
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
