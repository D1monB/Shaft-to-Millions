// Plays sound effects from config/sounds.ts. Sounds are created once and reused (a small pool per sound),
// so fast mining never creates hundreds of instances. A silent (empty) id is skipped.
import { ReplicatedStorage, SoundService } from "@rbxts/services";
import {
	MAX_SPEED_SPREAD,
	MAX_VOLUME_SPREAD,
	ORE_BREAK_SOUNDS,
	SOUNDS,
	SoundDef,
	SoundId,
} from "shared/config/ui/sounds";
import { OreId } from "shared/config/world/ores";

/** Copies per sound: enough for quick overlapping hits without cutting each other off. */
const POOL_SIZE = 3;

const pools = new Map<string, Sound[]>();
const nextIndex = new Map<string, number>();
const lastPlayed = new Map<string, number>();

function poolOf(key: string, def: SoundDef): Sound[] {
	const existing = pools.get(key);
	if (existing !== undefined) {
		return existing;
	}
	const pool: Sound[] = [];
	const template = ReplicatedStorage.FindFirstChild("CombatScenes")?.FindFirstChild("Sounds")?.FindFirstChild(key);
	const authored = template?.IsA("Sound") && template.SoundId === def.assetId ? template : undefined;
	for (let i = 0; i < POOL_SIZE; i++) {
		const sound = authored?.Clone() ?? new Instance("Sound");
		sound.Name = `${key}_${i}`;
		sound.SoundId = def.assetId;
		sound.Volume = def.volume;
		sound.PlaybackSpeed = def.speed ?? 1;
		sound.Parent = SoundService;
		pool.push(sound);
	}
	pools.set(key, pool);
	return pool;
}

/** A random number in -amount..amount. */
const jitter = (amount: number): number => (math.random() * 2 - 1) * amount;

function play(key: string, def: SoundDef): void {
	if (def.assetId === "") {
		return;
	}
	const now = os.clock();
	if (now - (lastPlayed.get(key) ?? -math.huge) < def.minGap) {
		return;
	}
	lastPlayed.set(key, now);
	const pool = poolOf(key, def);
	const index = nextIndex.get(key) ?? 0;
	nextIndex.set(key, (index + 1) % pool.size());
	const sound = pool[index];
	// A little random pitch and volume per play, inside safe limits, so a fast series does not sound copy-pasted.
	const pitch = math.clamp(def.speedSpread ?? 0, 0, MAX_SPEED_SPREAD);
	const loud = math.clamp(def.volumeSpread ?? 0, 0, MAX_VOLUME_SPREAD);
	if (pitch > 0 || loud > 0) {
		sound.PlaybackSpeed = math.clamp((def.speed ?? 1) * (1 + jitter(pitch)), 0.4, 2.5);
		sound.Volume = math.clamp(def.volume * (1 + jitter(loud)), 0, 1);
	}
	sound.Play();
}

/** Plays a sound effect for this player only. Never throws. */
export function playSound(id: SoundId): void {
	play(id, SOUNDS[id]);
}

/** Plays `id`, or `fallback` while the slot `id` is still empty (waiting for its final sound). Never throws. */
export function playSoundOr(id: SoundId, fallback: SoundId): void {
	playSound(SOUNDS[id].assetId === "" ? fallback : id);
}

const CONTACT_GAP = 0.045;
let nextContactAt = 0;

/** Contact cues share a short gap to keep coincident packets from stacking across sound slots. */
export function playCombatContact(id: SoundId, fallback: SoundId = "hit"): void {
	const now = os.clock();
	if (now < nextContactAt) return;
	nextContactAt = now + CONTACT_GAP;
	playSoundOr(id, fallback);
}

/** The break sound of this ore (each ore sounds different). */
export function playOreBreak(oreId: OreId): void {
	play(`ore_${oreId}`, ORE_BREAK_SOUNDS[oreId]);
}

/** Positional copies, each on its own attachment, moved to where the sound happens. */
const POSITIONAL_POOL_SIZE = 6;
const positional = new Map<string, Attachment[]>();

/** Sounds this loud this far away (studs) fade out: machines are heard on your plot, not across the map. */
const POSITIONAL_MAX_DISTANCE = 160;

/**
 * Plays a sound at a place in the world (a machine on the belt). `key` throttles per source, so twelve machines
 * may each sound but one machine never machine-guns. Never throws.
 */
export function playSoundAt(id: SoundId, position: Vector3, key: string): void {
	playDefAt(SOUNDS[id], position, `${id}@${key}`);
}

/** Like playSoundAt, for a sound definition (a machine's own sound, decision 051). */
export function playDefAt(def: SoundDef, position: Vector3, throttleKey: string): void {
	const id = `${def.assetId}@${def.speed ?? 1}`;
	const now = os.clock();
	if (def.assetId === "" || now - (lastPlayed.get(throttleKey) ?? -math.huge) < def.minGap) {
		return;
	}
	lastPlayed.set(throttleKey, now);
	let pool = positional.get(id);
	if (pool === undefined) {
		pool = [];
		for (let i = 0; i < POSITIONAL_POOL_SIZE; i++) {
			const attachment = new Instance("Attachment");
			attachment.Name = `${id}_at_${i}`;
			const sound = new Instance("Sound");
			sound.SoundId = def.assetId;
			sound.Volume = def.volume;
			sound.PlaybackSpeed = def.speed ?? 1;
			sound.RollOffMinDistance = 15;
			sound.RollOffMaxDistance = POSITIONAL_MAX_DISTANCE;
			sound.Parent = attachment;
			attachment.Parent = game.Workspace.Terrain;
			pool.push(attachment);
		}
		positional.set(id, pool);
	}
	const index = nextIndex.get(`${id}@pos`) ?? 0;
	nextIndex.set(`${id}@pos`, (index + 1) % pool.size());
	const attachment = pool[index];
	attachment.WorldPosition = position;
	attachment.FindFirstChildOfClass("Sound")?.Play();
}
