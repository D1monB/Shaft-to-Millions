// Walking, running and standing animations (decision 123, 124): the sprint everywhere, the combat stance only in the
// arena. Everything else keeps Roblox's own animations. An empty string keeps the standard animation of that state, so a missing id never breaks
// anything. Ids are "rbxassetid://<number>" of animations published under the experience owner's account.
export type LocomotionState = "idle" | "walk" | "run" | "jump" | "fall";

export const LOCOMOTION_STATES: ReadonlyArray<LocomotionState> = ["idle", "walk", "run", "jump", "fall"];

/** The names of the state containers in Roblox's own `Animate` script of a character. */
export const ANIMATE_CONTAINER: { readonly [K in LocomotionState]: string } = {
	idle: "idle",
	walk: "walk",
	run: "run",
	jump: "jump",
	fall: "fall",
};

// The generated sprint (117642940984799) leaned forward like a hunchback, so walking and running are Roblox's own again
// until a better run is built. Note: Roblox's Animate script plays the "walk" set for ANY movement on the ground.

/** Everywhere outside the arena: only the sprint is ours, standing and jumping stay standard. */
export const WORLD_LOCOMOTION: { readonly [K in LocomotionState]: string } = {
	idle: "",
	walk: "",
	run: "",
	jump: "",
	fall: "",
};

/** Inside the arena: the same sprint plus the combat stance. */
export const COMBAT_LOCOMOTION: { readonly [K in LocomotionState]: string } = {
	// The generated stance (119367756437358) has Action priority, which is above Roblox's walk and run: the body then slid
	// in the stance while moving. Standard until a stance is made that plays at Idle priority.
	idle: "",
	walk: "",
	run: "",
	jump: "",
	fall: "",
};

/**
 * Roblox's `Animate` plays the walk set faster the faster the character runs (speed / 14.5), so with fast shoes the arms
 * flail like a chicken's. The playback speed of the walk and run tracks is capped here (1 = the clip's own speed).
 * Raise it if the feet slide on the ground, lower it if the arms still flap.
 */
export const WALK_ANIMATION_MAX_SPEED = 1.15;
