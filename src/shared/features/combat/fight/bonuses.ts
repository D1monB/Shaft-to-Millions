// Blessings (one arena run), weapon mastery (forever) and the damage of one hit.
import { ARENA, BLESSINGS, BLESSING_IDS, BlessingId } from "shared/config/combat/arena";
import { TEMPER_DAMAGE_PER_LEVEL, WeaponClassDef, WeaponDef, WeaponElement } from "shared/config/combat/weapons";
import { CRYSTAL_CRIT_BONUS, MASTERY_DAMAGE_PER_LEVEL, MASTERY_XP, NATURE_LIFESTEAL } from "../tuning";

export type BlessingStacks = { [K in BlessingId]?: number };

function stacksOf(stacks: BlessingStacks, id: BlessingId): number {
	return math.clamp(stacks[id] ?? 0, 0, BLESSINGS[id].maxStacks);
}

function total(stacks: BlessingStacks, id: BlessingId): number {
	return stacksOf(stacks, id) * BLESSINGS[id].amount;
}

export interface Bonuses {
	readonly damage: number;
	/** Share the time between attacks shrinks by. */
	readonly haste: number;
	readonly reach: number;
	readonly crit: number;
	/** Health back for each defeated enemy. */
	readonly leech: number;
	/** Share of enemy damage that is blocked. */
	readonly guard: number;
	/** Share skill cooldowns shrink by. */
	readonly focus: number;
	/** Extra share of wave money. */
	readonly greed: number;
}

/** Share of the damage dealt that a weapon's element heals (only nature does). */
export function elementLifesteal(element: WeaponElement): number {
	return element === "nature" ? NATURE_LIFESTEAL : 0;
}

export function bonusesOf(stacks: BlessingStacks): Bonuses {
	return {
		damage: total(stacks, "power"),
		haste: total(stacks, "haste"),
		reach: total(stacks, "reach"),
		crit: total(stacks, "precision"),
		leech: total(stacks, "leech"),
		guard: total(stacks, "guard"),
		focus: total(stacks, "focus"),
		greed: total(stacks, "greed"),
	};
}

/** Up to `blessingChoices` different blessings that can still grow. `roll` returns 0..1. */
export function offerBlessings(stacks: BlessingStacks, roll: () => number): BlessingId[] {
	const open = BLESSING_IDS.filter((id) => stacksOf(stacks, id) < BLESSINGS[id].maxStacks);
	const offer: BlessingId[] = [];
	while (offer.size() < ARENA.blessingChoices && open.size() > 0) {
		const index = math.clamp(math.floor(roll() * open.size()), 0, open.size() - 1);
		offer.push(open[index]);
		open.remove(index);
	}
	return offer;
}

export function addBlessing(stacks: BlessingStacks, id: BlessingId): void {
	stacks[id] = math.min(stacksOf(stacks, id) + 1, BLESSINGS[id].maxStacks);
}

export function masteryLevel(xp: number): number {
	let level = 0;
	for (let i = 1; i < MASTERY_XP.size(); i++) {
		if (xp >= MASTERY_XP[i]) {
			level = i;
		}
	}
	return level;
}

/** Defeated enemies still needed for the next level; undefined at the top. */
export function masteryToNext(xp: number): number | undefined {
	const level = masteryLevel(xp);
	return level + 1 < MASTERY_XP.size() ? MASTERY_XP[level + 1] - math.max(0, xp) : undefined;
}

export interface DamageRoll {
	readonly amount: number;
	readonly crit: boolean;
}

/**
 * One hit. Mastery and the power blessing ADD to each other (so stacked bonuses cannot explode); the combo or skill
 * power and a crit multiply. `critRoll` is 0..1 from the server's Random.
 */
export function rollDamage(
	weapon: WeaponDef,
	weaponClass: WeaponClassDef,
	power: number,
	mastery: number,
	bonuses: Bonuses,
	critRoll: number,
	temper = 0,
): DamageRoll {
	const chance = weaponClass.critChance + bonuses.crit + (weapon.element === "crystal" ? CRYSTAL_CRIT_BONUS : 0);
	const crit = critRoll < chance;
	const base =
		weapon.damage *
		power *
		(1 + mastery * MASTERY_DAMAGE_PER_LEVEL + temper * TEMPER_DAMAGE_PER_LEVEL + bonuses.damage);
	return { amount: math.max(1, math.floor(base * (crit ? weaponClass.critMultiplier : 1) + 0.5)), crit };
}
