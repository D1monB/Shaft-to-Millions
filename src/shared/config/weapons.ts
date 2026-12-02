// Weapons (decisions 074 and 127). Four classes that really play differently, ten tiers each, tied to the worlds: a new weapon is one
// entry here (plus its name in config/i18n and, later, a model from the designer). No weapon is ever random or sold
// for Robux: every one is forged from ore, monster essence and money.
import type { OreId } from "./ores";
import { weaponTierStats } from "./weapon-tiers";

export type WeaponClassId = "sword" | "daggers" | "spear" | "scythe";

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
};

export const WEAPON_CLASS_IDS: ReadonlyArray<WeaponClassId> = ["sword", "daggers", "spear", "scythe"];

export function isWeaponClassId(value: unknown): value is WeaponClassId {
	return typeIs(value, "string") && (WEAPON_CLASSES as Record<string, unknown>)[value] !== undefined;
}

/** crystal: more crits. fire: burns. frost: slows. storm: jumps to one more enemy. nature: heals a little per hit. */
export type WeaponElement = "none" | "crystal" | "fire" | "frost" | "storm" | "nature";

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

export const STARTER_WEAPON = "sword_pickiron";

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
/** Rarity of each tier: the worlds' tiers are fixed by the catalog (decision 127). */
const TIER_RARITY: ReadonlyArray<WeaponRarity> = [
	"common",
	"common",
	"rare",
	"rare",
	"epic",
	"epic",
	"legendary",
	"legendary",
	"mythic",
	"mythic",
];

/**
 * Ore of each tier's recipe. Until each world has its own ores (ores catalog), the six existing ores stand in, so the
 * recipe still matches the bag a player has by then.
 */
const TIER_ORE: ReadonlyArray<OreId> = [
	"copper",
	"copper",
	"iron",
	"iron",
	"silver",
	"silver",
	"gold",
	"gold",
	"titanium",
	"iridium",
];

/** One weapon of a class at a tier: damage, price and recipe come from the tier formula, never typed by hand. */
function tiered(
	id: string,
	classId: WeaponClassId,
	tier: number,
	element: WeaponElement,
	color: readonly [number, number, number],
	free = false,
): WeaponDef {
	const stats = weaponTierStats(tier, classId);
	if (stats === undefined) {
		error(`weapon ${id}: bad tier ${tier} or class ${classId}`);
	}
	const recipe = free
		? undefined
		: cost(stats.money, { [TIER_ORE[tier - 1]]: stats.oreAmount }, stats.essence, stats.wave);
	return weapon(id, classId, TIER_RARITY[tier - 1], stats.damage, element, color, recipe);
}

// 4 classes x 10 tiers (docs/briefs/weapons-catalog.md). Order is the forge order the "next weapon" hint follows:
// by tier, and inside a tier sword, daggers, spear, scythe. Tier 1 sword is the free starter.
export const WEAPONS: ReadonlyArray<WeaponDef> = [
	tiered("sword_pickiron", "sword", 1, "none", [150, 140, 135], true),
	tiered("daggers_chisel", "daggers", 1, "none", [175, 170, 165]),
	tiered("spear_railspike", "spear", 1, "none", [140, 130, 120]),
	tiered("scythe_shaftreaper", "scythe", 1, "none", [150, 110, 80]),
	tiered("sword_lanternbrand", "sword", 2, "fire", [255, 150, 60]),
	tiered("daggers_coalspark", "daggers", 2, "fire", [255, 120, 50]),
	tiered("spear_drillpoint", "spear", 2, "fire", [255, 140, 70]),
	tiered("scythe_coalcrescent", "scythe", 2, "fire", [240, 100, 40]),
	tiered("sword_glimmer", "sword", 3, "crystal", [150, 215, 255]),
	tiered("daggers_shardwhisper", "daggers", 3, "crystal", [90, 190, 255]),
	tiered("spear_geodelance", "spear", 3, "crystal", [120, 200, 255]),
	tiered("scythe_quartzmoon", "scythe", 3, "crystal", [130, 200, 245]),
	tiered("sword_echofang", "sword", 4, "crystal", [180, 110, 255]),
	tiered("daggers_prismfang", "daggers", 4, "crystal", [200, 130, 255]),
	tiered("spear_choirpike", "spear", 4, "crystal", [170, 120, 240]),
	tiered("scythe_duskwing", "scythe", 4, "crystal", [150, 90, 220]),
	tiered("sword_rootwarden", "sword", 5, "nature", [140, 230, 80]),
	tiered("daggers_thornkiss", "daggers", 5, "nature", [110, 210, 90]),
	tiered("spear_sporelance", "spear", 5, "nature", [90, 230, 200]),
	tiered("scythe_bloomreaper", "scythe", 5, "nature", [240, 130, 190]),
	tiered("sword_runeoath", "sword", 6, "storm", [60, 220, 210]),
	tiered("daggers_cogtooth", "daggers", 6, "storm", [190, 140, 70]),
	tiered("spear_sentinelreach", "spear", 6, "storm", [70, 210, 200]),
	tiered("scythe_hourglass", "scythe", 6, "storm", [210, 160, 80]),
	tiered("sword_cinderheart", "sword", 7, "fire", [255, 90, 30]),
	tiered("daggers_emberwing", "daggers", 7, "fire", [255, 170, 40]),
	tiered("spear_magmafall", "spear", 7, "fire", [255, 80, 20]),
	tiered("scythe_infernal", "scythe", 7, "fire", [230, 60, 20]),
	tiered("sword_glaciervow", "sword", 8, "frost", [160, 230, 255]),
	tiered("daggers_frostbite", "daggers", 8, "frost", [190, 240, 255]),
	tiered("spear_aurorapike", "spear", 8, "frost", [140, 255, 200]),
	tiered("scythe_frostmoon", "scythe", 8, "frost", [170, 210, 255]),
	tiered("sword_starforge", "sword", 9, "storm", [160, 200, 255]),
	tiered("daggers_nullshard", "daggers", 9, "storm", [90, 70, 130]),
	tiered("spear_reactorlance", "spear", 9, "storm", [255, 120, 200]),
	tiered("scythe_void", "scythe", 9, "storm", [140, 60, 200]),
	tiered("sword_worldseam", "sword", 10, "crystal", [255, 110, 230]),
	tiered("daggers_eclipse", "daggers", 10, "crystal", [255, 205, 80]),
	tiered("spear_axis", "spear", 10, "crystal", [255, 255, 200]),
	tiered("scythe_lastlight", "scythe", 10, "crystal", [255, 235, 150]),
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

/** Weapons of the old design (decision 127). Nobody owns them yet; a save that still lists one has them dropped. */
export const REMOVED_WEAPON_IDS: ReadonlySet<string> = new Set([
	"sword_rusty",
	"sword_crystal",
	"sword_dawn",
	"daggers_copper",
	"daggers_emberfang",
	"daggers_night",
	"greatsword_stone",
	"greatsword_frost",
	"greatsword_titan",
	"gauntlets_leather",
	"gauntlets_ember",
	"gauntlets_comet",
	"hammer_miner",
	"hammer_magma",
	"hammer_worldcore",
	"spear_iron",
	"spear_tide",
	"spear_thunder",
	"scythe_bone",
	"staff_spark",
	"staff_glacier",
	"staff_prism",
]);

/** Classes removed together with them: their mastery is dropped from a save. */
export const REMOVED_WEAPON_CLASSES: ReadonlyArray<string> = ["greatsword", "hammer", "gauntlets", "staff"];
