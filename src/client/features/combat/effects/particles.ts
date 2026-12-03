// Particle bursts for the fight: sparks, embers, shards, leaves, bolts, motes and smoke (config/particle-kinds.ts).
// A few "hosts" (an invisible anchored part holding one emitter per kind) are pooled and reused, so a long fight on a
// phone makes no new instances. When all hosts are busy a burst is simply skipped: a particle is never worth a stutter.
import { ReplicatedStorage, Workspace } from "@rbxts/services";
import { COMBAT_ART } from "shared/config/animation/combat-art";
import { Palette, ParticleMix } from "shared/config/animation/element-looks";
import { PARTICLE_KINDS, PARTICLE_KIND_IDS, ParticleKind } from "shared/config/animation/particle-kinds";
import { Rgb } from "shared/config/animation/skill-looks";
import { isLessEffects } from "client/features/settings";
import { combatTexture } from "./combat-textures";

/** Hosts alive at once. More bursts than this in the same second are dropped. */
const MAX_HOSTS = 14;
/** The most particles one burst may make, whatever the table and the size multiplier say. */
const MAX_PER_KIND = 14;
/** A burst's host is kept this long after its slowest particle dies. */
const SLACK_SECONDS = 0.15;
const STUDIO_EMITTERS: Partial<Record<ParticleKind, string>> = { spark: "Edges", shard: "Shards", mote: "Charge" };

interface Host {
	readonly part: Part;
	readonly emitters: Map<ParticleKind, ParticleEmitter>;
}

const free: Host[] = [];
let alive = 0;

function sequence(from: number, to: number, startTransparency: number): [NumberSequence, NumberSequence] {
	return [
		new NumberSequence([new NumberSequenceKeypoint(0, from), new NumberSequenceKeypoint(1, to)]),
		new NumberSequence([
			new NumberSequenceKeypoint(0, startTransparency),
			new NumberSequenceKeypoint(0.6, math.min(1, startTransparency + 0.25)),
			new NumberSequenceKeypoint(1, 1),
		]),
	];
}

function makeEmitter(kind: ParticleKind, host: Part): ParticleEmitter {
	const def = PARTICLE_KINDS[kind];
	const templateName = STUDIO_EMITTERS[kind];
	const template =
		templateName === undefined
			? undefined
			: ReplicatedStorage.FindFirstChild("CombatScenes")?.FindFirstChild("Effects")?.FindFirstChild(templateName);
	const authored = template?.IsA("ParticleEmitter") ? template : undefined;
	const emitter = authored?.Clone() ?? new Instance("ParticleEmitter");
	emitter.Name = kind;
	emitter.Enabled = false;
	emitter.Rate = 0;
	emitter.LockedToPart = false;
	const second = def.then === undefined ? "" : COMBAT_ART[def.then];
	emitter.Texture = COMBAT_ART[def.art] !== "" ? COMBAT_ART[def.art] : second !== "" ? second : def.fallback;
	if (authored === undefined) {
		emitter.Lifetime = new NumberRange(def.lifetime[0], def.lifetime[1]);
		emitter.Speed = new NumberRange(def.speed[0], def.speed[1]);
		emitter.Drag = def.drag;
		emitter.LightEmission = def.glow;
	}
	const [size, transparency] = sequence(def.size[0], def.size[1], def.startTransparency);
	emitter.Size = size;
	emitter.Transparency = transparency;
	emitter.Acceleration = new Vector3(0, -def.gravity, 0);
	emitter.LightInfluence = 0;
	emitter.Rotation = new NumberRange(0, 360);
	emitter.RotSpeed = new NumberRange(-def.spin, def.spin);
	emitter.Orientation = def.stretch
		? Enum.ParticleOrientation.VelocityParallel
		: Enum.ParticleOrientation.FacingCamera;
	emitter.Shape = Enum.ParticleEmitterShape.Box;
	emitter.ShapeInOut = Enum.ParticleEmitterShapeInOut.Outward;
	emitter.Parent = host;
	return emitter;
}

function takeHost(): Host | undefined {
	const pooled = free.pop();
	if (pooled !== undefined) {
		return pooled;
	}
	if (alive >= MAX_HOSTS) {
		return undefined;
	}
	const part = new Instance("Part");
	part.Anchored = true;
	part.CanCollide = false;
	part.CanTouch = false;
	part.CanQuery = false;
	part.CastShadow = false;
	part.Transparency = 1;
	const emitters = new Map<ParticleKind, ParticleEmitter>();
	for (const kind of PARTICLE_KIND_IDS) {
		emitters.set(kind, makeEmitter(kind, part));
	}
	alive += 1;
	return { part, emitters };
}

const rgb = (color: Rgb): Color3 => Color3.fromRGB(color[0], color[1], color[2]);

export interface BurstShape {
	/** Where the burst sits and which way "forward" is (the particles fly along its look direction). */
	readonly at: CFrame;
	/** The box particles are born in; a wide flat box paints a line or an arc. */
	readonly size: Vector3;
	/** Half-angle of the cone the particles spread in, degrees. */
	readonly spread: number;
	/** 1 = the table's counts; a finisher or crit passes more, other players' blows fewer. */
	readonly amount: number;
}

/**
 * Throws a mix of particles in a palette (core to edge colour). Does nothing
 * with "fewer effects", with a bad amount, or when every host is busy.
 */
export function burst(shape: BurstShape, mix: ReadonlyArray<ParticleMix>, palette: Palette): void {
	if (isLessEffects() || !(shape.amount > 0) || shape.amount === math.huge) {
		return;
	}
	const host = takeHost();
	if (host === undefined) {
		return;
	}
	const core = rgb(palette.core);
	const edge = rgb(palette.edge);
	const colors = new ColorSequence([
		new ColorSequenceKeypoint(0, core),
		new ColorSequenceKeypoint(0.45, edge),
		new ColorSequenceKeypoint(1, edge.Lerp(Color3.fromRGB(0, 0, 0), 0.55)),
	]);
	host.part.Size = new Vector3(math.max(shape.size.X, 0.2), math.max(shape.size.Y, 0.2), math.max(shape.size.Z, 0.2));
	host.part.CFrame = shape.at;
	host.part.Parent = Workspace.Terrain;
	let longest = 0;
	for (const entry of mix) {
		const emitter = host.emitters.get(entry.kind);
		if (emitter === undefined) {
			continue;
		}
		const count = math.clamp(math.round(entry.count * shape.amount), 0, MAX_PER_KIND);
		if (count === 0) {
			continue;
		}
		emitter.Color = colors;
		if (entry.kind === "spark") {
			const texture = combatTexture("directional_sparks_v2");
			if (texture !== "") emitter.Texture = texture;
		} else if (entry.kind === "mote") {
			const texture = combatTexture("contact_flash_v2");
			if (texture !== "") emitter.Texture = texture;
		}
		emitter.EmissionDirection = Enum.NormalId.Front;
		emitter.SpreadAngle = new Vector2(shape.spread, shape.spread);
		emitter.Emit(count);
		longest = math.max(longest, emitter.Lifetime.Max);
	}
	task.delay(longest + SLACK_SECONDS, () => {
		host.part.Parent = undefined;
		free.push(host);
	});
}
