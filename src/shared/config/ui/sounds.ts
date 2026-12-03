// Sound effects. Client only plays them; nothing here affects game rules.
// RULE (CLAUDE.md): only audio we have the right to use: our own uploads, or Creator Store sounds from libraries
// licensed to Roblox creators (ProSoundEffects, RBLXEssentials). Never paste an id of a game rip ("Windows error",
// sounds from other games). An empty assetId keeps the sound silent.
import type { OreId } from "../world/ores";
import type { SkillId } from "../combat/weapons";

export type SoundId =
	| "hit"
	| "hitLight"
	| "hitHeavy"
	| "hitSkill"
	| "swingLight"
	| "finisher"
	| "crit"
	| "skill"
	| "skillQ"
	| "skillE"
	| "skillWide"
	| "skillHeavy"
	| "skillWhirl"
	| "skillBladeWave"
	| "skillPierce"
	| "skillSweep"
	| "skillReap"
	| "skillSoulHarvest"
	| "dash"
	| "success"
	| "error"
	| "chestOpen"
	| "chestRare"
	| "machineStart"
	| "machineDone"
	| "machineCollect"
	| "machineWork";

export interface SoundDef {
	/** "rbxassetid://<number>" or "" (silent). */
	readonly assetId: string;
	/** 0..1 */
	readonly volume: number;
	/** Minimum seconds between two plays, so spam (fast swings, many toasts) never turns into noise. */
	readonly minGap: number;
	/** Pitch and speed, 1 = original. Lets one licensed sound give several distinct ore sounds. */
	readonly speed?: number;
	/** Random pitch spread per play, as a fraction (0.08 = speed x 0.92..1.08), so fast series do not sound copy-pasted. */
	readonly speedSpread?: number;
	/** Random volume spread per play, as a fraction (0.1 = volume x 0.9..1.1). */
	readonly volumeSpread?: number;
}

export const COMBAT_SKILL_CAST: Readonly<Record<SkillId, SoundId>> = {
	whirl: "skillWhirl",
	blade_wave: "skillBladeWave",
	flurry: "skillQ",
	shadow_step: "skillE",
	pierce: "skillPierce",
	sweep: "skillSweep",
	reap: "skillReap",
	soul_harvest: "skillSoulHarvest",
};

/** The widest spreads allowed: more than this and one sound stops being recognisable. */
export const MAX_SPEED_SPREAD = 0.25;
export const MAX_VOLUME_SPREAD = 0.3;

// Licensed sources (Creator Store):
const METAL_HITS = "rbxassetid://9116651255"; // "Metal Hits 2 (SFX)", ProSoundEffects
const METAL_CLANG = "rbxassetid://9125819216"; // "Robot Impact Miscellaneous Metal Clangs", ProSoundEffects
const SHALE_LIGHT = "rbxassetid://9119050283"; // "Shale Break Low End Crackling Rock 1 (SFX)", ProSoundEffects
const ROCK_DROP_3 = "rbxassetid://9118587698"; // "Rock Drop On Concrete Drops Breaks 3 (SFX)", ProSoundEffects
const WHOOSH_FIRE = "rbxassetid://9120696702"; // "Whoosh By Airy Whomping Humming Rumbling 12 (SFX)", ProSoundEffects
const METAL_SWISH = "rbxassetid://9113102034"; // "Aluminum Swishes With Holes Singles 1 (SFX)", ProSoundEffects, 1.1 s
const SHIELD_CLANG_1 = "rbxassetid://9119072660"; // "Shield Clang As Hit Metal Sword Hubcap 1 (SFX)", ProSoundEffects, 0.8 s
const SHIELD_CLANG_2 = "rbxassetid://9119072674"; // "Shield Clang As Hit Metal Sword Hubcap 2 (SFX)", ProSoundEffects, 1.3 s
const QUICK_SLICE = "rbxassetid://9120972321"; // "Wood Whoosh Slicing Air Quick Swings 4 (SFX)", ProSoundEffects, 0.8 s
const METAL_BLINK = "rbxassetid://9119707271"; // "Swish Suck Reversed Metallic Swoosh Impact 2 (SFX)", ProSoundEffects, 1.1 s
const KARATE_WHOOSH = "rbxassetid://9126047581"; // "Synth Air Whoosh Cheesy Karate Style Swishes 13 (SFX)", ProSoundEffects, 0.4 s
const METAL_IMPACT_5 = "rbxassetid://9116684884"; // "Metal Impacts 5 (SFX)", ProSoundEffects, 2 s
const REWARD_RISE_1 = "rbxassetid://88130568524452"; // "SS_wobbleboxx_rewards_Rise01", RBLXEssentials
const REWARD_RISE_2 = "rbxassetid://97069579625373"; // "SS_wobbleboxx_rewards_Rise02", RBLXEssentials
const REWARD_RISE_3 = "rbxassetid://137298617974043"; // "SS_wobbleboxx_rewards_Rise03", RBLXEssentials
const REWARD_COIN = "rbxassetid://92486275191948"; // "SS_wobbleboxx_rewards_Coin01", RBLXEssentials
const REWARD_FX = "rbxassetid://138007687545003"; // "SS_wobbleboxx_rewards_FX01", RBLXEssentials
const REFINERY_A = "rbxassetid://9112839126"; // "Oil Refinery Ambience 1 (SFX)", ProSoundEffects, 31 s loop
const REFINERY_B = "rbxassetid://9112839293"; // "Oil Refinery Ambience 2 (SFX)", ProSoundEffects, 32 s loop
const REFINERY_C = "rbxassetid://9112839813"; // "Oil Refinery Ambience 1 (SFX)", ProSoundEffects (other take)
const ELECTRIC_ARC = "rbxassetid://9114236191"; // "Electric Arcing 2 (SFX)", ProSoundEffects
const ROBOT_BUZZ = "rbxassetid://9118575969"; // "Robot Zoom Low Pitch Rizzy Buzz Tone 10 (SFX)", ProSoundEffects

// Recorded CC0 foley from assets/combat/audio-v2.
const COMBAT_AUDIO = {
	skillQ: "rbxassetid://132785915289182",
	skillSoulHarvest: "rbxassetid://103079006137709",
	skillSweep: "rbxassetid://85644888692282",
	dash: "rbxassetid://119337678745768",
	skillE: "rbxassetid://140668909598454",
	skillWhirl: "rbxassetid://108028616216831",
	finisher: "rbxassetid://88577271498926",
	skillBladeWave: "rbxassetid://102231791926788",
	crit: "rbxassetid://98295496894130",
	skillReap: "rbxassetid://139524193932581",
	skillPierce: "rbxassetid://117190116322777",
	hitLight: "rbxassetid://113322545585290",
	hitHeavy: "rbxassetid://109150276258291",
	swingLight: "rbxassetid://104187628681201",
	hitSkill: "rbxassetid://140165091389765",
};

function combatSound(slot: keyof typeof COMBAT_AUDIO, fallback: SoundDef): SoundDef {
	const assetId = COMBAT_AUDIO[slot];
	// The new clips are cut to their intended length at native pitch.
	return assetId === "" ? fallback : { ...fallback, assetId, speed: 1 };
}

export const SOUNDS: { readonly [K in SoundId]: SoundDef } = {
	hit: { assetId: METAL_HITS, volume: 0.35, minGap: 0.08 },
	// Combat (decision 118): the same licensed whooshes and clangs, pitched apart.
	// Light swing: a short metal swish (sharp, like a blade); the finisher keeps the low whoosh, so they differ clearly.
	// Slots for the blade fight (decision 122). An EMPTY assetId is a free slot: the client then falls back to the older
	// sound next to it (hitLight/hitHeavy -> hit, skillQ/skillE -> the skill look's sound), so nothing goes silent.
	swingLight: combatSound("swingLight", {
		assetId: METAL_SWISH,
		volume: 0.3,
		minGap: 0.06,
		speed: 1.5,
		speedSpread: 0.08,
		volumeSpread: 0.12,
	}),
	finisher: combatSound("finisher", {
		assetId: WHOOSH_FIRE,
		volume: 0.46,
		minGap: 0.1,
		speed: 0.95,
		speedSpread: 0.05,
		volumeSpread: 0.08,
	}),
	hitLight: combatSound("hitLight", {
		assetId: SHIELD_CLANG_1,
		speed: 1.5,
		volume: 0.34,
		minGap: 0.05,
		speedSpread: 0.08,
		volumeSpread: 0.12,
	}),
	hitHeavy: combatSound("hitHeavy", {
		assetId: SHIELD_CLANG_2,
		speed: 0.85,
		volume: 0.6,
		minGap: 0.1,
		speedSpread: 0.06,
		volumeSpread: 0.1,
	}),
	// The blow of a skill (Q, E ...). Empty = the heavy hit sound; pick a bigger one when a sound is chosen.
	hitSkill: combatSound("hitSkill", { assetId: "", volume: 0.6, minGap: 0.12, speedSpread: 0.06, volumeSpread: 0.1 }),
	crit: combatSound("crit", {
		assetId: METAL_IMPACT_5,
		volume: 0.55,
		minGap: 0.1,
		speed: 1.2,
		speedSpread: 0.06,
		volumeSpread: 0.1,
	}),
	skill: { assetId: ELECTRIC_ARC, volume: 0.45, minGap: 0.15, speed: 1.2 },
	skillQ: combatSound("skillQ", { assetId: QUICK_SLICE, speed: 1.3, volume: 0.46, minGap: 0.15, speedSpread: 0.04 }),
	skillE: combatSound("skillE", { assetId: METAL_BLINK, speed: 1.2, volume: 0.46, minGap: 0.15, speedSpread: 0.04 }),
	// Wide skills (spin, lunge, wave): a long low whoosh, clearly different from the sharp electric zap above.
	skillWide: { assetId: WHOOSH_FIRE, volume: 0.55, minGap: 0.15, speed: 0.75 },
	// Heavy skills (slam, storm): a rock crash, so the ground-shaking skills sound heavy.
	skillHeavy: { assetId: ROCK_DROP_3, volume: 0.7, minGap: 0.2, speed: 0.8 },
	skillWhirl: { assetId: COMBAT_AUDIO.skillWhirl, volume: 0.46, minGap: 0.15, speedSpread: 0.04 },
	skillBladeWave: { assetId: COMBAT_AUDIO.skillBladeWave, volume: 0.45, minGap: 0.15, speedSpread: 0.04 },
	skillPierce: { assetId: COMBAT_AUDIO.skillPierce, volume: 0.43, minGap: 0.15, speedSpread: 0.04 },
	skillSweep: { assetId: COMBAT_AUDIO.skillSweep, volume: 0.47, minGap: 0.15, speedSpread: 0.04 },
	skillReap: { assetId: COMBAT_AUDIO.skillReap, volume: 0.47, minGap: 0.15, speedSpread: 0.04 },
	skillSoulHarvest: { assetId: COMBAT_AUDIO.skillSoulHarvest, volume: 0.48, minGap: 0.15, speedSpread: 0.04 },
	dash: combatSound("dash", { assetId: KARATE_WHOOSH, volume: 0.38, minGap: 0.15, speedSpread: 0.06 }),
	success: { assetId: REWARD_RISE_3, volume: 0.6, minGap: 0.2 },
	// Silent for now: no licensed error sound found yet.
	error: { assetId: "", volume: 0.6, minGap: 0.3 },
	chestOpen: { assetId: REWARD_FX, volume: 0.7, minGap: 0.3 },
	// Rare and better items get a bigger fanfare on top of the normal one.
	chestRare: { assetId: REWARD_RISE_2, volume: 0.8, minGap: 0.3 },
	machineStart: { assetId: WHOOSH_FIRE, volume: 0.35, minGap: 0.3 },
	machineDone: { assetId: REWARD_RISE_1, volume: 0.5, minGap: 1 },
	machineCollect: { assetId: REWARD_COIN, volume: 0.6, minGap: 0.2 },
	/** A line machine lets an item go (decision 049): positional, quiet, at most every 2 s per machine. */
	machineWork: { assetId: WHOOSH_FIRE, volume: 0.3, minGap: 2 },
};

/** The break sound of every ore: a different sound or pitch each, so the player hears what broke. */
export const ORE_BREAK_SOUNDS: { readonly [K in OreId]: SoundDef } = {
	copper: { assetId: ROCK_DROP_3, volume: 0.6, minGap: 0.1, speed: 1.05 },
	iron: { assetId: METAL_CLANG, volume: 0.5, minGap: 0.1, speed: 0.95 },
	silver: { assetId: METAL_CLANG, volume: 0.55, minGap: 0.1, speed: 1.15 },
	gold: { assetId: METAL_CLANG, volume: 0.6, minGap: 0.1, speed: 1.3 },
	titanium: { assetId: METAL_HITS, volume: 0.6, minGap: 0.1, speed: 1.15 },
	iridium: { assetId: SHALE_LIGHT, volume: 0.7, minGap: 0.1, speed: 1.4 },
};

export const SOUND_IDS: ReadonlyArray<SoundId> = [
	"hit",
	"hitLight",
	"hitHeavy",
	"hitSkill",
	"swingLight",
	"finisher",
	"crit",
	"skill",
	"skillQ",
	"skillE",
	"skillWide",
	"skillHeavy",
	"skillWhirl",
	"skillBladeWave",
	"skillPierce",
	"skillSweep",
	"skillReap",
	"skillSoulHarvest",
	"dash",
	"success",
	"error",
	"chestOpen",
	"chestRare",
	"machineStart",
	"machineDone",
	"machineCollect",
	"machineWork",
];

/** True for "" (silent) and "rbxassetid://<digits>". Anything else is a typo in the config. */
export function isValidAssetId(value: string): boolean {
	return value === "" || string.match(value, "^rbxassetid://%d+$")[0] !== undefined;
}

/**
 * Each line machine's own sound (decision 051): a quiet loop it always makes once bought (heard only nearby) and a
 * short sound when it lets an item go. Three licensed factory loops at different pitches plus the licensed one-shots
 * give twelve distinct machines: the crusher rumbles low, the laser whines high. Keys are LINE_MACHINES ids.
 */
export interface MachineSoundDef {
	readonly loop: SoundDef;
	readonly work: SoundDef;
}

const LOOP_VOLUME = 0.22;
const WORK_VOLUME = 0.35;
const WORK_GAP = 2;
const loop = (assetId: string, speed: number): SoundDef => ({ assetId, volume: LOOP_VOLUME, minGap: 0, speed });
const work = (assetId: string, speed: number): SoundDef => ({ assetId, volume: WORK_VOLUME, minGap: WORK_GAP, speed });

export const MACHINE_SOUNDS: { readonly [machineId: string]: MachineSoundDef | undefined } = {
	M01: { loop: loop(REFINERY_B, 1.25), work: work(WHOOSH_FIRE, 1.5) }, // Hydro Washer: hissing water
	M02: { loop: loop(REFINERY_A, 0.6), work: work(METAL_CLANG, 0.8) }, // Jaw Crusher: deep rumble, clank
	M03: { loop: loop(REFINERY_C, 1.5), work: work(ELECTRIC_ARC, 1.3) }, // Magnetic Separator: hum, zap
	M04: { loop: loop(REFINERY_A, 0.8), work: work(WHOOSH_FIRE, 0.8) }, // Blast Furnace: roar, whoomp
	M05: { loop: loop(REFINERY_B, 1.6), work: work(WHOOSH_FIRE, 1.9) }, // Cryo Cooler: cold hiss
	M06: { loop: loop(REFINERY_C, 0.7), work: work(METAL_HITS, 0.9) }, // Rolling Mill: low grind, metal
	M07: { loop: loop(REFINERY_A, 0.95), work: work(METAL_CLANG, 0.6) }, // Hydraulic Press: heavy thump
	M08: { loop: loop(REFINERY_C, 1.9), work: work(ELECTRIC_ARC, 1.6) }, // Laser Cutter: high whine
	M09: { loop: loop(REFINERY_B, 0.9), work: work(SHALE_LIGHT, 1.4) }, // Chemical Bath: bubbling crackle
	M10: { loop: loop(REFINERY_C, 1.2), work: work(ELECTRIC_ARC, 0.9) }, // Robotic Welder: welding arc
	M11: { loop: loop(REFINERY_B, 1.9), work: work(ROBOT_BUZZ, 1.2) }, // Plasma Injector: buzz
	M12: { loop: loop(REFINERY_A, 1.4), work: work(ROBOT_BUZZ, 0.7) }, // Quantum Assembler: sci-fi tone
};
