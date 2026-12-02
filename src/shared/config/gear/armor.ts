// Armor (decisions 093, 132): ten sets of three pieces, each piece in one of five rarities. A set is the piece's level.
// Stats come only from the piece and its rarity: nothing is rolled onto an item, so a save stays small.
// A NEW armor id needs a schema bump (an older server drops ids it does not know), see features/profile/schema.ts.
import type { Rarity } from "./items";

export type ArmorSlot = "helmet" | "chest" | "legs";
export const ARMOR_SLOTS: ReadonlyArray<ArmorSlot> = ["helmet", "chest", "legs"];

export type ArmorSetId =
	"miner" | "iron" | "crystal" | "echo" | "rootbark" | "sentinel" | "magma" | "aurora" | "starforged" | "riftborn";
export type ArmorId = `${ArmorSetId}_${ArmorSlot}`;

export interface ArmorSetDef {
	readonly id: ArmorSetId;
	/** Extra health of each piece at common rarity. */
	readonly health: { readonly [K in ArmorSlot]: number };
	/** Percent of monster damage each piece blocks at common rarity. */
	readonly defense: { readonly [K in ArmorSlot]: number };
	/** Dollars for selling a common piece. */
	readonly sellValue: number;
}

/** In level order: the first set is level 1. Tier curve and design: docs/briefs/armor-catalog.md. */
export const ARMOR_SETS: ReadonlyArray<ArmorSetDef> = [
	{
		id: "miner",
		health: { helmet: 3, chest: 7, legs: 5 },
		defense: { helmet: 1, chest: 2, legs: 1 },
		sellValue: 40,
	},
	{
		id: "iron",
		health: { helmet: 6, chest: 15, legs: 9 },
		defense: { helmet: 2, chest: 4, legs: 2 },
		sellValue: 150,
	},
	{
		id: "crystal",
		health: { helmet: 10, chest: 25, legs: 15 },
		defense: { helmet: 3, chest: 6, legs: 3 },
		sellValue: 500,
	},
	{
		id: "echo",
		health: { helmet: 16, chest: 40, legs: 24 },
		defense: { helmet: 3, chest: 7, legs: 3 },
		sellValue: 1_500,
	},
	{
		id: "rootbark",
		health: { helmet: 24, chest: 60, legs: 36 },
		defense: { helmet: 3, chest: 7, legs: 4 },
		sellValue: 4_000,
	},
	{
		id: "sentinel",
		health: { helmet: 34, chest: 85, legs: 51 },
		defense: { helmet: 4, chest: 7, legs: 4 },
		sellValue: 10_000,
	},
	{
		id: "magma",
		health: { helmet: 47, chest: 118, legs: 70 },
		defense: { helmet: 4, chest: 8, legs: 4 },
		sellValue: 25_000,
	},
	{
		id: "aurora",
		health: { helmet: 64, chest: 160, legs: 96 },
		defense: { helmet: 4, chest: 9, legs: 4 },
		sellValue: 60_000,
	},
	{
		id: "starforged",
		health: { helmet: 86, chest: 215, legs: 129 },
		defense: { helmet: 4, chest: 9, legs: 5 },
		sellValue: 150_000,
	},
	{
		id: "riftborn",
		health: { helmet: 114, chest: 285, legs: 171 },
		defense: { helmet: 5, chest: 10, legs: 5 },
		sellValue: 400_000,
	},
];

export const ARMOR_RARITIES: ReadonlyArray<Rarity> = ["common", "uncommon", "rare", "epic", "legendary"];

/** What a rarity multiplies health and defense by. */
export const ARMOR_RARITY_POWER: { readonly [K in Rarity]: number } = {
	common: 1,
	uncommon: 1.15,
	rare: 1.3,
	epic: 1.5,
	legendary: 1.75,
};

/** What a rarity multiplies the resale price by. */
export const ARMOR_RARITY_VALUE: { readonly [K in Rarity]: number } = {
	common: 1,
	uncommon: 1.5,
	rare: 2.5,
	epic: 4,
	legendary: 7,
};
