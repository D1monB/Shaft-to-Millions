// Developer shortcuts for play-testing: money, max gear, a bag of every ore, all layers open.
// Pure rules only. The server service registers the remote ONLY in Roblox Studio (RunService.IsStudio()),
// so on live servers this code is never reachable. Amounts are fixed presets, never a number sent by a client.
import { LAYER_COUNT } from "shared/config/world/layers";
import { ORE_IDS } from "shared/config/world/ores";
import { GEAR_BY_SLOT, GEAR_SLOTS } from "shared/features/upgrades";
import { ProfileData, createDefaultProfileData } from "shared/features/profile";
import { PlainTable } from "shared/lib/tables";
import { MAX_COUNTER } from "shared/lib/repair";

export const DEV_MONEY_AMOUNTS: ReadonlyArray<number> = [1_000, 100_000, 10_000_000];

/** Arena records to jump to: the next run then starts just before the boss of wave 10, 15 or 20. */
export const DEV_ARENA_RECORDS: ReadonlyArray<number> = [9, 14, 19];

/** Raid tokens given by one "raidTokens" command, to try the relic shop. */
export const DEV_RAID_TOKENS = 200;

/** Pieces of every ore put into the bag by one "ores" command (over the bag limit: it is a test shortcut). */
export const DEV_ORE_AMOUNT = 30;

/** Crystals given by one "crystals" command (decision 043): enough to open a few chests. */
export const DEV_CRYSTAL_AMOUNT = 100;

export type DevCommand =
	| { readonly kind: "money"; readonly amount: number }
	| { readonly kind: "maxGear" }
	| { readonly kind: "ores" }
	| { readonly kind: "raidTokens" }
	| { readonly kind: "arenaRecord"; readonly wave: number }
	| { readonly kind: "crystals" }
	| { readonly kind: "openLayers" }
	| { readonly kind: "resetProfile" };

/** Turns raw remote arguments into a command, or undefined when anything is off (count, type, unknown preset). */
export function parseDevCommand(args: ReadonlyArray<unknown>): DevCommand | undefined {
	const kind = args[0];
	if (kind === "money") {
		const amount = args[1];
		if (args.size() !== 2 || !typeIs(amount, "number") || !DEV_MONEY_AMOUNTS.includes(amount)) {
			return undefined;
		}
		return { kind: "money", amount };
	}
	if (kind === "arenaRecord") {
		const wave = args[1];
		if (args.size() !== 2 || !typeIs(wave, "number") || !DEV_ARENA_RECORDS.includes(wave)) {
			return undefined;
		}
		return { kind: "arenaRecord", wave };
	}
	if (
		(kind === "raidTokens" ||
			kind === "maxGear" ||
			kind === "ores" ||
			kind === "crystals" ||
			kind === "openLayers" ||
			kind === "resetProfile") &&
		args.size() === 1
	) {
		return { kind };
	}
	return undefined;
}

/**
 * Applies the command to the live profile. Dev money does not count as "earned" (lifetime stats stay honest)
 * and never exceeds the global counter cap.
 */
export function applyDevCommand(data: ProfileData, command: DevCommand): void {
	if (command.kind === "raidTokens") {
		data.guardian.tokens = math.min(data.guardian.tokens + DEV_RAID_TOKENS, MAX_COUNTER);
	} else if (command.kind === "arenaRecord") {
		// Never lowered: a record already higher stays.
		data.combat.bestWave = math.max(data.combat.bestWave, command.wave);
	} else if (command.kind === "money") {
		data.money = math.min(data.money + command.amount, MAX_COUNTER);
	} else if (command.kind === "maxGear") {
		// Own every item and wear the last (strongest) one of each slot.
		for (const slot of GEAR_SLOTS) {
			const items = GEAR_BY_SLOT[slot];
			for (const def of items) {
				if (!data.gear.owned.includes(def.id)) {
					data.gear.owned.push(def.id);
				}
			}
			data.gear.equipped[slot] = items[items.size() - 1].id;
		}
	} else if (command.kind === "ores") {
		// Every ore: enough to fill the line hopper and try selling at once.
		for (const id of ORE_IDS) {
			data.bag[id] = math.min((data.bag[id] ?? 0) + DEV_ORE_AMOUNT, MAX_COUNTER);
		}
	} else if (command.kind === "crystals") {
		data.crystals = math.min(data.crystals + DEV_CRYSTAL_AMOUNT, MAX_COUNTER);
	} else if (command.kind === "resetProfile") {
		resetProfile(data);
	} else {
		data.deepestLayer = LAYER_COUNT;
	}
}

/**
 * Fields a reset keeps: the version, Robux receipts (already granted, see below), used promo codes (or they would pay
 * again), the developer role and the player's settings.
 */
const KEPT_ON_RESET: ReadonlyArray<string> = [
	"schemaVersion",
	"purchaseIds",
	"redeemedCodes",
	"devRole",
	"calendar",
	"language",
	"soundOn",
	"lessEffects",
];

/**
 * Puts the profile back to a brand-new player, in place (the live table must stay the same object, the session
 * saves it). Granted Robux receipt ids are KEPT: a purchase that was paid and granted must never be granted twice,
 * and a reset is no reason to forget it. Used by the Studio dev command and the owner's panel.
 */
export function resetProfile(data: ProfileData): void {
	const fresh = createDefaultProfileData() as unknown as PlainTable;
	const target = data as unknown as PlainTable;
	for (const [key, value] of pairs(fresh)) {
		if (!KEPT_ON_RESET.includes(key as string)) {
			target[key as string] = value;
		}
	}
}
