// What a player owns for fighting (saved in the profile) and forging weapons. Forging is never random.
import { ARENA } from "shared/config/combat/arena";
import { ORE_IDS } from "shared/config/world/ores";
import {
	MAX_TEMPER,
	STARTER_WEAPON,
	TEMPER_COST,
	WEAPONS,
	WEAPON_CLASSES,
	REMOVED_WEAPON_CLASSES,
	REMOVED_WEAPON_IDS,
	WEAPON_CLASS_IDS,
	WeaponDef,
} from "shared/config/combat/weapons";
import { bonusesOf, masteryLevel, rollDamage } from "../fight/bonuses";
import { MAX_COUNTER, repairCountMap, repairInteger, repairTable } from "shared/lib/repair";
import { PlainTable } from "shared/lib/tables";

export interface CombatData {
	/** Ids of forged weapons, the starter included. */
	weapons: string[];
	equipped: string;
	/** Tempering level per weapon id (missing = 0). */
	temper: { [key: string]: number | undefined };
	/** Defeated enemies per weapon class. */
	mastery: { [key: string]: number | undefined };
	/** Monster essence: a forging material that only fighting gives. */
	essence: number;
	/** The highest arena wave the player has helped to clear. */
	bestWave: number;
}

export function newCombatData(): CombatData {
	return { weapons: [STARTER_WEAPON], equipped: STARTER_WEAPON, temper: {}, mastery: {}, essence: 0, bestWave: 0 };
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

export function temperOf(combat: CombatData, id: string): number {
	return math.clamp(combat.temper[id] ?? 0, 0, MAX_TEMPER);
}

/** What the next tempering level of this weapon costs; undefined at the top or for an unknown weapon. */
export function temperCost(combat: CombatData, id: string): { essence: number; money: number } | undefined {
	const weapon = findWeapon(id);
	const level = temperOf(combat, id) + 1;
	if (weapon === undefined || level > MAX_TEMPER) {
		return undefined;
	}
	const price = TEMPER_COST[weapon.rarity];
	return { essence: price.essence * level, money: price.money * level * level };
}

export type TemperCheck = "ok" | "unknown" | "maxed" | "essence" | "money";

export function checkTemper(wallet: ForgeWallet, id: string): TemperCheck {
	if (findWeapon(id) === undefined || !wallet.combat.weapons.includes(id)) {
		return "unknown";
	}
	const price = temperCost(wallet.combat, id);
	if (price === undefined) {
		return "maxed";
	}
	if (wallet.combat.essence < price.essence) {
		return "essence";
	}
	return wallet.money < price.money ? "money" : "ok";
}

/** Pays and raises the level in one step (nothing here yields). */
export function temperWeapon(wallet: ForgeWallet, id: string): TemperCheck {
	const result = checkTemper(wallet, id);
	const price = temperCost(wallet.combat, id);
	if (result !== "ok" || price === undefined) {
		return result;
	}
	wallet.money -= price.money;
	wallet.combat.essence -= price.essence;
	wallet.combat.temper[id] = temperOf(wallet.combat, id) + 1;
	return "ok";
}

/** The "next weapon" goal: the first weapon in forge order the player does not own yet. */
export function nextWeapon(combat: CombatData): WeaponDef | undefined {
	return WEAPONS.find((weapon) => weapon.recipe !== undefined && !combat.weapons.includes(weapon.id));
}

/** Far above the number of weapons; only stops a save from growing without end. */
const MAX_OWNED_WEAPONS = 200;

/** Forces the saved combat data into shape. Unknown weapon ids are kept (a newer server's weapon is not lost), except the ids of the removed old design. */
export function repairCombat(data: PlainTable, repairs: string[]): void {
	const combat = repairTable(data, "combat", "combat", repairs);
	const raw = combat.weapons;
	const owned: string[] = [];
	if (typeIs(raw, "table")) {
		for (const id of raw as unknown[]) {
			if (
				typeIs(id, "string") &&
				id.size() <= 64 &&
				!REMOVED_WEAPON_IDS.has(id) &&
				!owned.includes(id) &&
				owned.size() < MAX_OWNED_WEAPONS
			) {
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
	const temper = repairTable(combat, "temper", "combat.temper", repairs);
	for (const id of REMOVED_WEAPON_IDS) {
		if (temper[id] !== undefined) {
			temper[id] = undefined;
			repairs.push(`combat.temper.${id}`);
		}
	}
	for (const weapon of WEAPONS) {
		if (temper[weapon.id] !== undefined) {
			repairInteger(temper, weapon.id, 0, MAX_TEMPER, 0, `combat.temper.${weapon.id}`, repairs);
		}
	}
	const mastery = repairTable(combat, "mastery", "combat.mastery", repairs);
	for (const classId of REMOVED_WEAPON_CLASSES) {
		if (mastery[classId] !== undefined) {
			mastery[classId] = undefined;
			repairs.push(`combat.mastery.${classId}`);
		}
	}
	repairCountMap(combat, "mastery", WEAPON_CLASS_IDS, "combat.mastery", repairs);
	repairInteger(combat, "essence", 0, MAX_COUNTER, 0, "combat.essence", repairs);
	repairInteger(combat, "bestWave", 0, ARENA.maxWave, 0, "combat.bestWave", repairs);
}

/** One plain hit with the held weapon: no combo, no blessings, and a roll of 1 can never be a critical hit. */
export function plainHitDamage(data: CombatData): number {
	const weapon = equippedWeapon(data);
	return rollDamage(
		weapon,
		WEAPON_CLASSES[weapon.class],
		1,
		masteryLevel(data.mastery[weapon.class] ?? 0),
		bonusesOf({}),
		1,
		temperOf(data, weapon.id),
	).amount;
}
