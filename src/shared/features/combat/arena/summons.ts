// A boss that calls helpers: when the next ones come and how much the living ones heal it. Pure.
import { SummonDef } from "shared/config/combat/enemies";

/** How many helpers to call now: none before their time, never above the living limit. */
export function summonCount(def: SummonDef, dueAt: number, now: number, alive: number): number {
	// Written so that a broken clock calls nobody.
	if (!(now >= dueAt) || !(alive >= 0)) {
		return 0;
	}
	return math.max(0, math.min(def.count, def.maxAlive - alive));
}

/** The boss's health after `seconds` with this many helpers alive. A defeated boss stays defeated. */
export function summonHeal(def: SummonDef, health: number, maxHealth: number, alive: number, seconds: number): number {
	if (!(health > 0) || !(alive > 0) || !(seconds > 0) || seconds === math.huge) {
		return health;
	}
	return math.min(maxHealth, health + maxHealth * def.healPerSecond * math.min(alive, def.maxAlive) * seconds);
}
