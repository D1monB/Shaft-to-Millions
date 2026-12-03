// Combat skill palettes, keyed by class and effect shape. A skill without an entry keeps the weapon's own colour.
import type { SkillVfx, WeaponClassId } from "../combat/weapons";

export type Rgb = readonly [number, number, number];

export interface SkillLook {
	/** The outer colour of the effect. */
	readonly color: Rgb;
	/** The bright inside (an accent against the outer colour); white when missing. */
	readonly core?: Rgb;
}

export const SKILL_LOOKS: { readonly [key: string]: SkillLook | undefined } = {
	// flurry (Q)
	"daggers:spin": { color: [150, 60, 235], core: [120, 235, 255] },
	// shadow step (E)
	"daggers:lunge": { color: [105, 40, 190], core: [215, 175, 255] },
	"sword:spin": { color: [116, 77, 165], core: [229, 218, 248] },
	"sword:wave": { color: [95, 169, 191], core: [200, 237, 246] },
	"spear:lunge": { color: [84, 160, 185], core: [209, 242, 247] },
	"spear:spin": { color: [123, 86, 171], core: [199, 186, 233] },
	"scythe:spin": { color: [121, 76, 174], core: [204, 165, 232] },
	"scythe:storm": { color: [114, 68, 166], core: [148, 214, 225] },
};

/** The dodge roll (F). */
export const DODGE_COLOR: Rgb = [70, 220, 255];

/** The look of a skill of this class, or undefined for a plain swing or a skill without its own colours. */
export function skillLookOf(weaponClass: WeaponClassId, look: SkillVfx | "swing"): SkillLook | undefined {
	return look === "swing" ? undefined : SKILL_LOOKS[`${weaponClass}:${look}`];
}
