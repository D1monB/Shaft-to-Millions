// Saving what the player wears into a kit and putting a kit on. Pure: it changes only the equipped choices of things the
// player already owns, so a kit can never create, move or delete an item (docs/briefs/pvp-arena-plan.md).
import { ArmorState, equipArmor, unequipArmor } from "shared/features/armor";
import type { OwnedItem } from "shared/features/chests";
import { CombatData, equipWeapon } from "shared/features/combat";
import { Equipped, equipItem, newEquipped } from "shared/features/equipment";
import { GearState, tryEquipGear } from "shared/features/upgrades";
import { Kit, KitPlace, Owned, newKit, ownedPart, setRisk } from "./kits";
import { KIT_MAX_ARMOR, KIT_MAX_ITEMS } from "./tuning";

/** The parts of a profile a kit reads and changes. */
export interface KitSubject {
	readonly gear: GearState;
	readonly combat: CombatData;
	readonly armor: ArmorState;
	readonly inventory: ReadonlyArray<OwnedItem>;
	equipped: Equipped;
}

/** What the player really owns, for cutting a kit down to it. */
export function ownedOf(subject: KitSubject): Owned {
	return {
		weapons: new Set(subject.combat.weapons),
		gear: new Set(subject.gear.owned),
		armorUids: new Set(subject.armor.items.map((piece) => piece.uid)),
		itemUids: new Set(subject.inventory.map((owned) => owned.uid)),
	};
}

/** The kit that matches what is worn right now. The risk list is never taken from here: the player picks it. */
export function captureKit(subject: KitSubject): Kit {
	const kit = newKit();
	kit.weapon = subject.combat.equipped;
	kit.pickaxe = subject.gear.equipped.pickaxe;
	kit.bag = subject.gear.equipped.bag;
	kit.shoes = subject.gear.equipped.shoes;
	for (const [, uid] of pairs(subject.armor.equipped)) {
		if (typeIs(uid, "string") && kit.armor.size() < KIT_MAX_ARMOR) {
			kit.armor.push(uid);
		}
	}
	const worn = subject.equipped;
	for (const uid of [worn.speedAura, worn.pickaxeAura, ...worn.pets]) {
		if (uid !== undefined && kit.items.size() < KIT_MAX_ITEMS) {
			kit.items.push(uid);
		}
	}
	return kit;
}

export interface ApplyReport {
	/** How many things were put on (not counting the ones already worn). */
	readonly changed: number;
	/** How many named things the player no longer has (sold, never owned) and were skipped. */
	readonly missing: number;
}

function sameWorn(a: Equipped, b: Equipped): boolean {
	return (
		a.speedAura === b.speedAura &&
		a.pickaxeAura === b.pickaxeAura &&
		a.pets.size() === b.pets.size() &&
		a.pets.every((uid, index) => uid === b.pets[index])
	);
}

/**
 * Puts a kit on. Only categories the kit names are touched: a kit with no armor leaves the worn armor alone, so a kit
 * that was never filled changes nothing. Things the player no longer owns are skipped.
 */
export function applyKit(subject: KitSubject, kit: Kit): ApplyReport {
	const present = ownedPart(kit, ownedOf(subject));
	let changed = 0;
	if (present.weapon !== undefined && equipWeapon(subject.combat, present.weapon)) {
		changed += 1;
	}
	for (const id of [present.pickaxe, present.bag, present.shoes]) {
		if (id !== undefined) {
			const result = tryEquipGear(id, subject.gear);
			if (result.ok) {
				subject.gear.equipped[result.slot] = id;
				changed += 1;
			}
		}
	}
	if (present.armor.size() > 0) {
		const wornNow: string[] = [];
		for (const [, uid] of pairs(subject.armor.equipped)) {
			if (typeIs(uid, "string")) {
				wornNow.push(uid);
			}
		}
		for (const uid of wornNow) {
			if (!present.armor.includes(uid)) {
				unequipArmor(subject.armor, uid);
				changed += 1;
			}
		}
		for (const uid of present.armor) {
			if (equipArmor(subject.armor, uid)) {
				changed += 1;
			}
		}
	}
	if (present.items.size() > 0) {
		const fresh = newEquipped();
		for (const uid of present.items) {
			equipItem(subject.inventory, fresh, uid);
		}
		// Counted only when something really differs, so putting the same kit on twice is a no-op.
		if (!sameWorn(subject.equipped, fresh)) {
			changed += 1;
		}
		subject.equipped = fresh;
	}
	const named =
		(kit.weapon !== undefined ? 1 : 0) +
		(kit.pickaxe !== undefined ? 1 : 0) +
		(kit.bag !== undefined ? 1 : 0) +
		(kit.shoes !== undefined ? 1 : 0) +
		kit.armor.size() +
		kit.items.size();
	const kept =
		(present.weapon !== undefined ? 1 : 0) +
		(present.pickaxe !== undefined ? 1 : 0) +
		(present.bag !== undefined ? 1 : 0) +
		(present.shoes !== undefined ? 1 : 0) +
		present.armor.size() +
		present.items.size();
	return { changed, missing: named - kept };
}

/**
 * The kit to save for a place: what is worn now. Things already at risk stay at risk if they are still in the kit; a
 * new risk is never added by saving, the player picks it on purpose.
 */
export function saveKit(subject: KitSubject, place: KitPlace, old: Kit): Kit {
	const saved = captureKit(subject);
	for (const key of old.risk) {
		setRisk(saved, place, key, true);
	}
	return saved;
}
