// Plays the animations made in Studio (ids in config/animation/combat-animations.ts). Visual only.
// Effects follow the clip's markers: Charge, Swing (blade trail on), TrailPause, TrailResume, VFX, Hit.
import { setBladePassing } from "client/features/settings";
import { PICKAXE_ANIMATION } from "shared/config/animation/combat-animations";

export interface ClipOptions {
	/** The clip is sped up or slowed down to last about this long (its own speed when omitted). */
	readonly seconds?: number;
	/** At the "VFX" marker, or when the clip ends without one. */
	readonly onRelease?: () => void;
	/** At the "Charge" marker, or when the clip ends without one. */
	readonly onCharge?: () => void;
}

interface Playback {
	readonly track: AnimationTrack;
	readonly speed: number;
	readonly connections: RBXScriptConnection[];
	readonly reached: Set<string>;
	readonly waiting: Array<{ readonly marker: string; readonly run: () => void }>;
}

const MARKERS = ["Charge", "Swing", "TrailPause", "TrailResume", "VFX", "Hit"];
const FADE_SECONDS = 0.05;

let animator: Animator | undefined;
const tracks = new Map<string, AnimationTrack>();
let active: Playback | undefined;

function release(playback: Playback, marker?: string): void {
	for (let index = playback.waiting.size() - 1; index >= 0; index--) {
		const entry = playback.waiting[index];
		if (marker === undefined || entry.marker === marker) {
			playback.waiting.remove(index);
			entry.run();
		}
	}
}

/** Stops the current clip. `ended` is true when it ran out by itself: what still waits for a marker then runs. */
function finish(ended: boolean): void {
	const playback = active;
	if (playback === undefined) return;
	active = undefined;
	for (const connection of playback.connections) connection.Disconnect();
	setBladePassing(false);
	if (ended) release(playback);
	else playback.track.Stop(FADE_SECONDS);
}

/** Stops at once (a new move, leaving the arena, dying); nothing that waited for a marker runs. */
export function stopClip(): void {
	finish(false);
}

function loadTrack(owner: Animator, id: string): AnimationTrack | undefined {
	if (owner !== animator) {
		stopClip();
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
		if (!ok) return undefined;
		track = loaded as AnimationTrack;
		// A blow, a skill or a roll plays once, whatever the published clip says.
		track.Looped = false;
		// Above the arena's walk / run / stand clips (they are Action), so a blow always wins over them.
		track.Priority = Enum.AnimationPriority.Action2;
		tracks.set(id, track);
	}
	return track;
}

/** Plays the clip `id`; false when there is none (empty id) or it cannot be loaded, so the caller draws at once. */
export function playClip(humanoid: Humanoid, id: string, options: ClipOptions = {}): boolean {
	stopClip();
	const owner = humanoid.FindFirstChildOfClass("Animator");
	if (id === "" || owner === undefined) return false;
	const track = loadTrack(owner, id);
	if (track === undefined) return false;
	// A swing must not outlast its cooldown, but is never extreme. Length is 0 until the clip has loaded.
	const { seconds, onRelease, onCharge } = options;
	const speed =
		seconds !== undefined && seconds > 0 && track.Length > 0 ? math.clamp(track.Length / seconds, 0.7, 2.5) : 1;
	const playback: Playback = { track, speed, connections: [], reached: new Set(), waiting: [] };
	if (onCharge !== undefined) playback.waiting.push({ marker: "Charge", run: onCharge });
	if (onRelease !== undefined) playback.waiting.push({ marker: "VFX", run: onRelease });
	for (const marker of MARKERS) {
		playback.connections.push(
			track.GetMarkerReachedSignal(marker).Connect(() => {
				playback.reached.add(marker);
				if (marker === "Swing" || marker === "TrailResume") setBladePassing(true);
				if (marker === "TrailPause" || marker === "Hit") setBladePassing(false);
				release(playback, marker);
			}),
		);
	}
	playback.connections.push(track.Stopped.Connect(() => finish(true)));
	active = playback;
	track.Play(FADE_SECONDS, 1, speed);
	return true;
}

export function isClipPlaying(): boolean {
	return active !== undefined;
}

/**
 * Runs `run` once: at the current clip's marker, when the clip ends, or after `maxSeconds` at the latest. At once when
 * no clip plays or the marker has passed.
 */
export function afterMarker(marker: string, maxSeconds: number, run: () => void): void {
	const playback = active;
	if (playback === undefined || playback.reached.has(marker)) {
		run();
		return;
	}
	let done = false;
	const once = () => {
		if (done) return;
		done = true;
		run();
	};
	playback.waiting.push({ marker, run: once });
	task.delay(maxSeconds, once);
}

/** Holds the current clip still for a moment: the hit stop. */
export function freezeClip(seconds: number): void {
	const playback = active;
	if (playback === undefined || !(seconds > 0 && seconds <= 1)) return;
	playback.track.AdjustSpeed(0);
	task.delay(seconds, () => {
		if (active === playback) playback.track.AdjustSpeed(playback.speed);
	});
}

/** The pickaxe chop in the mine. `seconds` is the pickaxe's swing time, so a faster pickaxe chops faster. */
export function playPickaxeAnimation(character: Model, seconds: number): void {
	const humanoid = character.FindFirstChildOfClass("Humanoid");
	if (humanoid !== undefined) playClip(humanoid, PICKAXE_ANIMATION, { seconds });
}
