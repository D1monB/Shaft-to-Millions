// The run look (decision 126): Roblox plays its "walk" set for any ground speed, so a code pose is blended on top while
// the character moves fast. Joint angles use the same convention and signs as combat-poses.ts (POSE_SIGNS).
import type { JointName, Rotation } from "./combat-poses";

/** Below this horizontal speed (studs/s) the run look is off; at FULL_SPEED it is at full strength. */
/** Off until the look is approved in Play (2026-12-02: the first version looked bad). */
export const RUN_LOOK_ON = false;

export const RUN_MIN_SPEED = 10;
export const RUN_FULL_SPEED = 22;

/** Kept small on purpose: an earlier generated sprint leaned like a hunchback. The neck cancels the lean. */
export const RUN_OFFSETS: { readonly [K in JointName]?: Rotation } = {
	Waist: [10, 0, 0],
	Neck: [-8, 0, 0],
	RightElbow: [-38, 0, 0],
	LeftElbow: [-38, 0, 0],
	RightKnee: [14, 0, 0],
	LeftKnee: [14, 0, 0],
};

/** How fast the look fades in and out, per second (so starting or stopping never snaps the body). */
export const RUN_FADE_PER_SECOND = 6;
