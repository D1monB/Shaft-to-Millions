// The seven kinds of particle the fight is dressed with (docs/briefs/combat-assets.md). Each is a recipe for a Roblox
// ParticleEmitter: the picture, how long it lives, how fast it flies, how it grows and fades. The colours are NOT here:
// they come from the weapon's element and the skill (config/element-looks.ts), so one recipe serves every element.
// Visual only. The numbers are starting points for a Play test.
import type { CombatArtName } from "./combat-art";

export type ParticleKind = "spark" | "ember" | "shard" | "leaf" | "bolt" | "mote" | "smoke";

export interface ParticleKindDef {
	/** The uploaded picture to use; an empty slot falls back to `fallback`, which ships with Roblox. */
	readonly art: CombatArtName;
	/** Used when `art` has no picture yet (its slot is empty) but this one has; then `fallback`. */
	readonly then?: CombatArtName;
	readonly fallback: string;
	/** [min, max] seconds a particle lives. */
	readonly lifetime: readonly [number, number];
	/** [min, max] studs per second at the start. */
	readonly speed: readonly [number, number];
	/** Size at birth and at death, in studs. */
	readonly size: readonly [number, number];
	/** Downward pull in studs per second squared; negative lifts the particle up (embers, smoke). */
	readonly gravity: number;
	readonly drag: number;
	/** 0 = lit by the scene, 1 = glows on its own. */
	readonly glow: number;
	/** Transparency at birth (it always ends fully transparent). */
	readonly startTransparency: number;
	/** Streaks along their flight direction instead of facing the camera. */
	readonly stretch: boolean;
	/** The most a particle spins, degrees per second. */
	readonly spin: number;
}

const SPARKLES = "rbxasset://textures/particles/sparkles_main.dds";
const SMOKE = "rbxasset://textures/particles/smoke_main.dds";

export const PARTICLE_KINDS: { readonly [K in ParticleKind]: ParticleKindDef } = {
	// A short bright streak that flies off the point of impact and falls.
	spark: {
		art: "spark_streak",
		fallback: SPARKLES,
		lifetime: [0.18, 0.34],
		speed: [26, 52],
		size: [1.3, 0.2],
		gravity: 34,
		drag: 2,
		glow: 1,
		startTransparency: 0,
		stretch: true,
		spin: 0,
	},
	// A glowing dot that rises slowly and goes out: fire, afterglow.
	ember: {
		art: "hit_flash_glow",
		fallback: SPARKLES,
		lifetime: [0.55, 1],
		speed: [5, 12],
		size: [0.7, 0],
		gravity: -14,
		drag: 1.5,
		glow: 0.9,
		startTransparency: 0.1,
		stretch: false,
		spin: 90,
	},
	// A chunky fragment thrown out and pulled down: crystal and ice breaking.
	shard: {
		art: "crystal_shard",
		then: "spark_streak",
		fallback: SPARKLES,
		lifetime: [0.38, 0.7],
		speed: [14, 30],
		size: [1, 0.3],
		gravity: 46,
		drag: 0.5,
		glow: 0.35,
		startTransparency: 0,
		stretch: false,
		spin: 420,
	},
	// A soft curl that drifts and turns: nature.
	leaf: {
		art: "leaf_shard",
		then: "energy_swirl",
		fallback: SPARKLES,
		lifetime: [0.7, 1.1],
		speed: [6, 14],
		size: [1.1, 0.4],
		gravity: -3,
		drag: 2.5,
		glow: 0.25,
		startTransparency: 0.1,
		stretch: false,
		spin: 200,
	},
	// A very fast, very short line: lightning.
	bolt: {
		art: "spark_streak",
		fallback: SPARKLES,
		lifetime: [0.09, 0.17],
		speed: [60, 95],
		size: [2.2, 0.4],
		gravity: 0,
		drag: 0,
		glow: 1,
		startTransparency: 0,
		stretch: true,
		spin: 0,
	},
	// A faint mote that hangs where the blade passed.
	mote: {
		art: "hit_flash_glow",
		fallback: SPARKLES,
		lifetime: [0.7, 1.2],
		speed: [1, 4],
		size: [0.8, 0],
		gravity: -2,
		drag: 3,
		glow: 1,
		startTransparency: 0.35,
		stretch: false,
		spin: 60,
	},
	// Dark soft puffs for shadow and the heavy scythe.
	smoke: {
		art: "soft_smoke_puff",
		fallback: SMOKE,
		lifetime: [0.5, 0.85],
		speed: [2, 6],
		size: [2, 5],
		gravity: -4,
		drag: 2,
		glow: 0,
		startTransparency: 0.55,
		stretch: false,
		spin: 40,
	},
};

export const PARTICLE_KIND_IDS: ReadonlyArray<ParticleKind> = [
	"spark",
	"ember",
	"shard",
	"leaf",
	"bolt",
	"mote",
	"smoke",
];
