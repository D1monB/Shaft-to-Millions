// How a basic swing FEELS for each weapon class (docs/archive/research/weapon-feel-and-vfx-2026-12-02.md). Visual and audio
// only: nothing here changes damage, cooldowns or who is hit; the server decides that alone. The numbers are starting
// points for a Play test, not measured values. The hard limits (MAX_SHAKE and the rest) stay in combat-fx.ts and cut
// whatever this table says.
import type { WeaponClassId } from "../combat/weapons";
import { FeelDef, MAX_FLASH, MAX_FOV, MAX_HIT_STOP, MAX_SHAKE, MAX_SHAKE_SECONDS, makeFeel } from "./combat-fx";

/** Which beat of the combo a swing is. "mid" exists only for combos of four or more (the dagger cross). */
export type SwingBeat = "light" | "mid" | "last";

/** The shape a basic swing leaves in the air: crossed cuts, a half moon, one straight line, a wide half moon. */
export type SwingDraw = "claw" | "crescent" | "thrust" | "wide_crescent";

export interface ClassFeel {
	readonly draw: SwingDraw;
	readonly beats: { readonly light: FeelDef; readonly mid?: FeelDef; readonly last: FeelDef };
	/** Hit stop never lasts more than this share of the swing (haste included), so the next swing is not cut short. */
	readonly hitStopShare: number;
}

// makeFeel columns: shake, shake seconds, hit stop, fov, fov seconds, flash, cast sound.
export const CLASS_FEEL: { readonly [K in WeaponClassId]: ClassFeel } = {
	// Fast chain: light hits are a "tick", only the finisher moves the camera.
	daggers: {
		draw: "claw",
		beats: {
			light: makeFeel(0, 0, 0.015, 0.3, 0.1, 0.04, "swingLight"),
			mid: makeFeel(0, 0, 0.03, 0.8, 0.12, 0.08, "swingLight"),
			last: makeFeel(0.35, 0.2, 0.07, 3, 0.2, 0.2, "finisher"),
		},
		hitStopShare: 0.25,
	},
	// The baseline the others are measured against: clean light hits, a heavy third.
	sword: {
		draw: "crescent",
		beats: {
			light: makeFeel(0, 0, 0.03, 0.6, 0.12, 0.06, "swingLight"),
			last: makeFeel(0.6, 0.28, 0.12, 5, 0.28, 0.24, "finisher"),
		},
		hitStopShare: 0.22,
	},
	// A sharp "poke" on every thrust, and the last one drives forward (a wide field of view, little shake).
	spear: {
		draw: "thrust",
		beats: {
			light: makeFeel(0.1, 0.1, 0.04, 1, 0.12, 0.07, "swingLight"),
			last: makeFeel(0.5, 0.26, 0.13, 6.5, 0.3, 0.26, "finisher"),
		},
		hitStopShare: 0.2,
	},
	// Weight on every swing: even a light hit shakes the camera a little.
	scythe: {
		draw: "wide_crescent",
		beats: {
			light: makeFeel(0.25, 0.18, 0.06, 1.5, 0.16, 0.1, "finisher"),
			last: makeFeel(0.9, 0.4, 0.15, 7, 0.32, 0.3, "finisher"),
		},
		hitStopShare: 0.2,
	},
};

/** Beat of a swing from its 1-based step. Any bad input (NaN, 0, a fraction, a huge number) counts as a light hit. */
export function swingBeatOf(step: number, comboSize: number): SwingBeat {
	if (!(comboSize >= 1) || !(step >= 1) || step !== math.floor(step) || comboSize === math.huge) {
		return "light";
	}
	if (step >= comboSize) {
		return "last";
	}
	return comboSize >= 4 && step === comboSize - 1 ? "mid" : "light";
}

/**
 * The feel of a basic swing of a class, cut to the limits and to the share of the swing time the pause may take.
 * A swing time that is not a positive number gives no pause at all.
 */
export function swingFeel(classId: WeaponClassId, beat: SwingBeat, swingSeconds: number): FeelDef {
	const def = CLASS_FEEL[classId];
	const base = def.beats[beat] ?? def.beats.light;
	const room = swingSeconds > 0 && swingSeconds !== math.huge ? swingSeconds * def.hitStopShare : 0;
	return {
		...base,
		shake: math.min(base.shake, MAX_SHAKE),
		shakeSeconds: math.min(base.shakeSeconds, MAX_SHAKE_SECONDS),
		hitStop: math.max(0, math.min(base.hitStop, MAX_HIT_STOP, room)),
		fov: math.min(base.fov, MAX_FOV),
		flash: math.min(base.flash, MAX_FLASH),
	};
}
