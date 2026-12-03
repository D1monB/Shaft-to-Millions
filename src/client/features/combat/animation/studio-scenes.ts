import { ReplicatedStorage } from "@rbxts/services";
import { JointName } from "shared/config/animation/combat-poses";
import { WeaponClassId } from "shared/config/combat/weapons";

export const STUDIO_ANKLES = ["RightAnkle", "LeftAnkle"] as const;
export type StudioJoint = JointName | (typeof STUDIO_ANKLES)[number];

type Frame = {
	readonly time: number;
	readonly transforms: ReadonlyMap<string, CFrame>;
};

export interface StudioScene {
	readonly name: string;
	readonly absoluteJoints: boolean;
	readonly totalSeconds: number;
	readonly trailStart: number;
	readonly hitAt: number;
	readonly chargeAt: number | undefined;
	readonly vfxAt: number;
	readonly trailPause?: readonly [number, number];
	sample(time: number): (joint: StudioJoint | "Root") => CFrame;
}

const cache = new Map<KeyframeSequence, StudioScene>();
const REST = new CFrame();

export function studioScene(classId: WeaponClassId, name: string): StudioScene | undefined {
	const sequence = ReplicatedStorage.FindFirstChild("CombatScenes")?.FindFirstChild(classId)?.FindFirstChild(name);
	if (sequence === undefined || !sequence.IsA("KeyframeSequence")) return undefined;
	const cached = cache.get(sequence);
	if (cached !== undefined) return cached;

	const markers = new Map<string, number>();
	const frames = sequence
		.GetKeyframes()
		.sort((left, right) => left.Time < right.Time)
		.map((keyframe): Frame => {
			const transforms = new Map<string, CFrame>();
			for (const marker of keyframe.GetMarkers()) markers.set(marker.Name, keyframe.Time);
			for (const pose of keyframe.GetDescendants()) {
				if (!pose.IsA("Pose")) continue;
				const name = pose.GetAttribute("Joint");
				if (typeIs(name, "string")) transforms.set(name, pose.CFrame);
			}
			return { time: keyframe.Time, transforms };
		});
	const totalSeconds = frames[frames.size() - 1]?.time;
	const trailStart = markers.get("Swing");
	const hitAt = markers.get("Hit");
	const vfxAt = markers.get("VFX");
	const pauseAt = markers.get("TrailPause");
	const resumeAt = markers.get("TrailResume");
	if (
		totalSeconds === undefined ||
		trailStart === undefined ||
		hitAt === undefined ||
		vfxAt === undefined ||
		trailStart >= hitAt ||
		hitAt >= totalSeconds
	)
		return undefined;

	const scene: StudioScene = {
		name,
		absoluteJoints: classId === "spear",
		totalSeconds,
		trailStart,
		hitAt,
		chargeAt: markers.get("Charge"),
		vfxAt,
		trailPause:
			pauseAt !== undefined && resumeAt !== undefined && pauseAt < resumeAt ? [pauseAt, resumeAt] : undefined,
		sample(time) {
			const index = frames.findIndex((frame) => frame.time >= time);
			const after = frames[index === -1 ? frames.size() - 1 : index];
			const before = frames[index > 0 ? index - 1 : index === -1 ? frames.size() - 1 : 0];
			const span = after.time - before.time;
			const alpha = span > 0 ? math.clamp((time - before.time) / span, 0, 1) : 1;
			return (joint) => (before.transforms.get(joint) ?? REST).Lerp(after.transforms.get(joint) ?? REST, alpha);
		},
	};
	cache.set(sequence, scene);
	return scene;
}

// These vary the presentation of existing combo slots. The server still receives the same attack intent.
export const COMBO_SCENES: Readonly<Record<WeaponClassId, ReadonlyArray<ReadonlyArray<string>>>> = {
	sword: [
		["PivotCut", "FastToHeavy", "HeavyCleave"],
		["DashSlash", "Launcher", "SpinningFinisher"],
		["BackstepCut", "TwinCut", "OverheadSlam"],
		["PiercingLunge", "BlinkStrike", "FinisherHold"],
		["Flurry", "RisingVortex", "SpinSlash"],
	],
	daggers: [
		["TwinCut", "BlinkStrike", "Flurry", "FastToHeavy"],
		["DashSlash", "BackstepCut", "Launcher", "FinisherHold"],
		["PivotCut", "TwinCut", "PiercingLunge", "SpinningFinisher"],
		["RisingVortex", "SpinSlash", "FastToHeavy", "HeavyCleave"],
		["BlinkStrike", "Flurry", "TwinCut", "OverheadSlam"],
	],
	spear: [["QuickThrust", "DoubleThrust", "LungeFinish"]],
	scythe: [
		["PivotCut", "RisingVortex", "SpinningFinisher"],
		["BackstepCut", "Launcher", "HeavyCleave"],
		["DashSlash", "FastToHeavy", "FinisherHold"],
		["PiercingLunge", "TwinCut", "OverheadSlam"],
		["Flurry", "BlinkStrike", "SpinSlash"],
	],
};
