// Combat skill palettes, keyed by class and effect shape. A skill without an entry keeps the weapon's own colour.
import type { SkillVfx, WeaponClassId } from "../combat/weapons";

export type Rgb = readonly [number, number, number];

export const COMBAT_COLORS = {
	shadow: [42, 26, 64],
	energy: [123, 44, 191],
	gold: [255, 209, 102],
} as const;

export interface SkillLook {
	/** The outer colour of the effect. */
	readonly color: Rgb;
	/** The bright inside (an accent against the outer colour); white when missing. */
	readonly core?: Rgb;
}

export const SKILL_LOOKS: { readonly [key: string]: SkillLook | undefined } = {
	// flurry (Q)
	"daggers:spin": { color: [150, 60, 235], core: [239, 191, 255] },
	// shadow step (E)
	"daggers:lunge": { color: [105, 40, 190], core: [215, 175, 255] },
	"sword:spin": { color: [116, 77, 165], core: [229, 218, 248] },
	"sword:wave": { color: COMBAT_COLORS.energy, core: [245, 204, 255] },
	"spear:lunge": { color: COMBAT_COLORS.energy, core: COMBAT_COLORS.gold },
	"spear:spin": { color: [123, 86, 171], core: [199, 186, 233] },
	"scythe:spin": { color: [121, 76, 174], core: [204, 165, 232] },
	"scythe:storm": { color: [114, 68, 166], core: [236, 181, 255] },
};

/** The dodge roll (F). */
export const DODGE_COLOR: Rgb = COMBAT_COLORS.energy;

/** The look of a skill of this class, or undefined for a plain swing or a skill without its own colours. */
export function skillLookOf(weaponClass: WeaponClassId, look: SkillVfx | "swing"): SkillLook | undefined {
	return look === "swing" ? undefined : SKILL_LOOKS[`${weaponClass}:${look}`];
}
