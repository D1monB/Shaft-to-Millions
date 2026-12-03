// Animation ids, all made in Studio (the code only plays them). Publish under the experience owner's account, or give
// the experience permission on each asset, and put "rbxassetid://<number>" here. An empty string = no animation.
// Markers the effects follow (see client/features/combat/animation/clip-player.ts): Charge, Swing, VFX, Hit, and
// TrailPause / TrailResume. Slot list for the animator: docs/briefs/animation-slots.md.
import type { WeaponClassId } from "../combat/weapons";

export interface ClassAnimations {
	/** One per combo hit, in order; a shorter list repeats. */
	readonly attacks: ReadonlyArray<string>;
	readonly skill1: string;
	readonly skill2: string;
	readonly dash: string;
	/** Dodging backward; when set, the fighter does not turn round first. Empty = a normal dash. */
	readonly backstep: string;
}

const NONE: ClassAnimations = { attacks: [], skill1: "", skill2: "", dash: "", backstep: "" };

export const COMBAT_ANIMATIONS: { readonly [K in WeaponClassId]: ClassAnimations } = {
	sword: NONE,
	daggers: NONE,
	spear: NONE,
	scythe: NONE,
};

export const PICKAXE_ANIMATION: string = "";
