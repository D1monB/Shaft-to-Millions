// Playtime gifts (decision 077): free rewards for time played today, claimed in order. Never random, never sold.
// The day is counted in UTC and the minutes are saved, so rejoining gives nothing extra.

export interface PlaytimeGift {
	/** Minutes played today. */
	readonly minutes: number;
	/** Money for a player on layer 1; deeper players get more (like daily quests). */
	readonly money?: number;
	readonly crystals?: number;
	/** Monster essence. */
	readonly essence?: number;
}

export const PLAYTIME_GIFTS: ReadonlyArray<PlaytimeGift> = [
	{ minutes: 3, money: 200 },
	{ minutes: 7, essence: 10 },
	{ minutes: 12, crystals: 3 },
	{ minutes: 20, money: 800, essence: 15 },
	{ minutes: 30, crystals: 5 },
	{ minutes: 45, money: 2_000, essence: 30, crystals: 6 },
];

export const GIFT_MONEY_GROWTH = 4;
