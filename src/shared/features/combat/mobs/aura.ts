// Mob auras and flight paths. Pure maths: the server gives positions and gets numbers back.
import type { BuffDef } from "shared/config/combat/enemies";
import type { Spot } from "../arena/boss-attacks";

const finite = (value: number) => value === value && value !== math.huge && value !== -math.huge;

/**
 * How much harder a mob hits because of nearby buffers. One buffer in reach is enough; many do not stack, so a pack of
 * lamplighters is not worse than one. Bad numbers give 1 (no bonus), never a bonus out of nothing.
 */
export function buffFactor(buff: BuffDef, mob: Spot, buffers: ReadonlyArray<Spot>): number {
	if (!finite(mob.x) || !finite(mob.z) || !finite(buff.radius) || !finite(buff.damageBonus) || buff.radius <= 0) {
		return 1;
	}
	for (const other of buffers) {
		if (finite(other.x) && finite(other.z)) {
			const dx = other.x - mob.x;
			const dz = other.z - mob.z;
			if (dx * dx + dz * dz <= buff.radius * buff.radius) {
				return 1 + math.clamp(buff.damageBonus, 0, 1);
			}
		}
	}
	return 1;
}

/** A point on a circle around `center`: where a circling flyer wants to be at this moment. */
export function orbitSpot(center: Spot, radius: number, startAngle: number, now: number, speed: number): Spot {
	if (![center.x, center.z, radius, startAngle, now, speed].every(finite) || radius < 0) {
		return center;
	}
	const angle = startAngle + now * speed;
	return { x: center.x + math.cos(angle) * radius, z: center.z + math.sin(angle) * radius };
}
