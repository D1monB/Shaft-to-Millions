// Weapons (decision 074). Eight classes that really play differently, three weapons in each: a new weapon is one
// entry here (plus its name in config/i18n and, later, a model from the designer). No weapon is ever random or sold
// for Robux: every one is forged from ore, monster essence and money.
import type { OreId } from "./ores";

export type WeaponClassId = "sword" | "greatsword" | "daggers" | "spear" | "hammer" | "scythe" | "gauntlets" | "staff";

/** How the client draws a skill. The server only cares about the numbers. */
export type SkillVfx = "spin" | "lunge" | "slam" | "wave" | "bolt" | "storm";

/** Who a swing can hit: a cone from the player toward the nearest enemy. */
export interface AttackShape {
	/** Studs from the player to the target's edge. */
	readonly reach: number;
	/** Width of the cone in degrees; 360 hits all around. */
	readonly arcDegrees: number;
	readonly maxTargets: number;
}

export interface SkillDef {
	readonly shape: AttackShape;
	/** Times the weapon's damage. */
	readonly power: number;
	readonly cooldownSeconds: number;
	/** Enemies hit stand still this long. Bosses ignore stuns. */
	readonly stunSeconds: number;
	/** Studs an enemy is pushed away from the blow (0 = none). Bosses are never pushed. */
	readonly knockback: number;
	/** Part of the damage dealt that heals the player (0..1). */
	readonly lifesteal: number;
	readonly vfx: SkillVfx;
	readonly icon: string;
}

export type SkillId =
	| "whirl"
	| "blade_wave"
	| "cleave"
	| "earthsplit"
	| "flurry"
	| "shadow_step"
	| "pierce"
	| "sweep"
	| "ground_slam"
	| "meteor"
	| "reap"
	| "soul_harvest"
	| "uppercut"
	| "rapid_fists"
	| "orb_burst"
	| "star_rain";

function skill(
	vfx: SkillVfx,
	icon: string,
	reach: number,
	arcDegrees: number,
	maxTargets: number,
	power: number,
	cooldownSeconds: number,
	stunSeconds = 0,
	lifesteal = 0,
	knockback = 0,
): SkillDef {
	return {
		shape: { reach, arcDegrees, maxTargets },
		power,
		cooldownSeconds,
		stunSeconds,
		lifesteal,
		knockback,
		vfx,
		icon,
	};
}

// Columns: look, icon, reach, arc, targets, power, cooldown, stun, lifesteal, knockback.
export const SKILLS: { readonly [K in SkillId]: SkillDef } = {
	whirl: skill("spin", "🌀", 11, 360, 8, 1.6, 7),
	blade_wave: skill("wave", "🌊", 28, 40, 6, 2.2, 11),
	cleave: skill("spin", "⚒️", 14, 180, 8, 2.4, 8, 0.5),
	earthsplit: skill("wave", "⚡", 30, 30, 8, 3, 14, 1),
	flurry: skill("spin", "✨", 8, 120, 3, 2.6, 6, 0.4),
	shadow_step: skill("lunge", "💨", 22, 60, 1, 4, 10, 0.5, 0, 8),
	pierce: skill("lunge", "🔱", 24, 24, 5, 2.3, 7),
	sweep: skill("spin", "🌪️", 15, 360, 8, 1.4, 11, 0.8),
	ground_slam: skill("slam", "💥", 13, 360, 10, 1.8, 9, 1.5),
	meteor: skill("storm", "☄️", 26, 90, 5, 3.2, 15, 0.8),
	reap: skill("spin", "🌙", 14, 220, 8, 1.9, 8, 0, 0.15),
	soul_harvest: skill("storm", "👻", 18, 360, 10, 1.7, 16, 0, 0.25),
	uppercut: skill("slam", "👊", 9, 90, 2, 3, 6, 1.2),
	rapid_fists: skill("spin", "🔥", 10, 140, 4, 3.4, 12),
	orb_burst: skill("bolt", "🔮", 34, 70, 5, 1.8, 8),
	star_rain: skill("storm", "🌠", 30, 360, 10, 2, 17, 0.6),
};

export interface WeaponClassDef {
	readonly shape: AttackShape;
	/** Seconds between two normal attacks. */
	readonly swingSeconds: number;
	/** Damage multipliers of the combo: the last hit is the heavy one. */
	readonly combo: ReadonlyArray<number>;
	readonly critChance: number;
	readonly critMultiplier: number;
	readonly skills: readonly [SkillId, SkillId];
	/** True: attacks are drawn as a flying bolt, not a blade arc. */
	readonly ranged: boolean;
	readonly icon: string;
}

export const WEAPON_CLASSES: { readonly [K in WeaponClassId]: WeaponClassDef } = {
	sword: {
		shape: { reach: 9, arcDegrees: 100, maxTargets: 3 },
		swingSeconds: 0.55,
		combo: [1, 1, 1.5],
		critChance: 0.1,
		critMultiplier: 1.8,
		skills: ["whirl", "blade_wave"],
		ranged: false,
		icon: "🗡️",
	},
	greatsword: {
		shape: { reach: 12, arcDegrees: 150, maxTargets: 5 },
		swingSeconds: 0.95,
		combo: [1, 1.2, 1.8],
		critChance: 0.08,
		critMultiplier: 2,
		skills: ["cleave", "earthsplit"],
		ranged: false,
		icon: "⚔️",
	},
	daggers: {
		shape: { reach: 7, arcDegrees: 90, maxTargets: 2 },
		swingSeconds: 0.32,
		combo: [1, 1, 1, 1.7],
		critChance: 0.25,
		critMultiplier: 2.2,
		skills: ["flurry", "shadow_step"],
		ranged: false,
		icon: "🔪",
	},
	spear: {
		shape: { reach: 15, arcDegrees: 40, maxTargets: 3 },
		swingSeconds: 0.65,
		combo: [1, 1.1, 1.6],
		critChance: 0.12,
		critMultiplier: 1.8,
		skills: ["pierce", "sweep"],
		ranged: false,
		icon: "🔱",
	},
	hammer: {
		shape: { reach: 10, arcDegrees: 200, maxTargets: 6 },
		swingSeconds: 1.15,
		combo: [1, 1.9],
		critChance: 0.05,
		critMultiplier: 2.2,
		skills: ["ground_slam", "meteor"],
		ranged: false,
		icon: "🔨",
	},
	scythe: {
		shape: { reach: 12, arcDegrees: 170, maxTargets: 5 },
		swingSeconds: 0.8,
		combo: [1, 1.1, 1.6],
		critChance: 0.1,
		critMultiplier: 1.9,
		skills: ["reap", "soul_harvest"],
		ranged: false,
		icon: "🌙",
	},
	gauntlets: {
		shape: { reach: 7, arcDegrees: 110, maxTargets: 2 },
		swingSeconds: 0.36,
		combo: [1, 1, 1, 1, 2],
		critChance: 0.12,
		critMultiplier: 1.8,
		skills: ["uppercut", "rapid_fists"],
		ranged: false,
		icon: "🥊",
	},
	staff: {
		shape: { reach: 32, arcDegrees: 30, maxTargets: 3 },
		swingSeconds: 0.7,
		combo: [1, 1, 1.4],
		critChance: 0.1,
		critMultiplier: 2,
		skills: ["orb_burst", "star_rain"],
		ranged: true,
		icon: "✨",
	},
};

export const WEAPON_CLASS_IDS: ReadonlyArray<WeaponClassId> = [
	"sword",
	"greatsword",
	"daggers",
	"spear",
	"hammer",
	"scythe",
	"gauntlets",
	"staff",
];

export function isWeaponClassId(value: unknown): value is WeaponClassId {
	return typeIs(value, "string") && (WEAPON_CLASSES as Record<string, unknown>)[value] !== undefined;
}

/** crystal: more crits. fire: burns. frost: slows. storm: jumps to one more enemy. */
export type WeaponElement = "none" | "crystal" | "fire" | "frost" | "storm";

export type WeaponRarity = "common" | "rare" | "epic" | "legendary" | "mythic";

export interface WeaponRecipe {
	readonly money: number;
	/** Taken from the bag. Kept small enough for the bag a player has by then. */
	readonly ores: Partial<Record<OreId, number>>;
	/** Monster essence, only earned by fighting. */
	readonly essence: number;
	/** The player's best cleared arena wave must be at least this. 0 = no gate. */
	readonly wave: number;
}

export interface WeaponDef {
	readonly id: string;
	readonly class: WeaponClassId;
	readonly rarity: WeaponRarity;
	/** Damage of a normal hit before the class combo. */
	readonly damage: number;
	readonly element: WeaponElement;
	/** Undefined: given to every player from the start. */
	readonly recipe?: WeaponRecipe;
	/** RGB of the placeholder model and the slash effect. Plain numbers so this file runs headless. */
	readonly color: readonly [number, number, number];
}

export const STARTER_WEAPON = "sword_rusty";

function weapon(
	id: string,
	classId: WeaponClassId,
	rarity: WeaponRarity,
	damage: number,
	element: WeaponElement,
	color: readonly [number, number, number],
	recipe?: WeaponRecipe,
): WeaponDef {
	return { id, class: classId, rarity, damage, element, color, recipe };
}

function cost(money: number, ores: Partial<Record<OreId, number>>, essence: number, wave: number): WeaponRecipe {
	return { money, ores, essence, wave };
}

// Damage is per hit: fast classes hit for less and slow ones for more, so a tier is worth about the same everywhere.
// Order is the forge order the "next weapon" hint follows.
export const WEAPONS: ReadonlyArray<WeaponDef> = [
	weapon("sword_rusty", "sword", "common", 12, "none", [178, 140, 110]),
	weapon("daggers_copper", "daggers", "common", 10, "none", [214, 120, 52], cost(150, { copper: 15 }, 4, 1)),
	weapon("greatsword_stone", "greatsword", "common", 26, "none", [150, 156, 172], cost(500, { copper: 25 }, 10, 3)),
	weapon("gauntlets_leather", "gauntlets", "common", 15, "none", [170, 110, 70], cost(600, { copper: 25 }, 12, 3)),
	weapon("hammer_miner", "hammer", "common", 34, "none", [140, 100, 70], cost(900, { copper: 25 }, 16, 4)),
	weapon("spear_iron", "spear", "rare", 27, "none", [185, 188, 196], cost(3_000, { iron: 20 }, 26, 5)),
	weapon("daggers_emberfang", "daggers", "rare", 15, "fire", [255, 110, 70], cost(4_500, { iron: 25 }, 32, 5)),
	weapon("staff_spark", "staff", "rare", 28, "storm", [255, 236, 120], cost(6_000, { iron: 25 }, 40, 6)),
	weapon("scythe_bone", "scythe", "rare", 34, "none", [230, 224, 200], cost(8_000, { iron: 25 }, 48, 7)),
	weapon("sword_crystal", "sword", "epic", 36, "crystal", [90, 216, 255], cost(18_000, { iron: 25 }, 75, 10)),
	weapon("gauntlets_ember", "gauntlets", "epic", 32, "fire", [255, 130, 50], cost(20_000, { iron: 25 }, 85, 10)),
	weapon("greatsword_frost", "greatsword", "epic", 68, "frost", [150, 220, 255], cost(24_000, { iron: 25 }, 95, 10)),
	weapon("spear_tide", "spear", "epic", 50, "frost", [60, 190, 220], cost(30_000, { iron: 25 }, 105, 12)),
	weapon("staff_glacier", "staff", "epic", 52, "frost", [130, 220, 255], cost(35_000, { iron: 25 }, 115, 12)),
	weapon("hammer_magma", "hammer", "epic", 90, "fire", [255, 100, 40], cost(40_000, { iron: 25 }, 130, 15)),
	weapon("sword_dawn", "sword", "legendary", 68, "fire", [255, 186, 60], cost(250_000, { silver: 25 }, 240, 20)),
	weapon(
		"daggers_night",
		"daggers",
		"legendary",
		37,
		"crystal",
		[120, 90, 220],
		cost(300_000, { silver: 25 }, 260, 20),
	),
	weapon(
		"gauntlets_comet",
		"gauntlets",
		"legendary",
		60,
		"storm",
		[120, 200, 255],
		cost(320_000, { silver: 25 }, 270, 20),
	),
	weapon("spear_thunder", "spear", "legendary", 92, "storm", [255, 232, 90], cost(380_000, { silver: 25 }, 290, 22)),
	weapon(
		"scythe_frostmoon",
		"scythe",
		"legendary",
		104,
		"frost",
		[170, 210, 255],
		cost(420_000, { silver: 25 }, 320, 25),
	),
	weapon("staff_prism", "staff", "legendary", 98, "crystal", [220, 130, 255], cost(450_000, { silver: 25 }, 340, 25)),
	weapon(
		"greatsword_titan",
		"greatsword",
		"mythic",
		185,
		"storm",
		[176, 104, 255],
		cost(2_500_000, { titanium: 25 }, 520, 30),
	),
	weapon(
		"hammer_worldcore",
		"hammer",
		"mythic",
		235,
		"crystal",
		[110, 240, 220],
		cost(3_000_000, { titanium: 25 }, 620, 35),
	),
	weapon("scythe_void", "scythe", "mythic", 210, "storm", [140, 60, 200], cost(3_500_000, { titanium: 25 }, 740, 40)),
];

/** Tempering (+1..+MAX_TEMPER) makes a forged weapon stronger. Never random, it cannot fail. */
export const MAX_TEMPER = 5;
export const TEMPER_DAMAGE_PER_LEVEL = 0.1;

/** The price of level 1; level N costs N times the essence and N*N times the money. */
export const TEMPER_COST: { readonly [K in WeaponRarity]: { readonly essence: number; readonly money: number } } = {
	common: { essence: 8, money: 200 },
	rare: { essence: 20, money: 1_500 },
	epic: { essence: 45, money: 9_000 },
	legendary: { essence: 110, money: 90_000 },
	mythic: { essence: 260, money: 800_000 },
};
