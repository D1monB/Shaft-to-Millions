// Mobs with a shield take less damage from some hits. Pure maths: the server gives positions and gets a factor back.
import type { ShieldDef } from "shared/config/combat/enemies";
import type { Spot } from "../arena/boss-attacks";

export interface ShieldResult {
	/** Multiplies the damage of the hit: 1 = the shield did nothing. */
	readonly factor: number;
	/** The blocked hits so far, including this one (only counted for a shield that can break). */
	readonly hits: number;
}

const finite = (value: number) => value === value && value !== math.huge && value !== -math.huge;

/**
 * What a hit does against a shield. A guarded hit comes from inside the shield's arc around the way the mob faces
 * (360 = from anywhere). A shield with `breakHits` falls apart after that many blocked hits, or at once to a skill.
 * Bad numbers (a NaN position) leave the shield out of it: the hit is a plain hit, never a free block.
 */
export function shieldHit(
	shield: ShieldDef,
	facing: Spot,
	enemy: Spot,
	attacker: Spot,
	blockedBefore: number,
	bySkill: boolean,
): ShieldResult {
	const plain: ShieldResult = { factor: 1, hits: blockedBefore };
	const broken = shield.breakHits !== undefined && blockedBefore >= shield.breakHits;
	if (broken || ![facing.x, facing.z, enemy.x, enemy.z, attacker.x, attacker.z].every(finite)) {
		return plain;
	}
	if (shield.arcDegrees < 360) {
		const toX = attacker.x - enemy.x;
		const toZ = attacker.z - enemy.z;
		const toLength = math.sqrt(toX * toX + toZ * toZ);
		const faceLength = math.sqrt(facing.x * facing.x + facing.z * facing.z);
		if (toLength < 0.001 || faceLength < 0.001) {
			return plain;
		}
		const cosine = (toX * facing.x + toZ * facing.z) / (toLength * faceLength);
		if (cosine < math.cos(math.rad(shield.arcDegrees / 2))) {
			return plain;
		}
	}
	const reduction = math.clamp(shield.reduction, 0, 0.95);
	if (shield.breakHits === undefined) {
		return { factor: 1 - reduction, hits: blockedBefore };
	}
	// A skill breaks the shell; this hit is the one that does it, so it is still reduced.
	return { factor: 1 - reduction, hits: bySkill ? shield.breakHits : blockedBefore + 1 };
}

/** Where a charge ends: `length` studs from `from` toward `toward`, kept inside the arena square. */
export function dashEnd(
	from: Spot,
	toward: Spot,
	length: number,
	arena: { readonly center: Spot; readonly radius: number },
): Spot {
	let dx = toward.x - from.x;
	let dz = toward.z - from.z;
	const away = math.sqrt(dx * dx + dz * dz);
	if (!finite(away) || away < 0.001 || !finite(length) || length <= 0) {
		return from;
	}
	dx /= away;
	dz /= away;
	return {
		x: math.clamp(from.x + dx * length, arena.center.x - arena.radius, arena.center.x + arena.radius),
		z: math.clamp(from.z + dz * length, arena.center.z - arena.radius, arena.center.z + arena.radius),
	};
}
