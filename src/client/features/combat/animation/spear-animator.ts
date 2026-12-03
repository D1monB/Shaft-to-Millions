import { setBladePassing } from "client/features/settings";
import { SPEAR_CLIP_IDS } from "shared/config/animation/spear-clips";
import type { StudioScene } from "./studio-scenes";

interface Playback {
	readonly scene: StudioScene;
	readonly track: AnimationTrack;
	readonly rate: number;
	readonly connections: RBXScriptConnection[];
}

let animator: Animator | undefined;
const tracks = new Map<string, AnimationTrack>();
let active: Playback | undefined;

export function stopSpearAnimation(): void {
	const playback = active;
	if (playback === undefined) return;
	active = undefined;
	for (const connection of playback.connections) connection.Disconnect();
	playback.track.Stop(0.055);
	setBladePassing(false);
}

export function playSpearAnimation(
	humanoid: Humanoid,
	scene: StudioScene,
	seconds?: number,
	onRelease?: () => void,
	onCharge?: () => void,
): boolean {
	const owner = humanoid.FindFirstChildOfClass("Animator");
	const id = SPEAR_CLIP_IDS[scene.name];
	if (owner === undefined || id === undefined) return false;
	if (owner !== animator) {
		stopSpearAnimation();
		for (const [, old] of tracks) old.Destroy();
		tracks.clear();
		animator = owner;
	}
	let track = tracks.get(id);
	if (track === undefined) {
		const animation = new Instance("Animation");
		animation.AnimationId = id;
		const [ok, loaded] = pcall(() => owner.LoadAnimation(animation));
		animation.Destroy();
		if (!ok) return false;
		track = loaded;
		track.Priority = Enum.AnimationPriority.Action2;
		track.Looped = false;
		tracks.set(id, track);
	}
	if (track.Length <= 0) return false;

	stopSpearAnimation();
	const rate = seconds === undefined ? 1 : scene.totalSeconds / seconds;
	const playback: Playback = { scene, track, rate, connections: [] };
	active = playback;
	const marker = (name: string, handler: () => void) => {
		playback.connections.push(playback.track.GetMarkerReachedSignal(name).Connect(handler));
	};
	if (onRelease !== undefined) marker("VFX", onRelease);
	if (onCharge !== undefined) marker("Charge", onCharge);
	marker("Swing", () => setBladePassing(true));
	marker("TrailPause", () => setBladePassing(false));
	marker("TrailResume", () => setBladePassing(true));
	marker("Hit", () => setBladePassing(false));
	playback.connections.push(playback.track.Stopped.Connect(stopSpearAnimation));
	playback.track.Play(0.055, 1, rate);
	return true;
}

export function currentSpearScene(): string | undefined {
	return active?.scene.name;
}

export function spearHitMoment(): number | undefined {
	const playback = active;
	if (playback === undefined) return undefined;
	const remaining = (playback.scene.hitAt - playback.track.TimePosition) / playback.rate;
	return remaining >= 0 ? os.clock() + remaining : undefined;
}
