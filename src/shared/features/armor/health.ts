// How worn armor changes a character's health. Changing armor never heals, so taking a piece off and putting it on
// again cannot be used to recover.
import { BASE_MAX_HEALTH } from "./tuning";

export interface BodyHealth {
	readonly health: number;
	readonly maxHealth: number;
}

/**
 * The health a body gets for a new maximum. Only a brand-new, unhurt body is filled up; otherwise the current
 * health stays, cut down when the maximum drops below it.
 */
export function healthAfterArmor(body: BodyHealth, target: number, newBody: boolean): BodyHealth {
	const unhurt = newBody && body.health >= math.min(body.maxHealth, BASE_MAX_HEALTH);
	return { health: unhurt ? target : math.min(body.health, target), maxHealth: target };
}
