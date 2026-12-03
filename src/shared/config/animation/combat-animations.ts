// Animation ids; the live code only plays published clips. Publish under the experience owner's account, or give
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

// Clips from assets/combat/r15 (scripts/export-combat-clips.luau), published by user 12034221780: the experience
// needs permission on every asset.
export const COMBAT_ANIMATIONS: { readonly [K in WeaponClassId]: ClassAnimations } = {
	sword: {
		attacks: ["rbxassetid://100913669492896", "rbxassetid://90669729594056", "rbxassetid://92265991413343"],
		skill1: "rbxassetid://120112852992141",
		skill2: "rbxassetid://124907965070121",
		dash: "rbxassetid://74239215683265",
		backstep: "rbxassetid://71942071222945",
	},
	daggers: {
		attacks: [
			"rbxassetid://109937235182946",
			"rbxassetid://96944943656761",
			"rbxassetid://118296076935249",
			"rbxassetid://129107122389677",
		],
		skill1: "rbxassetid://73814855658846",
		skill2: "rbxassetid://110803603065304",
		dash: "rbxassetid://114200618386133",
		backstep: "rbxassetid://129038847041773",
	},
	spear: {
		attacks: ["rbxassetid://131237476279882", "rbxassetid://82245550338689", "rbxassetid://92805454402864"],
		skill1: "rbxassetid://107801567216698",
		skill2: "rbxassetid://111391728706934",
		dash: "rbxassetid://78415615815842",
		backstep: "rbxassetid://89415676333305",
	},
	scythe: {
		attacks: ["rbxassetid://94071286129804", "rbxassetid://92139598909680", "rbxassetid://112720526309237"],
		skill1: "rbxassetid://115690191173828",
		skill2: "rbxassetid://107430786543943",
		dash: "rbxassetid://135031347003180",
		backstep: "rbxassetid://115428094901335",
	},
};

export const PICKAXE_ANIMATION: string = "";
