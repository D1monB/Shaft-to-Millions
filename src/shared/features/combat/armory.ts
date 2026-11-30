// What a player owns for fighting (saved in the profile) and forging weapons. Forging is never random.
import { ARENA } from "shared/config/arena";
import { ORE_IDS } from "shared/config/ores";
import { STARTER_WEAPON, WEAPONS, WEAPON_CLASS_IDS, WeaponDef } from "shared/config/weapons";
import { MAX_COUNTER, repairCountMap, repairInteger, repairTable } from "shared/lib/repair";
import { PlainTable } from "shared/lib/tables";

export interface CombatData {
	/** Ids of forged weapons, the starter included. */
	weapons: string[];
	equipped: string;
	/** Defeated enemies per weapon class. */
	mastery: { [key: string]: number | undefined };
	/** Monster essence: a forging material that only fighting gives. */
	essence: number;
	/** The highest arena wave the player has helped to clear. */
	bestWave: number;
}

export function newCombatData(): CombatData {
	return { weapons: [STARTER_WEAPON], equipped: STARTER_WEAPON, mastery: {}, essence: 0, bestWave: 0 };
}

export function findWeapon(id: unknown): WeaponDef | undefined {
	return WEAPONS.find((candidate) => candidate.id === id);
}

/** The weapon in the player's hand; the starter if the saved one is unknown (written by a newer server). */
export function equippedWeapon(combat: CombatData): WeaponDef {
	const owned = combat.weapons.includes(combat.equipped) ? findWeapon(combat.equipped) : undefined;
	// The starter is always in the config (a unit test checks it).
	return owned ?? (findWeapon(STARTER_WEAPON) as WeaponDef);
}

export function equipWeapon(combat: CombatData, id: string): boolean {
	if (findWeapon(id) === undefined || !combat.weapons.includes(id) || combat.equipped === id) {
		return false;
	}
	combat.equipped = id;
	return true;
}

/** The parts of the profile that forging reads and changes. */
export interface ForgeWallet {
	money: number;
	bag: { [key: string]: number | undefined };
	combat: CombatData;
}

export type ForgeCheck = "ok" | "unknown" | "owned" | "wave" | "essence" | "ore" | "money";

export function checkForge(wallet: ForgeWallet, id: string): ForgeCheck {
	const weapon = findWeapon(id);
	const recipe = weapon?.recipe;
	if (weapon === undefined || recipe === undefined) {
		return weapon === undefined ? "unknown" : "owned";
	}
	if (wallet.combat.weapons.includes(id)) {
		return "owned";
	}
	if (wallet.combat.bestWave < recipe.wave) {
		return "wave";
	}
	if (wallet.combat.essence < recipe.essence) {
		return "essence";
	}
	for (const oreId of ORE_IDS) {
		if ((wallet.bag[oreId] ?? 0) < (recipe.ores[oreId] ?? 0)) {
			return "ore";
		}
	}
	return wallet.money < recipe.money ? "money" : "ok";
}

/** Pays and hands over the weapon in one step (nothing here yields), then puts it in the player's hand. */
export function forgeWeapon(wallet: ForgeWallet, id: string): ForgeCheck {
	const result = checkForge(wallet, id);
	const recipe = findWeapon(id)?.recipe;
	if (result !== "ok" || recipe === undefined) {
		return result;
	}
	wallet.money -= recipe.money;
	wallet.combat.essence -= recipe.essence;
	for (const oreId of ORE_IDS) {
		const needed = recipe.ores[oreId] ?? 0;
		if (needed > 0) {
			wallet.bag[oreId] = (wallet.bag[oreId] ?? 0) - needed;
		}
	}
	wallet.combat.weapons.push(id);
	wallet.combat.equipped = id;
	return "ok";
}

/** The "next weapon" goal: the first weapon in forge order the player does not own yet. */
export function nextWeapon(combat: CombatData): WeaponDef | undefined {
	return WEAPONS.find((weapon) => weapon.recipe !== undefined && !combat.weapons.includes(weapon.id));
}

/** Far above the number of weapons; only stops a save from growing without end. */
const MAX_OWNED_WEAPONS = 200;

/** Forces the saved combat data into shape. Unknown weapon ids are kept (a newer server's weapon is not lost). */
export function repairCombat(data: PlainTable, repairs: string[]): void {
	const combat = repairTable(data, "combat", "combat", repairs);
	const raw = combat.weapons;
	const owned: string[] = [];
	if (typeIs(raw, "table")) {
		for (const id of raw as unknown[]) {
			if (typeIs(id, "string") && id.size() <= 64 && !owned.includes(id) && owned.size() < MAX_OWNED_WEAPONS) {
				owned.push(id);
			}
		}
	}
	let changed = !typeIs(raw, "table") || owned.size() !== (raw as unknown[]).size();
	if (!owned.includes(STARTER_WEAPON)) {
		owned.push(STARTER_WEAPON);
		changed = true;
	}
	if (changed) {
		repairs.push("combat.weapons");
	}
	combat.weapons = owned;
	if (!typeIs(combat.equipped, "string") || !owned.includes(combat.equipped)) {
		combat.equipped = STARTER_WEAPON;
		repairs.push("combat.equipped");
	}
	repairCountMap(combat, "mastery", WEAPON_CLASS_IDS, "combat.mastery", repairs);
	repairInteger(combat, "essence", 0, MAX_COUNTER, 0, "combat.essence", repairs);
	repairInteger(combat, "bestWave", 0, ARENA.maxWave, 0, "combat.bestWave", repairs);
}
