// The danger zone of a ranged shot: a lane from the shooter toward its target. It is returned as overlapping circles,
// because the warning and the hit check already work with circles, so a lane needs no new client drawing.
import type { Spot } from "../arena/boss-attacks";
import { LANE_MAX_CIRCLES } from "../tuning";

export interface Lane {
	readonly points: Spot[];
	/** Radius of every circle: half the lane's width. */
	readonly radius: number;
}

/**
 * Circles that cover a lane `length` studs long and `width` wide, starting at `from` and aiming at `toward`.
 * Bad numbers (NaN, zero, negative, infinite) give an empty lane, which the caller treats as "no shot".
 * The lane never has more than LANE_MAX_CIRCLES circles, so a huge length is cut short and not sent in full.
 */
export function laneCircles(from: Spot, toward: Spot, length: number, width: number): Lane {
	const finite = (value: number) => value === value && value !== math.huge && value !== -math.huge;
	if (![from.x, from.z, toward.x, toward.z, length, width].every(finite) || length <= 0 || width <= 0) {
		return { points: [], radius: 0 };
	}
	const radius = width / 2;
	let dx = toward.x - from.x;
	let dz = toward.z - from.z;
	const away = math.sqrt(dx * dx + dz * dz);
	if (away < 0.001) {
		// Standing on the shooter: no direction to take, so the lane goes along +Z.
		dx = 0;
		dz = 1;
	} else {
		dx /= away;
		dz /= away;
	}
	// A step of one radius overlaps neighbours enough that no part of the lane is left open.
	const count = math.min(LANE_MAX_CIRCLES, math.max(1, math.ceil(length / radius)));
	const points: Spot[] = [];
	for (let i = 0; i < count; i++) {
		const along = radius * (i + 1);
		points.push({ x: from.x + dx * along, z: from.z + dz * along });
	}
	return { points, radius };
}

/** The one rectangle a lane is drawn as on the floor: where it starts, which way it points and how long it is. */
export interface LaneBox {
	readonly start: Spot;
	/** Unit vector along the lane. */
	readonly dir: Spot;
	readonly length: number;
	readonly width: number;
}

/**
 * The rectangle that covers a lane made of circles, from its first and last circle. The client draws this instead of
 * every circle: one box (two parts) in place of up to 24 circles (48 parts). Bad numbers give undefined.
 */
export function laneBox(first: Spot, last: Spot, radius: number): LaneBox | undefined {
	const finite = (value: number) => value === value && value !== math.huge && value !== -math.huge;
	if (![first.x, first.z, last.x, last.z, radius].every(finite) || radius <= 0) {
		return undefined;
	}
	let dx = last.x - first.x;
	let dz = last.z - first.z;
	const along = math.sqrt(dx * dx + dz * dz);
	if (along < 0.001) {
		dx = 0;
		dz = 1;
	} else {
		dx /= along;
		dz /= along;
	}
	// The first circle sits one radius from the shooter, so the box starts one radius before it.
	return {
		start: { x: first.x - dx * radius, z: first.z - dz * radius },
		dir: { x: dx, z: dz },
		length: along + radius * 2,
		width: radius * 2,
	};
}
