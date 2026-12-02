// Forces a saved armor table into a valid state. Used by the profile sanitizer.
import { ARMOR_SLOTS } from "shared/config/gear/armor";
import { MAX_COUNTER, repairInteger, repairTable } from "shared/lib/repair";
import { PlainTable } from "shared/lib/tables";
import { ArmorItem, findArmorPiece, isArmorRarity } from "./armor";
import { ARMOR_LIMIT, MARKET_OFFERS } from "./tuning";

/** "a" followed by 1-12 digits: always parseable and always below MAX_COUNTER. */
function isArmorUid(uid: unknown): uid is string {
	return typeIs(uid, "string") && string.match(uid, "^a%d%d?%d?%d?%d?%d?%d?%d?%d?%d?%d?%d?$")[0] !== undefined;
}

/** Bought offers: unique small whole numbers of one stock. */
function repairMarket(armor: PlainTable, repairs: string[]): void {
	repairInteger(armor, "marketRotation", 0, MAX_COUNTER, 0, "armor.marketRotation", repairs);
	const raw = armor.marketBought;
	const bought: number[] = [];
	let entries = 0;
	if (typeIs(raw, "table")) {
		for (const [, index] of pairs(raw as unknown as Record<string, defined>)) {
			entries += 1;
			if (typeIs(index, "number") && index % 1 === 0 && index >= 0 && index < MARKET_OFFERS) {
				if (!bought.includes(index)) {
					bought.push(index);
				}
			}
		}
	}
	if (!typeIs(raw, "table") || bought.size() !== entries) {
		repairs.push("armor.marketBought");
	}
	armor.marketBought = bought;
}

/**
 * Known pieces with unique uids, at most the limit; worn uids point at an owned piece of that slot; nextUid is past
 * every uid in use.
 */
export function repairArmor(data: PlainTable, repairs: string[]): void {
	const armor = repairTable(data, "armor", "armor", repairs);
	const raw = armor.items;
	const items: ArmorItem[] = [];
	const slotOf = new Map<string, string>();
	let entries = 0;
	let highest = 0;
	if (typeIs(raw, "table")) {
		// pairs, not forEach: a damaged list may have holes or text keys.
		for (const [, entry] of pairs(raw as unknown as Record<string, defined>)) {
			entries += 1;
			if (!typeIs(entry, "table") || items.size() >= ARMOR_LIMIT) {
				continue;
			}
			const { uid, id, rarity } = entry as { uid?: unknown; id?: unknown; rarity?: unknown };
			const piece = findArmorPiece(id);
			if (!isArmorUid(uid) || slotOf.has(uid) || piece === undefined || !isArmorRarity(rarity)) {
				continue;
			}
			slotOf.set(uid, piece.slot);
			items.push({ uid, id: id as ArmorItem["id"], rarity });
			highest = math.max(highest, tonumber(uid.sub(2)) ?? 0);
		}
	}
	if (!typeIs(raw, "table") || items.size() !== entries) {
		repairs.push("armor.items");
	}
	armor.items = items;

	const equipped = repairTable(armor, "equipped", "armor.equipped", repairs);
	for (const slot of ARMOR_SLOTS) {
		const uid = equipped[slot];
		if (uid !== undefined && (!typeIs(uid, "string") || slotOf.get(uid) !== slot)) {
			equipped[slot] = undefined;
			repairs.push(`armor.equipped.${slot}`);
		}
	}
	repairMarket(armor, repairs);
	repairInteger(armor, "nextUid", 1, MAX_COUNTER, 1, "armor.nextUid", repairs);
	if ((armor.nextUid as number) <= highest) {
		armor.nextUid = highest + 1;
		repairs.push("armor.nextUid");
	}
}
