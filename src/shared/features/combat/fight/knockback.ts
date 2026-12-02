// Pushing an enemy away from a blow (decision 125). Pure maths: where the enemy ends up, and how long the push lasts.
// The server applies it; nothing here touches the Roblox API. Only skills push (data: `knockback` in studs), bosses are
// never pushed, and the push can never leave the arena or be longer than the cap, whatever the data says.

/** The most any single push may move an enemy (studs). */
export const MAX_KNOCKBACK_STUDS = 14;
/** How fast a pushed enemy flies (studs per second): quick, so it reads as a blow and not as a slow walk. */
export const KNOCKBACK_SPEED = 36;

export interface Flat {
	readonly x: number;
	readonly z: number;
}

/**
 * Where an enemy standing at `enemy` ends up when pushed `studs` away from `from`, kept inside the square arena
 * (`center` ± `radius`). It stays where it is when the push is nothing, not a number, or `from` is exactly on top of it.
 */
export function knockbackGoal(from: Flat, enemy: Flat, studs: number, center: Flat, radius: number): Flat {
	if (!(studs > 0) || studs === math.huge) {
		return enemy;
	}
	const dx = enemy.x - from.x;
	const dz = enemy.z - from.z;
	const length = math.sqrt(dx * dx + dz * dz);
	if (!(length > 0.01)) {
		return enemy;
	}
	const push = math.min(studs, MAX_KNOCKBACK_STUDS);
	return {
		x: math.clamp(enemy.x + (dx / length) * push, center.x - radius, center.x + radius),
		z: math.clamp(enemy.z + (dz / length) * push, center.z - radius, center.z + radius),
	};
}

/** How long a push of this many studs lasts. */
export function knockbackSeconds(studs: number): number {
	return studs > 0 && studs !== math.huge ? math.min(studs, MAX_KNOCKBACK_STUDS) / KNOCKBACK_SPEED : 0;
}
