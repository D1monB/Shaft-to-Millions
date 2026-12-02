// How a fight FEELS, as data (decisions 118, 120): camera shake, field of view punch, the pause on a hit, the flash on
// the enemy and the sound of each look. Visual and audio only: nothing here touches damage, cooldowns or hit checks,
// which the server alone decides.
import type { SoundId } from "../ui/sounds";
import type { SkillVfx } from "../combat/weapons";

export interface FeelDef {
	/** Camera shake on a hit: strength and seconds. 0 = none. */
	readonly shake: number;
	readonly shakeSeconds: number;
	/** Seconds the attacker's motion freezes on a hit (hit stop). Kept tiny: it is only a feeling. */
	readonly hitStop: number;
	/** Degrees the field of view widens at the blow and the seconds it takes to settle. 0 = none. */
	readonly fov: number;
	readonly fovSeconds: number;
	/** Seconds an enemy that was hit glows white. 0 = none. */
	readonly flash: number;
	/** The sound at the moment of the swing or cast. */
	readonly castSound: SoundId;
}

export type FeelKey = SkillVfx | "swing" | "swingLast" | "dodge";

/** The hardest the camera, the freeze or the flash may ever be pushed, whatever the table says. */
export const MAX_SHAKE = 1.2;
export const MAX_SHAKE_SECONDS = 0.6;
export const MAX_HIT_STOP = 0.15;
export const MAX_FOV = 12;
export const MAX_FLASH = 0.3;

export const makeFeel = (
	shake: number,
	shakeSeconds: number,
	hitStop: number,
	fov: number,
	fovSeconds: number,
	flash: number,
	castSound: SoundId,
): FeelDef => ({ shake, shakeSeconds, hitStop, fov, fovSeconds, flash, castSound });

// Columns: shake, shake seconds, hit stop, fov, fov seconds, flash, cast sound.
export const FEEL: { readonly [K in FeelKey]: FeelDef } = {
	// Light hits stay quick and small, so the heavy ones and the skills stand out against them.
	swing: makeFeel(0, 0, 0.03, 0.6, 0.12, 0.06, "swingLight"),
	// The last hit of a combo lands hard: the longest freeze and a wide punch.
	swingLast: makeFeel(0.7, 0.3, 0.14, 6, 0.3, 0.28, "finisher"),
	spin: makeFeel(0.5, 0.24, 0.09, 5, 0.26, 0.14, "skillWide"),
	lunge: makeFeel(0.4, 0.18, 0.08, 4, 0.2, 0.12, "skillWide"),
	slam: makeFeel(0.8, 0.4, 0.13, 5, 0.28, 0.2, "skillHeavy"),
	wave: makeFeel(0.35, 0.22, 0.07, 4, 0.24, 0.12, "skillWide"),
	bolt: makeFeel(0.2, 0.15, 0.04, 1.5, 0.15, 0.08, "skill"),
	storm: makeFeel(0.7, 0.4, 0.1, 6, 0.28, 0.14, "skillHeavy"),
	// The dash has no blow: its field of view punch plays at the start.
	dodge: makeFeel(0, 0, 0, 3, 0.2, 0, "dash"),
};

/** Which feel a swing or a skill has. A swing that is the last of its combo counts as heavy. */
export function feelOf(look: SkillVfx | "swing", heavy: boolean): FeelDef {
	return look === "swing" ? (heavy ? FEEL.swingLast : FEEL.swing) : FEEL[look];
}

/** What a blow leaves on a particular enemy (decision 126): colour of the chips and how big the burst is. Data only. */
export interface EnemyHitLook {
	readonly color: readonly [number, number, number];
	/** Multiplies the spark size of a hit on this enemy. */
	readonly burst: number;
	/** A ring on the ground under the enemy: heavy bodies shake the floor. */
	readonly ring: boolean;
}

export const ENEMY_HIT_LOOKS: { readonly [enemyId: string]: EnemyHitLook | undefined } = {
	crawler: { color: [170, 130, 230], burst: 1, ring: false },
	brute: { color: [230, 120, 80], burst: 1.2, ring: false },
	spitter: { color: [120, 220, 90], burst: 1, ring: false },
	golem: { color: [150, 140, 125], burst: 1.5, ring: true },
	crystal_tyrant: { color: [120, 225, 255], burst: 1.4, ring: true },
	ember_colossus: { color: [255, 140, 40], burst: 1.5, ring: true },
	brood_mother: { color: [160, 230, 70], burst: 1.4, ring: true },
	goblin_digger: { color: [150, 200, 90], burst: 1, ring: false },
	goblin_slinger: { color: [150, 200, 90], burst: 1, ring: false },
	goblin_bomber: { color: [150, 200, 90], burst: 1, ring: false },
	mud_slime: { color: [190, 170, 110], burst: 1, ring: false },
	coal_slime: { color: [190, 170, 110], burst: 1, ring: false },
	copper_slime: { color: [190, 170, 110], burst: 1, ring: false },
	skeleton_shoveler: { color: [225, 220, 205], burst: 1, ring: false },
	skeleton_shieldbearer: { color: [225, 220, 205], burst: 1, ring: false },
	skeleton_lamplighter: { color: [225, 220, 205], burst: 1, ring: false },
	cave_bat: { color: [175, 140, 210], burst: 1, ring: false },
	screech_bat: { color: [175, 140, 210], burst: 1, ring: false },
	ember_bat: { color: [175, 140, 210], burst: 1, ring: false },
	cart_mimic: { color: [205, 150, 90], burst: 1.1, ring: false },
	crate_mimic: { color: [205, 150, 90], burst: 1.1, ring: false },
	ore_mimic: { color: [205, 150, 90], burst: 1.1, ring: false },
	goblin_king: { color: [230, 190, 70], burst: 1.5, ring: true },
	mole_foreman: { color: [170, 130, 95], burst: 1.4, ring: true },
};
