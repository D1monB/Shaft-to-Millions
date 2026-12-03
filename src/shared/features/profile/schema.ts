import { t } from "@rbxts/t";
import { OreId } from "shared/config/world/ores";
import type { OwnedItem } from "shared/features/chests";
import type { DrillState } from "shared/features/drill";
import type { Equipped } from "shared/features/equipment";
import { LineState, newLineState } from "shared/features/line";
import { QuestState, newQuestState } from "shared/features/quests";
import { BoostState, newBoostState } from "shared/features/boosters";
import { BaseState, newBaseState } from "shared/features/base";
import { AuraRollState, newAuraRollState } from "shared/features/aura-roll";
import { RaidState, newRaidState } from "shared/features/events";
import { CalendarState, newCalendarState } from "shared/features/progress";
import { GearState, createStarterGear } from "shared/features/upgrades";
import { CombatData, newCombatData } from "shared/features/combat";
import { GiftState, newGiftState } from "shared/features/gifts";
import { ArmorState, newArmorState } from "shared/features/armor";
import { RaidSave, newRaidSave } from "shared/features/raids";
import { RelicState, newRelicState } from "shared/features/relics";
import { KitState, newKitState } from "shared/features/kits";

/**
 * Bump this ONLY for changes that old saves cannot survive on their own
 * (renaming, removing, re-interpreting a field). Every bump needs a migration and a test.
 * Adding a new field with a default does NOT need a bump: loadProfileData fills it in.
 * Also bump (with an empty migration) when you RAISE a cap in sanitize.ts, otherwise an older server
 * still running during an update clamps the new value and saves it over the player's data.
 */
export const CURRENT_SCHEMA_VERSION = 11;

/** Lifetime counters. Used for the hint system and later for leaderboards. */
export interface ProfileStats {
	totalEarned: number;
	oresMined: number;
}

/**
 * What we save per player. Derived values (bag capacity, walk speed, sell multiplier) are NOT stored:
 * they are calculated from gear, levels and equipment, so changing a formula never breaks old saves.
 * Each feature adds its own fields here together with a default and a sanitize rule.
 */
export interface ProfileData {
	schemaVersion: number;
	money: number;
	/** Crystals, the second currency (decision 043): rare drop from ore, spent on chests and boosters. Also sold for Robux since decision 057 (not to restricted players). */
	crystals: number;
	stats: ProfileStats;
	/** Experience toward the player's level (decision 088). Only grows; a rebirth keeps it. */
	xp: number;
	/** Ore the player carries. Missing id = 0. */
	bag: Partial<Record<OreId, number>>;
	/** Shop gear: owned item ids and the equipped one per slot (see config/pickaxes.ts, bags.ts, shoes.ts). */
	gear: GearState;
	/** The tycoon production line on the player's plot (decisions 027): bought machines, levels and queues. */
	line: LineState;
	/** Unix time the profile was last active, for the offline run of the line. 0 = never. */
	lastSeen: number;
	/** Deepest layer whose camp the player reached. Drives drill unlocks and the depth leaderboard later. */
	deepestLayer: number;
	/** Deepest layer ever reached before a rebirth (0 = none); sizes money packs together with deepestLayer. */
	peakLayer: number;
	/** deepestLayer before an admin opened every layer (0 = not gifted); the depth board uses it instead. */
	giftedFromLayer: number;
	/** Deepest point the player stood on, in game meters below the surface. Breaks ties on the depth board. */
	deepestMeters: number;
	/** Owned auto drills by drillKey(layer). */
	drills: { [key: string]: DrillState | undefined };
	/** Items from chests (pets, auras). */
	inventory: OwnedItem[];
	/** Next item uid number. Only grows, so a uid is never reused. */
	nextUid: number;
	/** Granted Robux receipts (PurchaseId). Private: never sent to the client. */
	purchaseIds: string[];
	/** The language chosen in the game menu (decision 033), "" = automatic (Roblox language, then country). */
	language: string;
	/** False after the player switched the game's sounds off in the menu (decision 053). */
	soundOn: boolean;
	/** True after the player asked for fewer effects: a quieter picture for a weak phone. */
	lessEffects: boolean;
	/** Daily quests, the story chain and the login streak (decision 055). */
	quests: QuestState;
	/** The 30-day calendar, rebirths, the chosen title and the closed newcomer guide (decision 070). */
	calendar: CalendarState;
	rebirths: number;
	title: string;
	guideClosed: boolean;
	/** Developer role granted by the owner (decision 068). Only the server writes it. */
	devRole: boolean;
	/** Promo codes this player already used (decision 068). */
	redeemedCodes: string[];
	/** Timed raids: this week's best score and the cooldown (decision 065). */
	raid: RaidState;
	/** The aura roll machine: free spins and the pity counter (decision 064). */
	auraRoll: AuraRollState;
	/** Buildings on the plot and their timers (decision 063). */
	base: BaseState;
	/** Unix end time of each booster (decision 057); 0 = off. */
	boosts: BoostState;
	/** Weapons, mastery, monster essence and the arena record (decision 074). */
	combat: CombatData;
	/** Armor dropped by monsters, and what is worn (decision 093). A rebirth keeps it. */
	armor: ArmorState;
	/** Today's playtime and taken playtime gifts (decision 077). */
	gifts: GiftState;
	/** Raid tokens and which raid runs were already paid (docs/archive/briefs/raids-r1.md). */
	guardian: RaidSave;
	/** Bought raid relics and the one that works (decision 107). */
	relics: RelicState;
	/** What to carry to the mine, the PvE arena and the PvP arena: names of things the player owns (pvp-arena-plan). */
	kits: KitState;
	/** Equipped item uids (from `inventory`). */
	equipped: Equipped;
}

export function createDefaultProfileData(): ProfileData {
	return {
		schemaVersion: CURRENT_SCHEMA_VERSION,
		money: 0,
		crystals: 0,
		stats: { totalEarned: 0, oresMined: 0 },
		xp: 0,
		bag: {},
		gear: createStarterGear(),
		deepestLayer: 1,
		deepestMeters: 0,
		peakLayer: 0,
		giftedFromLayer: 0,
		drills: {},
		inventory: [],
		nextUid: 1,
		purchaseIds: [],
		equipped: { pets: [] },
		line: newLineState(),
		lastSeen: 0,
		language: "",
		soundOn: true,
		lessEffects: false,
		quests: newQuestState(),
		boosts: newBoostState(),
		base: newBaseState(),
		auraRoll: newAuraRollState(),
		raid: newRaidState(),
		devRole: false,
		calendar: newCalendarState(),
		rebirths: 0,
		title: "",
		guideClosed: false,
		redeemedCodes: [],
		combat: newCombatData(),
		gifts: newGiftState(),
		armor: newArmorState(),
		guardian: newRaidSave(),
		relics: newRelicState(),
		kits: newKitState(),
	};
}

// Structure check only. Value ranges are enforced by sanitize.ts before this runs.
// `interface` (not strictInterface) allows extra keys, so data from a newer feature is not rejected.
// Id-keyed maps (bag, drills) are only checked to be tables: sanitize.ts repairs every KNOWN
// key, and an unknown key from a newer server must never make the whole save unloadable.
const profileDataShape = t.interface({
	schemaVersion: t.integer,
	money: t.integer,
	crystals: t.integer,
	stats: t.interface({ totalEarned: t.integer, oresMined: t.integer }),
	xp: t.integer,
	bag: t.table,
	gear: t.interface({
		owned: t.array(t.string),
		equipped: t.interface({ pickaxe: t.string, bag: t.string, shoes: t.string }),
	}),
	deepestLayer: t.integer,
	deepestMeters: t.integer,
	peakLayer: t.integer,
	giftedFromLayer: t.integer,
	drills: t.table,
	line: t.interface({
		intake: t.array(t.string),
		beltProgress: t.number,
		beltLevel: t.integer,
		siloLevel: t.integer,
		polishLevel: t.integer,
		machines: t.array(
			t.interface({
				speed: t.integer,
				duplicate: t.integer,
				quality: t.integer,
				progress: t.number,
				queue: t.array(t.string),
			}),
		),
	}),
	lastSeen: t.number,
	language: t.string,
	soundOn: t.boolean,
	lessEffects: t.boolean,
	boosts: t.interface({ money: t.number, ore: t.number, line: t.number }),
	devRole: t.boolean,
	calendar: t.interface({ claimed: t.integer, lastDay: t.integer }),
	rebirths: t.integer,
	title: t.string,
	guideClosed: t.boolean,
	redeemedCodes: t.array(t.string),
	gifts: t.interface({ day: t.integer, seconds: t.integer, claimed: t.integer }),
	armor: t.interface({
		items: t.array(t.interface({ uid: t.string, id: t.string, rarity: t.string })),
		equipped: t.interface({
			helmet: t.optional(t.string),
			chest: t.optional(t.string),
			legs: t.optional(t.string),
		}),
		nextUid: t.integer,
		marketRotation: t.integer,
		marketBought: t.array(t.integer),
	}),
	guardian: t.interface({
		cleared: t.integer,
		best: t.interface({ normal: t.integer, hard: t.integer, heroic: t.integer }),
		tokens: t.integer,
		week: t.integer,
		weekWins: t.integer,
		paidRuns: t.array(t.string),
		bonusDay: t.integer,
	}),
	relics: t.interface({ levels: t.table, active: t.optional(t.string) }),
	kits: t.interface({ mine: t.table, arena: t.table, pvp: t.table }),
	combat: t.interface({
		weapons: t.array(t.string),
		equipped: t.string,
		temper: t.table,
		mastery: t.table,
		essence: t.integer,
		bestWave: t.integer,
	}),
	raid: t.interface({ week: t.integer, best: t.number, startedAt: t.number }),
	auraRoll: t.interface({ spins: t.integer, spinAt: t.number, pity: t.integer }),
	base: t.interface({
		levels: t.table,
		jobs: t.array(t.interface({ id: t.string, finishAt: t.number })),
		builders: t.integer,
	}),
	quests: t.interface({
		day: t.integer,
		daily: t.array(t.interface({ id: t.string, count: t.number, claimed: t.boolean })),
		allDoneClaimed: t.boolean,
		chain: t.integer,
		chainCount: t.number,
		streak: t.integer,
		loginDay: t.integer,
		streakClaimedDay: t.integer,
	}),
	inventory: t.array(t.interface({ uid: t.string, item: t.string })),
	nextUid: t.integer,
	purchaseIds: t.array(t.string),
	equipped: t.interface({
		speedAura: t.optional(t.string),
		pickaxeAura: t.optional(t.string),
		pets: t.array(t.string),
	}),
});

export function isProfileData(value: unknown): value is ProfileData {
	return profileDataShape(value);
}
