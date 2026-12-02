// Pure armor rules: what a piece gives, what the worn pieces add up to, and owning, wearing and selling them.
// The server applies these numbers; the client shows the very same ones.
import {
	ARMOR_RARITIES,
	ARMOR_RARITY_POWER,
	ARMOR_RARITY_VALUE,
	ARMOR_SETS,
	ARMOR_SLOTS,
	ArmorId,
	ArmorSetDef,
	ArmorSlot,
} from "shared/config/gear/armor";
import type { Rarity } from "shared/config/gear/items";
import { ARMOR_LIMIT, BASE_MAX_HEALTH, DEFENSE_CAP } from "./tuning";

export interface ArmorItem {
	uid: string;
	id: ArmorId;
	rarity: Rarity;
}

export type EquippedArmor = { [K in ArmorSlot]?: string };

export interface ArmorState {
	items: ArmorItem[];
	/** Worn item uids. */
	equipped: EquippedArmor;
	/** Next uid number. Only grows, so a uid is never reused. */
	nextUid: number;
	/** The market stock the purchases below belong to, and which of its offers were bought. */
	marketRotation: number;
	marketBought: number[];
}

export interface ArmorDrop {
	readonly id: ArmorId;
	readonly rarity: Rarity;
}

export function newArmorState(): ArmorState {
	return { items: [], equipped: {}, nextUid: 1, marketRotation: 0, marketBought: [] };
}

export interface ArmorPiece {
	readonly set: ArmorSetDef;
	/** 1 for the first set. */
	readonly level: number;
	readonly slot: ArmorSlot;
}

/** The set and slot behind an armor id, or undefined for anything else. Safe on any input. */
export function findArmorPiece(id: unknown): ArmorPiece | undefined {
	if (!typeIs(id, "string")) {
		return undefined;
	}
	for (let index = 0; index < ARMOR_SETS.size(); index++) {
		const set = ARMOR_SETS[index];
		for (const slot of ARMOR_SLOTS) {
			if (id === `${set.id}_${slot}`) {
				return { set, level: index + 1, slot };
			}
		}
	}
	return undefined;
}

export function isArmorRarity(value: unknown): value is Rarity {
	return typeIs(value, "string") && (ARMOR_RARITIES as ReadonlyArray<string>).includes(value);
}

export interface ArmorStats {
	readonly health: number;
	/** Share of monster damage blocked: 0.04 = 4%. */
	readonly defense: number;
}

/** What one piece gives, not rounded: only totals and labels are rounded. */
export function pieceStats(item: ArmorDrop): ArmorStats {
	const piece = findArmorPiece(item.id);
	if (piece === undefined) {
		return { health: 0, defense: 0 };
	}
	const power = ARMOR_RARITY_POWER[item.rarity];
	return {
		health: piece.set.health[piece.slot] * power,
		defense: (piece.set.defense[piece.slot] * power) / 100,
	};
}

export function armorSellValue(item: ArmorDrop): number {
	const piece = findArmorPiece(item.id);
	return piece === undefined ? 0 : math.floor(piece.set.sellValue * ARMOR_RARITY_VALUE[item.rarity]);
}

export function findArmorItem(state: ArmorState, uid: string | undefined): ArmorItem | undefined {
	return uid === undefined ? undefined : state.items.find((item) => item.uid === uid);
}

/** Everything worn, added up. A uid that is gone or sits in the wrong slot counts for nothing. */
export function armorStats(state: ArmorState): ArmorStats {
	let health = 0;
	let defense = 0;
	for (const slot of ARMOR_SLOTS) {
		const item = findArmorItem(state, state.equipped[slot]);
		if (item !== undefined && findArmorPiece(item.id)?.slot === slot) {
			const stats = pieceStats(item);
			health += stats.health;
			defense += stats.defense;
		}
	}
	return { health: math.floor(health + 0.5), defense: math.min(defense, DEFENSE_CAP) };
}

export function maxHealthFor(state: ArmorState): number {
	return BASE_MAX_HEALTH + armorStats(state).health;
}

/** A monster hit after armor. */
export function damageThroughArmor(damage: number, state: ArmorState): number {
	return damage * (1 - armorStats(state).defense);
}

export function isArmorEquipped(state: ArmorState, uid: string): boolean {
	return ARMOR_SLOTS.some((slot) => state.equipped[slot] === uid);
}

/** Wears an owned piece in its slot, replacing what was there. False when nothing changed. */
export function equipArmor(state: ArmorState, uid: string): boolean {
	const item = findArmorItem(state, uid);
	const piece = item !== undefined ? findArmorPiece(item.id) : undefined;
	if (piece === undefined || state.equipped[piece.slot] === uid) {
		return false;
	}
	state.equipped[piece.slot] = uid;
	return true;
}

export function unequipArmor(state: ArmorState, uid: string): boolean {
	let changed = false;
	for (const slot of ARMOR_SLOTS) {
		if (state.equipped[slot] === uid) {
			state.equipped[slot] = undefined;
			changed = true;
		}
	}
	return changed;
}

/** Sells a spare piece and returns the dollars to add. A worn or unknown one is refused (0). */
export function sellArmor(state: ArmorState, uid: string): number {
	const index = state.items.findIndex((item) => item.uid === uid);
	if (index < 0 || isArmorEquipped(state, uid)) {
		return 0;
	}
	const value = armorSellValue(state.items[index]);
	state.items.remove(index);
	return value;
}

export type ReceiveArmorResult =
	{ readonly kept: true; readonly item: ArmorItem } | { readonly kept: false; readonly money: number };

/**
 * Gives the player a new piece. With no room it is turned into its resale money instead (the caller adds it), so a
 * drop is never silently lost.
 */
export function receiveArmor(state: ArmorState, drop: ArmorDrop): ReceiveArmorResult {
	if (state.items.size() >= ARMOR_LIMIT) {
		return { kept: false, money: armorSellValue(drop) };
	}
	const item: ArmorItem = { uid: `a${state.nextUid}`, id: drop.id, rarity: drop.rarity };
	state.nextUid += 1;
	state.items.push(item);
	return { kept: true, item };
}
