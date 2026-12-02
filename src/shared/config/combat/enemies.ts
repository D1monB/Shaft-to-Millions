// Arena enemies and their mutations (decision 074). A new enemy is one entry here; the designer's model goes to
// ServerStorage/EnemyTemplates/<id> (see docs/briefs/for-designer.md), until then a coloured placeholder is built.

import type { WorldId } from "../world/worlds";

export type EnemyId =
	| "crawler"
	| "brute"
	| "spitter"
	| "golem"
	| "crystal_tyrant"
	| "ember_colossus"
	| "brood_mother"
	| "goblin_digger"
	| "goblin_slinger"
	| "goblin_bomber"
	| "mud_slime"
	| "coal_slime"
	| "copper_slime"
	| "skeleton_shoveler"
	| "skeleton_shieldbearer"
	| "skeleton_lamplighter"
	| "cave_bat"
	| "screech_bat"
	| "ember_bat"
	| "cart_mimic"
	| "crate_mimic"
	| "ore_mimic"
	| "mole_foreman"
	| "goblin_king";

/** What a boss teaches: stepping out of a circle, finding the one safe place, or hugging the boss (or running far). */
export type BossPattern = "slam" | "safeField" | "ring";

/** melee: hits around itself. spit: marks the ground under the player. boss: both, in turns. */
export type EnemyBehaviour = "melee" | "spit" | "boss";

/**
 * Extra behaviours of the world mobs (docs/briefs/mobs-catalog.md). Each one is built in its own step (M2); until it
 * is, a mob that lists it still fights with its plain `behaviour`.
 */
export type EnemyTrait =
	| "ranged"
	| "charge"
	| "shield"
	| "splitter"
	| "healer"
	| "bomber"
	| "buffer"
	| "summoner"
	| "turret"
	| "ambush"
	| "burrow"
	| "flyer";

/** What the warning looks like on the ground: a circle around a spot, a lane from the mob, or a cone in front of it. */
export type WarningShape = "circle" | "line" | "cone";

/** One attack of a mob: the warning the player sees, the time to leave it, and the blow. */
export interface EnemyAttack {
	readonly shape: WarningShape;
	/** Circle: radius. Line: length. Cone: how far it reaches. Studs. */
	readonly reach: number;
	/** Line: width in studs. Cone: opening in degrees. Unused for a circle. */
	readonly width: number;
	/** Seconds between the warning and the hit. Never under MIN_WARNING_SECONDS. */
	readonly windupSeconds: number;
	/** Times the mob's own damage. */
	readonly damageShare: number;
	/** A circle goes under the victim (a thrown sack) or under the mob itself (a swing). Default: the mob. */
	readonly aim?: "victim" | "self";
}

/** One stage of a boss fight: from this share of health down, until the next phase starts. */
export interface PhaseDef {
	/** The phase starts when health falls to this share (the first phase is 1). */
	readonly fromHealthShare: number;
	/** Replaces the boss's usual attack list in this phase. */
	readonly attacks?: ReadonlyArray<EnemyAttack>;
	/** Replaces the boss's usual pattern in this phase. */
	readonly pattern?: BossPattern;
	/** Helpers that join once, when the phase starts. They pay nothing and leave with the boss. */
	readonly summons?: ReadonlyArray<{ readonly enemy: EnemyId; readonly count: number; readonly healthShare: number }>;
}

/** A shield: hits from inside its arc (360 = anywhere) do less damage. With `breakHits` it breaks after that many. */
export interface ShieldDef {
	readonly arcDegrees: number;
	/** Share of the damage blocked, 0..1. */
	readonly reduction: number;
	readonly breakHits?: number;
}

/** A mob that breaks into `count` weaker ones when defeated; the pieces pay nothing and do not split again. */
export interface SplitDef {
	readonly count: number;
	/** Share of the parent's full health that each piece has. */
	readonly healthShare: number;
}

/** An aura: mobs of this species within `radius` hit harder while the buffer lives. It does not stack. */
export interface BuffDef {
	readonly radius: number;
	/** Extra damage as a share: 0.3 = +30 %. */
	readonly damageBonus: number;
	readonly species: string;
}

export interface SummonDef {
	readonly enemy: EnemyId;
	readonly count: number;
	readonly everySeconds: number;
	readonly maxAlive: number;
	/** Share of the usual health of that enemy on the same wave. */
	readonly healthShare: number;
	/** Share of the caller's full health each living helper gives back per second. */
	readonly healPerSecond: number;
}

export interface EnemyDef {
	readonly health: number;
	/** Studs per second. Always slower than a walking player (16). */
	readonly speed: number;
	readonly damage: number;
	readonly behaviour: EnemyBehaviour;
	/** Starts an attack when the player is this close. */
	readonly attackRange: number;
	/** The red circle the player sees before the hit, in studs. */
	readonly attackRadius: number;
	/** Seconds between the red circle and the hit: the time to dodge or walk out. */
	readonly windupSeconds: number;
	readonly cooldownSeconds: number;
	/** Monster essence for each player who helped to defeat it. */
	readonly essence: number;
	/** Player experience for each player who helped: far more than for a piece of ore (decision 088). */
	readonly xp: number;
	/** Placeholder body: size in studs. */
	readonly size: number;
	readonly color: readonly [number, number, number];
	readonly boss: boolean;
	/** A boss that calls helpers which heal it while they live: they have to be dealt with first. */
	readonly summons?: SummonDef;
	/** How a boss attacks; undefined for other enemies. */
	readonly pattern?: BossPattern;
	/** The world it lives in. The seven arena mobs of the first design have none: they belong to the arena. */
	readonly world?: WorldId;
	/** The species of a world mob; the three subtypes of a species share it (and one base model). */
	readonly species?: string;
	/** Extra behaviours on top of `behaviour`. */
	readonly traits?: ReadonlyArray<EnemyTrait>;
	/** Stages of a boss fight. */
	readonly phases?: ReadonlyArray<PhaseDef>;
	/** Needed by the `buffer` trait. */
	readonly buff?: BuffDef;
	/** Needed by the `splitter` trait. */
	readonly split?: SplitDef;
	/** Needed by the `shield` trait. */
	readonly shield?: ShieldDef;
	/** Its attacks, in the order it uses them. Undefined: the one plain attack from attackRadius and windupSeconds. */
	readonly attacks?: ReadonlyArray<EnemyAttack>;
}

/** A warning shorter than this cannot be dodged on a phone with a slow connection (the arena rule is 0.6 s). */
export const MIN_WARNING_SECONDS = 0.5;

/** The attacks of a mob: its own list, or the one circle its old numbers describe. */
export function attacksOf(def: EnemyDef): ReadonlyArray<EnemyAttack> {
	return (
		def.attacks ?? [
			{ shape: "circle", reach: def.attackRadius, width: 0, windupSeconds: def.windupSeconds, damageShare: 1 },
		]
	);
}

/** The bosses of the arena in the order they come, then again from the start. */
export const ARENA_BOSSES: ReadonlyArray<EnemyId> = ["golem", "crystal_tyrant", "ember_colossus", "brood_mother"];

/**
 * The mobs the arena draws its waves from, by weight class, for each world that is open to it (decision 127: the arena
 * mixes the mobs of the worlds). Worlds join one by one in M6; until then only the first world's mobs fight.
 */
export const ARENA_MOB_POOLS: {
	readonly light: ReadonlyArray<EnemyId>;
	readonly ranged: ReadonlyArray<EnemyId>;
	readonly heavy: ReadonlyArray<EnemyId>;
} = {
	light: ["goblin_digger", "mud_slime", "coal_slime", "skeleton_shoveler", "cave_bat", "crate_mimic"],
	ranged: ["goblin_slinger", "goblin_bomber", "screech_bat"],
	heavy: ["copper_slime", "skeleton_shieldbearer", "skeleton_lamplighter", "ember_bat", "cart_mimic", "ore_mimic"],
};

export const ENEMIES: { readonly [K in EnemyId]: EnemyDef } = {
	crawler: {
		health: 32,
		speed: 11,
		damage: 7,
		behaviour: "melee",
		attackRange: 6,
		attackRadius: 6,
		windupSeconds: 0.8,
		cooldownSeconds: 2.2,
		essence: 1,
		xp: 12,
		size: 3,
		color: [140, 110, 200],
		boss: false,
	},
	brute: {
		health: 120,
		speed: 7,
		damage: 16,
		behaviour: "melee",
		attackRange: 8,
		attackRadius: 9,
		windupSeconds: 1.1,
		cooldownSeconds: 3,
		essence: 3,
		xp: 35,
		size: 5,
		color: [120, 130, 150],
		boss: false,
	},
	spitter: {
		health: 55,
		speed: 8,
		damage: 11,
		behaviour: "spit",
		attackRange: 36,
		attackRadius: 6,
		windupSeconds: 1.2,
		cooldownSeconds: 3.4,
		essence: 2,
		xp: 22,
		size: 3.5,
		color: [90, 190, 120],
		boss: false,
	},
	golem: {
		health: 700,
		speed: 6,
		damage: 22,
		behaviour: "boss",
		attackRange: 30,
		attackRadius: 13,
		windupSeconds: 1.3,
		cooldownSeconds: 2.6,
		essence: 15,
		xp: 180,
		size: 10,
		color: [90, 100, 130],
		boss: true,
		pattern: "slam",
	},
	crystal_tyrant: {
		health: 1_300,
		speed: 8,
		damage: 26,
		behaviour: "boss",
		attackRange: 34,
		attackRadius: 12,
		windupSeconds: 1.2,
		cooldownSeconds: 2.3,
		essence: 28,
		xp: 320,
		size: 11,
		color: [80, 220, 240],
		boss: true,
		pattern: "slam",
	},
	ember_colossus: {
		health: 1_100,
		speed: 5,
		damage: 24,
		behaviour: "boss",
		attackRange: 32,
		attackRadius: 12,
		windupSeconds: 1.3,
		cooldownSeconds: 2.6,
		essence: 22,
		xp: 260,
		size: 10.5,
		color: [235, 110, 40],
		boss: true,
		pattern: "safeField",
	},
	brood_mother: {
		health: 900,
		speed: 6,
		damage: 22,
		behaviour: "boss",
		attackRange: 30,
		attackRadius: 11,
		windupSeconds: 1.3,
		cooldownSeconds: 3,
		essence: 24,
		xp: 280,
		size: 10,
		color: [120, 200, 80],
		boss: true,
		pattern: "slam",
		summons: {
			enemy: "crawler",
			count: 2,
			everySeconds: 14,
			maxAlive: 4,
			healthShare: 0.5,
			// Four alive give back 0.8% a second: about what one player deals, so ignoring them stalls the fight.
			healPerSecond: 0.002,
		},
	},
	goblin_digger: {
		health: 34,
		speed: 11,
		damage: 7,
		behaviour: "melee",
		attackRange: 6,
		attackRadius: 6,
		windupSeconds: 0.8,
		cooldownSeconds: 2.2,
		essence: 1,
		xp: 12,
		size: 4.5,
		color: [110, 170, 80],
		boss: false,
		world: "mines",
		species: "goblin",
		traits: ["burrow"],
	},
	goblin_slinger: {
		health: 45,
		speed: 9,
		damage: 6,
		behaviour: "melee",
		attackRange: 26,
		attackRadius: 6,
		windupSeconds: 0.9,
		cooldownSeconds: 2.8,
		essence: 2,
		xp: 20,
		size: 4.5,
		color: [130, 185, 90],
		boss: false,
		world: "mines",
		species: "goblin",
		traits: ["ranged"],
		attacks: [{ shape: "line", reach: 28, width: 2.4, windupSeconds: 0.9, damageShare: 1 }],
	},
	goblin_bomber: {
		health: 50,
		speed: 8,
		damage: 10,
		behaviour: "spit",
		attackRange: 24,
		attackRadius: 6,
		windupSeconds: 1.2,
		cooldownSeconds: 3.2,
		essence: 2,
		xp: 20,
		size: 4.5,
		color: [150, 170, 70],
		boss: false,
		world: "mines",
		species: "goblin",
		traits: ["bomber"],
	},
	mud_slime: {
		health: 36,
		speed: 10,
		damage: 6,
		behaviour: "melee",
		attackRange: 6,
		attackRadius: 6,
		windupSeconds: 0.8,
		cooldownSeconds: 2.2,
		essence: 1,
		xp: 12,
		size: 3,
		color: [130, 95, 60],
		boss: false,
		world: "mines",
		species: "slime",
		traits: ["splitter"],
		split: { count: 2, healthShare: 0.3 },
	},
	coal_slime: {
		health: 32,
		speed: 11,
		damage: 6,
		behaviour: "melee",
		attackRange: 6,
		attackRadius: 6,
		windupSeconds: 0.8,
		cooldownSeconds: 2.2,
		essence: 1,
		xp: 12,
		size: 3,
		color: [60, 55, 60],
		boss: false,
		world: "mines",
		species: "slime",
	},
	copper_slime: {
		health: 90,
		speed: 8,
		damage: 9,
		behaviour: "melee",
		attackRange: 7,
		attackRadius: 7,
		windupSeconds: 0.9,
		cooldownSeconds: 2.6,
		essence: 3,
		xp: 32,
		size: 3.5,
		color: [205, 125, 70],
		boss: false,
		world: "mines",
		species: "slime",
		traits: ["shield"],
		shield: { arcDegrees: 360, reduction: 0.5, breakHits: 3 },
	},
	skeleton_shoveler: {
		health: 38,
		speed: 10,
		damage: 7,
		behaviour: "melee",
		attackRange: 7,
		attackRadius: 7,
		windupSeconds: 0.8,
		cooldownSeconds: 2.2,
		essence: 1,
		xp: 12,
		size: 4.5,
		color: [220, 215, 195],
		boss: false,
		world: "mines",
		species: "skeleton",
	},
	skeleton_shieldbearer: {
		health: 110,
		speed: 8,
		damage: 12,
		behaviour: "melee",
		attackRange: 12,
		attackRadius: 6,
		windupSeconds: 0.9,
		cooldownSeconds: 3,
		essence: 3,
		xp: 32,
		size: 4.5,
		color: [190, 185, 170],
		boss: false,
		world: "mines",
		species: "skeleton",
		traits: ["shield", "charge"],
		attacks: [{ shape: "line", reach: 10, width: 3, windupSeconds: 0.9, damageShare: 1 }],
		shield: { arcDegrees: 120, reduction: 0.75 },
	},
	skeleton_lamplighter: {
		health: 75,
		speed: 8,
		damage: 7,
		behaviour: "melee",
		attackRange: 7,
		attackRadius: 7,
		windupSeconds: 1,
		cooldownSeconds: 2.8,
		essence: 3,
		xp: 32,
		size: 4.5,
		color: [235, 215, 140],
		boss: false,
		world: "mines",
		species: "skeleton",
		traits: ["buffer"],
		buff: { radius: 14, damageBonus: 0.3, species: "skeleton" },
	},
	cave_bat: {
		health: 26,
		speed: 13,
		damage: 6,
		behaviour: "melee",
		attackRange: 6,
		attackRadius: 5,
		windupSeconds: 0.9,
		cooldownSeconds: 2.2,
		essence: 1,
		xp: 12,
		size: 3,
		color: [140, 115, 95],
		boss: false,
		world: "mines",
		species: "bat",
		traits: ["flyer"],
	},
	screech_bat: {
		health: 48,
		speed: 12,
		damage: 6,
		behaviour: "melee",
		attackRange: 12,
		attackRadius: 8,
		windupSeconds: 1,
		cooldownSeconds: 3,
		essence: 2,
		xp: 20,
		size: 3,
		color: [150, 100, 190],
		boss: false,
		world: "mines",
		species: "bat",
		traits: ["flyer", "ranged"],
	},
	ember_bat: {
		health: 60,
		speed: 9,
		damage: 9,
		behaviour: "melee",
		attackRange: 7,
		attackRadius: 6,
		windupSeconds: 0.9,
		cooldownSeconds: 2.4,
		essence: 3,
		xp: 32,
		size: 3.5,
		color: [120, 70, 55],
		boss: false,
		world: "mines",
		species: "bat",
		traits: ["flyer"],
	},
	cart_mimic: {
		health: 100,
		speed: 9,
		damage: 13,
		behaviour: "melee",
		attackRange: 16,
		attackRadius: 6,
		windupSeconds: 1,
		cooldownSeconds: 3.2,
		essence: 3,
		xp: 32,
		size: 4.5,
		color: [130, 90, 60],
		boss: false,
		world: "mines",
		species: "mimic",
		traits: ["ambush", "charge"],
		attacks: [{ shape: "line", reach: 22, width: 3.5, windupSeconds: 1, damageShare: 1 }],
	},
	crate_mimic: {
		health: 40,
		speed: 9,
		damage: 9,
		behaviour: "melee",
		attackRange: 5,
		attackRadius: 6,
		windupSeconds: 0.9,
		cooldownSeconds: 2.4,
		essence: 1,
		xp: 12,
		size: 4,
		color: [170, 125, 70],
		boss: false,
		world: "mines",
		species: "mimic",
		traits: ["ambush"],
	},
	ore_mimic: {
		health: 120,
		speed: 7,
		damage: 14,
		behaviour: "melee",
		attackRange: 7,
		attackRadius: 8,
		windupSeconds: 1,
		cooldownSeconds: 3,
		essence: 3,
		xp: 32,
		size: 4.5,
		color: [120, 120, 130],
		boss: false,
		world: "mines",
		species: "mimic",
		traits: ["ambush"],
	},
	mole_foreman: {
		health: 420,
		speed: 8,
		damage: 18,
		behaviour: "boss",
		attackRange: 12,
		attackRadius: 9,
		windupSeconds: 1.1,
		cooldownSeconds: 3,
		essence: 8,
		xp: 120,
		size: 7,
		color: [150, 110, 80],
		boss: true,
		pattern: "slam",
		world: "mines",
		species: "mole",
	},
	// The boss of world 1 (decision 127). Three phases: scepter and sacks, the throne cart with helpers, the gold rush.
	goblin_king: {
		health: 900,
		speed: 7,
		damage: 20,
		behaviour: "boss",
		attackRange: 14,
		attackRadius: 9,
		windupSeconds: 1.2,
		cooldownSeconds: 3,
		essence: 15,
		xp: 200,
		size: 10,
		color: [200, 160, 60],
		boss: true,
		world: "mines",
		species: "goblin_king",
		traits: ["charge"],
		phases: [
			{
				fromHealthShare: 1,
				attacks: [
					{ shape: "circle", reach: 9, width: 0, windupSeconds: 1.2, damageShare: 1 },
					{ shape: "circle", reach: 6, width: 0, windupSeconds: 1, damageShare: 0.8, aim: "victim" },
				],
			},
			{
				fromHealthShare: 0.6,
				attacks: [
					{ shape: "line", reach: 26, width: 4, windupSeconds: 1.1, damageShare: 1.2 },
					{ shape: "circle", reach: 9, width: 0, windupSeconds: 1.2, damageShare: 1 },
				],
				summons: [
					{ enemy: "goblin_slinger", count: 2, healthShare: 0.6 },
					{ enemy: "goblin_bomber", count: 1, healthShare: 0.6 },
				],
			},
			{ fromHealthShare: 0.25, pattern: "safeField" },
		],
	},
};

export type MutationId = "golden" | "giant" | "swift";

export interface MutationDef {
	readonly health: number;
	readonly speed: number;
	readonly scale: number;
	/** Multiplies the essence. */
	readonly essence: number;
	/** Adds this share of the wave's money to the wave pot. */
	readonly moneyBonus: number;
	readonly color: readonly [number, number, number];
	readonly icon: string;
}

/** A rare stronger enemy worth more. It is a free gameplay surprise: nothing sold changes its chance. */
export const MUTATIONS: { readonly [K in MutationId]: MutationDef } = {
	golden: { health: 1.6, speed: 1, scale: 1.1, essence: 3, moneyBonus: 0.5, color: [255, 200, 58], icon: "💰" },
	giant: { health: 2.6, speed: 0.85, scale: 1.6, essence: 2, moneyBonus: 0.2, color: [220, 80, 80], icon: "💪" },
	swift: { health: 0.9, speed: 1.35, scale: 0.85, essence: 2, moneyBonus: 0.15, color: [90, 255, 190], icon: "💨" },
};

export const MUTATION_IDS: ReadonlyArray<MutationId> = ["golden", "giant", "swift"];
