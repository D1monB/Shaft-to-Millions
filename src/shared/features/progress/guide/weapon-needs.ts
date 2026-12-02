// What the next weapon still asks for. It is the one goal that needs all three sides of the game: ore from the mine,
// money from selling and the line, essence and a cleared wave from the arena. Pure.
import { ORE_IDS } from "shared/config/world/ores";
import { findWeapon, nextWeapon } from "shared/features/combat";
import type { ProfileData } from "shared/features/profile";

export type NeedKind = "money" | "ore" | "essence" | "wave";

export interface WeaponNeed {
	readonly kind: NeedKind;
	/** Never more than `need`, never negative. */
	readonly have: number;
	readonly need: number;
}

export interface WeaponNeeds {
	readonly weapon: string;
	/** Only the parts this recipe asks for. */
	readonly parts: ReadonlyArray<WeaponNeed>;
}

function part(kind: NeedKind, have: number, need: number): WeaponNeed {
	return { kind, need, have: have === have && have > 0 ? math.min(math.floor(have), need) : 0 };
}

/** Undefined before the first cleared wave (new miners keep one simple goal) and once every weapon is forged. */
export function weaponNeeds(data: Pick<ProfileData, "money" | "bag" | "combat">): WeaponNeeds | undefined {
	if (!(data.combat.bestWave > 0)) {
		return undefined;
	}
	const weapon = nextWeapon(data.combat);
	const recipe = weapon === undefined ? undefined : findWeapon(weapon.id)?.recipe;
	if (weapon === undefined || recipe === undefined) {
		return undefined;
	}
	let oreHave = 0;
	let oreNeed = 0;
	for (const ore of ORE_IDS) {
		const need = recipe.ores[ore] ?? 0;
		if (need > 0) {
			oreNeed += need;
			oreHave += part("ore", data.bag[ore] ?? 0, need).have;
		}
	}
	const parts = [
		part("money", data.money, recipe.money),
		part("ore", oreHave, oreNeed),
		part("essence", data.combat.essence, recipe.essence),
		part("wave", data.combat.bestWave, recipe.wave),
	];
	return { weapon: weapon.id, parts: parts.filter((entry) => entry.need > 0) };
}
