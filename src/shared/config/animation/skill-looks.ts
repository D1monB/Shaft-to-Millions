// Colours of the skills' effects (decision 125), taken from their icons: the dagger flurry is violet blades, the shadow step
// is dark violet smoke, the dodge is a cyan speed swirl. Keyed "<weapon class>:<look>" (a skill look is shared by classes,
// so the class tells which skill it is). A skill without an entry keeps the weapon's own colour. Visual only.
import type { SkillVfx, WeaponClassId } from "../combat/weapons";

export type Rgb = readonly [number, number, number];

export interface SkillLook {
	readonly color: Rgb;
}

export const SKILL_LOOKS: { readonly [key: string]: SkillLook | undefined } = {
	// flurry (Q)
	"daggers:spin": { color: [176, 72, 255] },
	// shadow step (E)
	"daggers:lunge": { color: [120, 50, 210] },
};

/** The dodge roll (F). */
export const DODGE_COLOR: Rgb = [70, 220, 255];

/** The look of a skill of this class, or undefined for a plain swing or a skill without its own colours. */
export function skillLookOf(weaponClass: WeaponClassId, look: SkillVfx | "swing"): SkillLook | undefined {
	return look === "swing" ? undefined : SKILL_LOOKS[`${weaponClass}:${look}`];
}
