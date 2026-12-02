// What the inventory shows: every owned thing as one square, per tab. The buttons only send the intent; the server
// checks ownership and works out every price.
import { contentIcon, CLASS_ART } from "shared/config/ui/icons";
import { ART } from "shared/config/ui/icons";
import type { ArmorSlot } from "shared/config/gear/armor";
import { BAGS } from "shared/config/gear/bags";
import { ITEMS, ItemKind, Rarity } from "shared/config/gear/items";
import { PICKAXES } from "shared/config/gear/pickaxes";
import { SHOES } from "shared/config/gear/shoes";
import { WEAPONS, WEAPON_CLASSES, WeaponRarity } from "shared/config/combat/weapons";
import {
	EQUIP_ARMOR_REMOTE,
	SELL_ARMOR_REMOTE,
	UNEQUIP_ARMOR_REMOTE,
	armorSellValue,
	findArmorPiece,
	isArmorEquipped,
	pieceStats,
} from "shared/features/armor";
import { EQUIP_WEAPON_REMOTE, temperOf } from "shared/features/combat";
import { EQUIP_GEAR_REMOTE, GEAR_BY_SLOT, GEAR_SLOTS, GearSlot, gearCardState } from "shared/features/upgrades";
import { ORE_IDS } from "shared/config/world/ores";
import { StringKey } from "shared/config/i18n";
import {
	EQUIP_REMOTE,
	ItemGroup,
	LoadoutSlotId,
	SELL_ITEM_REMOTE,
	UNEQUIP_REMOTE,
	groupInventory,
	itemSellValue,
} from "shared/features/equipment";
import { nameKeys } from "shared/features/i18n";
import { PlayerView } from "shared/features/profile";
import { formatPercent } from "shared/lib/format";
import { t } from "client/lib/i18n";
import { KIND_ICONS, RARITY_LIGHT, RARITY_RAMPS, effectText } from "client/lib/item-display";
import { oreTemplate, petTemplate, pickaxeTemplate } from "client/lib/model-icon";
import { sendToServer } from "client/lib/remotes";
import { resourceIcon } from "client/lib/resource-tile";
import { Ramp } from "client/lib/ui-kit";

export type Tab = "gear" | "weapons" | "effects" | "materials";

export const TABS: ReadonlyArray<{ readonly key: Tab; readonly label: StringKey }> = [
	{ key: "gear", label: "inventory.tab.gear" },
	{ key: "weapons", label: "inventory.tab.weapons" },
	{ key: "effects", label: "inventory.tab.effects" },
	{ key: "materials", label: "inventory.tab.materials" },
];

/** What the bottom buttons can do with the chosen square. A thing without `use` is worn already or only held. */
export interface Use {
	/** "Equip" or "Unequip". */
	readonly label: StringKey;
	readonly run: () => void;
}

/** One square of the grid, whatever it holds. */
export interface Entry {
	readonly key: string;
	readonly name: string;
	/** The line under the grid when this square is chosen. */
	readonly info: string;
	readonly icon: string;
	readonly model?: Instance;
	readonly ramp?: Ramp;
	readonly line?: Color3;
	readonly count: number;
	readonly equipped: boolean;
	readonly use?: Use;
	/** Where it is worn on the character; things without a slot are not dragged. */
	readonly slot?: LoadoutSlotId;
	/** True when it can be taken off, not only swapped. */
	readonly removable?: boolean;
	/** A short mark in the corner: the level of a piece of armor. */
	readonly tag?: string;
	/** Only spare chest items and spare armor can be sold. */
	readonly sale?: { readonly price: number; readonly run: () => void };
}

export const GEAR_ICONS: { readonly [K in GearSlot]: string } = { pickaxe: "⛏️", bag: ART.inventory, shoes: ART.speed };
/** Gear colours climb along the catalogue, as in the shop, so the best gear looks the best. */
const GEAR_RARITIES: ReadonlyArray<Rarity> = ["common", "uncommon", "rare", "epic", "legendary"];
const WEAPON_LOOKS: { readonly [K in WeaponRarity]: Rarity } = {
	common: "common",
	rare: "rare",
	epic: "epic",
	legendary: "legendary",
	mythic: "epic",
};
export const BASE_WALK_SPEED = 16;
export const ARMOR_ICONS: { readonly [K in ArmorSlot]: string } = { helmet: "⛑️", chest: "🦺", legs: "👖" };

function gearInfo(slot: GearSlot, index: number): string {
	if (slot === "pickaxe") {
		const def = PICKAXES[index];
		return t("shop.pickaxeStats", { power: def.power, seconds: def.swingSeconds });
	}
	if (slot === "bag") {
		return t("shop.bagEffect", { capacity: BAGS[index].capacity });
	}
	const faster = SHOES[index].walkSpeed / BASE_WALK_SPEED - 1;
	return faster > 0 ? t("shop.shoesFaster", { percent: formatPercent(faster) }) : t("shop.shoesNormal");
}

/** Worn things come first, so the four large squares show what the player has on. */
function wornFirst(entries: Entry[]): Entry[] {
	return [...entries.filter((entry) => entry.equipped), ...entries.filter((entry) => !entry.equipped)];
}

/** Owned pickaxes, bags and shoes. One of each is always worn, so there is nothing to take off or sell. */
function gearEntries(view: PlayerView): Entry[] {
	const entries: Entry[] = [];
	for (const slot of GEAR_SLOTS) {
		const items = GEAR_BY_SLOT[slot];
		items.forEach((def, index) => {
			const state = gearCardState(def.id, view.gear);
			if (state !== "equipped" && state !== "owned") {
				return;
			}
			const step = math.floor((index * GEAR_RARITIES.size()) / items.size());
			const look = GEAR_RARITIES[math.clamp(step, 0, GEAR_RARITIES.size() - 1)];
			const pickaxe = PICKAXES.find((candidate) => candidate.id === def.id);
			const name = t(nameKeys.gear(def.id));
			entries.push({
				key: def.id,
				name,
				info: `${name}  ·  ${gearInfo(slot, index)}`,
				icon: contentIcon("gear", def.id, GEAR_ICONS[slot]),
				model: pickaxe !== undefined ? pickaxeTemplate(pickaxe.tool) : undefined,
				ramp: RARITY_RAMPS[look],
				line: RARITY_LIGHT[look],
				count: 1,
				slot: slot === "shoes" ? "boots" : slot,
				equipped: state === "equipped",
				use:
					state === "owned"
						? { label: "common.equip", run: () => sendToServer(EQUIP_GEAR_REMOTE, def.id) }
						: undefined,
			});
		});
	}
	return wornFirst(entries);
}

function weaponEntries(view: PlayerView): Entry[] {
	const owned = WEAPONS.filter((weapon) => view.combat.weapons.includes(weapon.id));
	return wornFirst(
		owned.map((weapon) => {
			const look = WEAPON_LOOKS[weapon.rarity];
			const held = view.combat.equipped === weapon.id;
			const temper = temperOf(view.combat, weapon.id);
			const base = t(nameKeys.weapon(weapon.id));
			const name = temper > 0 ? `${base} +${temper}` : base;
			return {
				key: weapon.id,
				name,
				info: `${name}  ·  ${t(`class.${weapon.class}` as StringKey)}  ·  ${t(nameKeys.rarity(weapon.rarity))}`,
				icon: contentIcon("weapon", weapon.id, CLASS_ART[weapon.class] ?? WEAPON_CLASSES[weapon.class].icon),
				ramp: RARITY_RAMPS[look],
				line: RARITY_LIGHT[look],
				count: 1,
				slot: "weapon" as const,
				equipped: held,
				use: held
					? undefined
					: { label: "common.equip", run: () => sendToServer(EQUIP_WEAPON_REMOTE, weapon.id) },
			};
		}),
	);
}

function itemEntry(group: ItemGroup): Entry {
	const def = ITEMS[group.item];
	const uid = group.uids[0];
	return {
		// Each kind of aura has a slot on the character; pets have none.
		slot: def.kind === "pet" ? undefined : def.kind,
		removable: true,
		key: `${group.item}_${group.equipped}`,
		name: t(nameKeys.item(group.item)),
		info: `${t(nameKeys.item(group.item))}  ·  ${t(nameKeys.rarity(def.rarity))}  ·  ${effectText(def.kind, def.bonus)}`,
		icon: contentIcon("item", group.item, KIND_ICONS[def.kind]),
		model: def.kind === "pet" ? petTemplate(group.item) : undefined,
		ramp: RARITY_RAMPS[def.rarity],
		line: RARITY_LIGHT[def.rarity],
		count: group.uids.size(),
		equipped: group.equipped,
		use: group.equipped
			? { label: "common.unequip", run: () => sendToServer(UNEQUIP_REMOTE, uid) }
			: { label: "common.equip", run: () => sendToServer(EQUIP_REMOTE, uid) },
		sale: group.equipped
			? undefined
			: { price: itemSellValue(group.item), run: () => sendToServer(SELL_ITEM_REMOTE, uid) },
	};
}

/** Pets and auras from chests: the things that give bonuses. */
function effectEntries(view: PlayerView): Entry[] {
	const kinds: ReadonlyArray<ItemKind> = ["pet", "speedAura", "pickaxeAura"];
	const entries: Entry[] = [];
	for (const kind of kinds) {
		for (const group of groupInventory(view.inventory, view.equipped, kind)) {
			entries.push(itemEntry(group));
		}
	}
	return wornFirst(entries);
}

/** Mined ore in the bag and the essence from the arena. Nothing to press here: ore is sold at the seller. */
function materialEntries(view: PlayerView): Entry[] {
	const entries: Entry[] = [];
	const add = (key: string, name: string, count: number, icon: string, model?: Instance) =>
		entries.push({ key, name, info: `${name}  ·  ${count}`, icon, model, count, equipped: false });
	for (const id of ORE_IDS) {
		const count = view.bag[id] ?? 0;
		if (count > 0) {
			add(id, t(nameKeys.ore(id)), count, resourceIcon(id), oreTemplate(id));
		}
	}
	if (view.combat.essence > 0) {
		add("essence", t("combat.essence"), view.combat.essence, "🔷");
	}
	return entries;
}

/** Armor monsters dropped. Unlike the shop gear it can be taken off, and a spare piece can be sold. */
function armorEntries(view: PlayerView): Entry[] {
	const entries: Entry[] = [];
	for (const item of view.armor.items) {
		const piece = findArmorPiece(item.id);
		if (piece === undefined) {
			continue;
		}
		const uid = item.uid;
		const worn = isArmorEquipped(view.armor, uid);
		const name = t(nameKeys.armor(item.id));
		const stats = pieceStats(item);
		const effect = t("armor.stats", {
			health: math.floor(stats.health + 0.5),
			defense: formatPercent(stats.defense),
		});
		entries.push({
			key: uid,
			name,
			info: `${name}  ·  ${t(nameKeys.rarity(item.rarity))}  ·  ${effect}`,
			icon: contentIcon("armor", item.id, ARMOR_ICONS[piece.slot]),
			ramp: RARITY_RAMPS[item.rarity],
			line: RARITY_LIGHT[item.rarity],
			count: 1,
			slot: piece.slot,
			removable: true,
			equipped: worn,
			tag: t("armor.level", { level: piece.level }),
			use: {
				label: worn ? "common.unequip" : "common.equip",
				run: () => sendToServer(worn ? UNEQUIP_ARMOR_REMOTE : EQUIP_ARMOR_REMOTE, uid),
			},
			sale: worn ? undefined : { price: armorSellValue(item), run: () => sendToServer(SELL_ARMOR_REMOTE, uid) },
		});
	}
	return entries;
}

export function entriesOf(view: PlayerView, tab: Tab): Entry[] {
	if (tab === "gear") {
		return wornFirst([...gearEntries(view), ...armorEntries(view)]);
	}
	if (tab === "weapons") {
		return weaponEntries(view);
	}
	return tab === "effects" ? effectEntries(view) : materialEntries(view);
}
