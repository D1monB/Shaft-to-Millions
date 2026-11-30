// Animation ids the DESIGNER fills in (decision 074). The code that plays them is ours; the designer only publishes the
// animations under the experience owner's account (others cannot play) and puts the "rbxassetid://..." ids here.
// An empty string means "use the built-in placeholder swing".
import type { WeaponClassId } from "./weapons";

export interface ClassAnimations {
	/** One per combo hit, in order; a shorter list repeats. */
	readonly attacks: ReadonlyArray<string>;
	readonly skill1: string;
	readonly skill2: string;
}

const NONE: ClassAnimations = { attacks: [], skill1: "", skill2: "" };

export const COMBAT_ANIMATIONS: { readonly [K in WeaponClassId]: ClassAnimations } = {
	sword: NONE,
	greatsword: NONE,
	daggers: NONE,
	spear: NONE,
	hammer: NONE,
	scythe: NONE,
	gauntlets: NONE,
	staff: NONE,
};

export const DODGE_ANIMATION = "";
