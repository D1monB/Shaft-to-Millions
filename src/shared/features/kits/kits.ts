// Kits (docs/briefs/pvp-arena-plan.md): the player's saved choice of what to carry to a place. Pure logic.
// A kit never owns anything: it only NAMES things the player already has, so a kit cannot duplicate or lose an item.
// Things can be lost only in the PvP arena, and only those the player put "at risk" in the PvP kit (decision 130).
import { KIT_MAX_ARMOR, KIT_MAX_ID_LENGTH, KIT_MAX_ITEMS, KIT_MAX_RISK } from "./tuning";

export type KitPlace = "mine" | "arena" | "pvp";
export const KIT_PLACES: ReadonlyArray<KitPlace> = ["mine", "arena", "pvp"];

/** What can be put at risk: only what the player forged or bought with money. Never pets, auras or relics. */
export type RiskKind = "weapon" | "pickaxe" | "bag" | "shoes" | "armor";
const RISK_KINDS: ReadonlyArray<RiskKind> = ["weapon", "pickaxe", "bag", "shoes", "armor"];

export interface Kit {
	/** Combat weapon id. */
	weapon?: string;
	/** Gear ids. */
	pickaxe?: string;
	bag?: string;
	shoes?: string;
	/** Worn armor uids ("a12"). */
	armor: string[];
	/** Pet and aura uids from the inventory. */
	items: string[];
	/** Things at risk, as "kind:id" keys. Only the PvP kit may have any. */
	risk: string[];
}

export type KitState = { readonly [P in KitPlace]: Kit };

export function newKit(): Kit {
	return { armor: [], items: [], risk: [] };
}

export function newKitState(): KitState {
	return { mine: newKit(), arena: newKit(), pvp: newKit() };
}

export function isKitPlace(value: unknown): value is KitPlace {
	return typeIs(value, "string") && (KIT_PLACES as ReadonlyArray<string>).includes(value);
}

export function isRiskKind(value: unknown): value is RiskKind {
	return typeIs(value, "string") && (RISK_KINDS as ReadonlyArray<string>).includes(value);
}

export function riskKey(kind: RiskKind, id: string): string {
	return `${kind}:${id}`;
}

/** Splits "weapon:sword_x" into its parts, or undefined when it is not a valid key. */
export function parseRiskKey(key: unknown): { readonly kind: RiskKind; readonly id: string } | undefined {
	if (!typeIs(key, "string") || key.size() > KIT_MAX_ID_LENGTH + 8) {
		return undefined;
	}
	const [colon] = string.find(key, ":", 1, true);
	if (colon === undefined) {
		return undefined;
	}
	const kind = key.sub(1, colon - 1);
	const id = key.sub(colon + 1);
	if (!isRiskKind(kind) || id.size() === 0 || id.size() > KIT_MAX_ID_LENGTH) {
		return undefined;
	}
	return { kind, id };
}

/** What the player really has: a kit is cut down to this before it is used. */
export interface Owned {
	readonly weapons: ReadonlySet<string>;
	readonly gear: ReadonlySet<string>;
	readonly armorUids: ReadonlySet<string>;
	readonly itemUids: ReadonlySet<string>;
}

const isId = (value: unknown): value is string =>
	typeIs(value, "string") && value.size() > 0 && value.size() <= KIT_MAX_ID_LENGTH;

function uniqueIds(raw: unknown, limit: number): string[] {
	const out: string[] = [];
	if (typeIs(raw, "table")) {
		for (const value of raw as unknown[]) {
			if (isId(value) && !out.includes(value) && out.size() < limit) {
				out.push(value);
			}
		}
	}
	return out;
}

/** Whether a "kind:id" key names something that is in the kit. */
function inKit(kit: Kit, kind: RiskKind, id: string): boolean {
	if (kind === "armor") {
		return kit.armor.includes(id);
	}
	return kit[kind] === id;
}

/**
 * Forces a saved kit into shape: only valid ids and uids, no repeats, risk only for things that are in the kit and
 * never more than KIT_MAX_RISK. Anything broken is dropped, never guessed.
 */
export function repairKit(raw: unknown, place: KitPlace): Kit {
	const kit = newKit();
	if (!typeIs(raw, "table")) {
		return kit;
	}
	const saved = raw as { [key: string]: unknown };
	if (isId(saved.weapon)) {
		kit.weapon = saved.weapon;
	}
	if (isId(saved.pickaxe)) {
		kit.pickaxe = saved.pickaxe;
	}
	if (isId(saved.bag)) {
		kit.bag = saved.bag;
	}
	if (isId(saved.shoes)) {
		kit.shoes = saved.shoes;
	}
	kit.armor = uniqueIds(saved.armor, KIT_MAX_ARMOR);
	kit.items = uniqueIds(saved.items, KIT_MAX_ITEMS);
	// Only the PvP arena can take things from a player, so only its kit may carry a risk.
	if (place === "pvp" && typeIs(saved.risk, "table")) {
		for (const key of saved.risk as unknown[]) {
			const parsed = parseRiskKey(key);
			if (parsed !== undefined && typeIs(key, "string") && inKit(kit, parsed.kind, parsed.id)) {
				if (!kit.risk.includes(key) && kit.risk.size() < KIT_MAX_RISK) {
					kit.risk.push(key);
				}
			}
		}
	}
	return kit;
}

export function repairKits(raw: unknown): KitState {
	const saved = typeIs(raw, "table") ? (raw as { [key: string]: unknown }) : {};
	return {
		mine: repairKit(saved.mine, "mine"),
		arena: repairKit(saved.arena, "arena"),
		pvp: repairKit(saved.pvp, "pvp"),
	};
}

/** The kit without anything the player no longer has (sold, never owned). Risk keys follow what stays. */
export function ownedPart(kit: Kit, owned: Owned): Kit {
	const result: Kit = {
		armor: kit.armor.filter((uid) => owned.armorUids.has(uid)),
		items: kit.items.filter((uid) => owned.itemUids.has(uid)),
		risk: [],
	};
	if (kit.weapon !== undefined && owned.weapons.has(kit.weapon)) {
		result.weapon = kit.weapon;
	}
	for (const slot of ["pickaxe", "bag", "shoes"] as const) {
		const id = kit[slot];
		if (id !== undefined && owned.gear.has(id)) {
			result[slot] = id;
		}
	}
	for (const key of kit.risk) {
		const parsed = parseRiskKey(key);
		if (parsed !== undefined && inKit(result, parsed.kind, parsed.id)) {
			result.risk.push(key);
		}
	}
	return result;
}

export type RiskResult = "ok" | "not-pvp" | "not-in-kit" | "too-many" | "bad-key";

/** Puts a thing at risk (or takes it off) in a kit. Only the PvP kit, only things in the kit, at most KIT_MAX_RISK. */
export function setRisk(kit: Kit, place: KitPlace, key: unknown, on: boolean): RiskResult {
	const parsed = parseRiskKey(key);
	if (parsed === undefined || !typeIs(key, "string")) {
		return "bad-key";
	}
	if (place !== "pvp") {
		return "not-pvp";
	}
	if (!on) {
		const at = kit.risk.indexOf(key);
		if (at >= 0) {
			kit.risk.remove(at);
		}
		return "ok";
	}
	if (!inKit(kit, parsed.kind, parsed.id)) {
		return "not-in-kit";
	}
	if (kit.risk.includes(key)) {
		return "ok";
	}
	if (kit.risk.size() >= KIT_MAX_RISK) {
		return "too-many";
	}
	kit.risk.push(key);
	return "ok";
}
