// What each weapon element dresses a blow in: two colours and the particles of a hit and of a swing. Visual only
// (decision 133). A skill with its own colour (skill-looks.ts) replaces the outer colour. Counts are for a normal hit;
// the effects code makes a finisher or a crit bigger and cuts them for other players and for "fewer effects".
import type { WeaponClassId, WeaponElement } from "../combat/weapons";
import { COMBAT_COLORS, type Rgb } from "./skill-looks";
import type { ParticleKind } from "./particle-kinds";

export interface ParticleMix {
	readonly kind: ParticleKind;
	readonly count: number;
}

/** The two colours of a particle: the bright inside and the colour it fades to. */
export interface Palette {
	readonly core: Rgb;
	readonly edge: Rgb;
}

export interface ElementLook {
	/** The bright inside of a particle. */
	readonly core: Rgb;
	/** The colour it fades to. */
	readonly edge: Rgb;
	/** Thrown from the enemy when it is hit. */
	readonly hit: ReadonlyArray<ParticleMix>;
	/** Left in the air along the swing. */
	readonly swing: ReadonlyArray<ParticleMix>;
}

export const ELEMENT_LOOKS: { readonly [K in WeaponElement]: ElementLook } = {
	none: {
		core: [255, 255, 255],
		edge: COMBAT_COLORS.energy,
		hit: [{ kind: "spark", count: 7 }],
		swing: [{ kind: "mote", count: 3 }],
	},
	crystal: {
		core: [150, 235, 255],
		edge: [165, 105, 255],
		hit: [
			{ kind: "shard", count: 6 },
			{ kind: "spark", count: 4 },
		],
		swing: [
			{ kind: "mote", count: 4 },
			{ kind: "spark", count: 2 },
		],
	},
	fire: {
		core: [255, 235, 130],
		edge: [255, 105, 25],
		hit: [
			{ kind: "ember", count: 8 },
			{ kind: "spark", count: 5 },
		],
		swing: [{ kind: "ember", count: 4 }],
	},
	frost: {
		core: [240, 252, 255],
		edge: [105, 185, 255],
		hit: [
			{ kind: "shard", count: 7 },
			{ kind: "mote", count: 4 },
		],
		swing: [{ kind: "mote", count: 4 }],
	},
	storm: {
		core: [255, 255, 205],
		edge: [255, 225, 55],
		hit: [
			{ kind: "bolt", count: 6 },
			{ kind: "spark", count: 4 },
		],
		swing: [{ kind: "bolt", count: 3 }],
	},
	nature: {
		core: [200, 255, 150],
		edge: [55, 185, 80],
		hit: [
			{ kind: "leaf", count: 7 },
			{ kind: "mote", count: 4 },
		],
		swing: [{ kind: "leaf", count: 4 }],
	},
};

/**
 * A class with its own palette dresses plain (element-less) weapons in it: the paired daggers are deep violet with a
 * bright lilac core, like the icons of their skills. A weapon with an element keeps the element's colours.
 */
export const CLASS_PALETTE: { readonly [K in WeaponClassId]?: Palette } = {
	daggers: { core: [231, 183, 255], edge: [135, 55, 225] },
};

/** The two colours a blow of this weapon class and element is drawn in. */
export function paletteOf(element: WeaponElement, classId: WeaponClassId): Palette {
	const own = CLASS_PALETTE[classId];
	return element === "none" && own !== undefined ? own : ELEMENT_LOOKS[element];
}
