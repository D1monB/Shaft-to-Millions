// The Endless Arena (decision 074): waves, a boss every few waves, a blessing to choose between them. The roguelite
// choices last one run only. All numbers of the mode are here.

export const ARENA = {
	/** Players in one server's arena. */
	maxPlayers: 6,
	/** Seconds before the first wave and between waves. Short on purpose: testers said "slow". */
	breakSeconds: 3,
	/** A longer break after a wave that offers blessings: three cards have to be read. */
	blessingBreakSeconds: 20,
	/** Once everyone who was offered a blessing has chosen, the wave starts after this short beat. */
	afterPickSeconds: 1,
	/** A blessing is offered after wave 1 and then every this many waves (1, 3, 5...). */
	blessingEveryWaves: 2,
	blessingChoices: 3,
	bossEveryWaves: 5,
	/** Enemies alive at once never exceed this (phones). */
	maxEnemies: 12,
	/** Waves stop growing after this one. */
	maxWave: 100,
	/** Chance that a normal enemy is mutated, from this wave on. */
	mutationChance: 0.1,
	mutationFromWave: 3,
	healthPerWave: 0.15,
	damagePerWave: 0.05,
	/** Extra enemy health for each player after the first. */
	healthPerPlayer: 0.6,
	/** Share of full health given back after a cleared wave. */
	healBetweenWaves: 0.35,
	/** Money for a cleared wave: perWave * wave + perWaveSquared * wave^2, no more growth after rewardCapWave. */
	rewardPerWave: 15,
	rewardPerWaveSquared: 3,
	rewardCapWave: 30,
	/** No hit for this long ends the style combo. */
	comboResetSeconds: 4,
} as const;

export type BlessingId = "power" | "haste" | "reach" | "precision" | "leech" | "guard" | "focus" | "greed";

export interface BlessingDef {
	/** Added per stack; what it is added to is decided by combat/blessings.ts. */
	readonly amount: number;
	readonly maxStacks: number;
	readonly icon: string;
}

export const BLESSINGS: { readonly [K in BlessingId]: BlessingDef } = {
	power: { amount: 0.2, maxStacks: 5, icon: "💪" },
	haste: { amount: 0.1, maxStacks: 4, icon: "⚡" },
	reach: { amount: 0.15, maxStacks: 3, icon: "📏" },
	precision: { amount: 0.1, maxStacks: 4, icon: "🎯" },
	leech: { amount: 4, maxStacks: 4, icon: "❤️" },
	guard: { amount: 0.12, maxStacks: 4, icon: "🛡️" },
	focus: { amount: 0.15, maxStacks: 3, icon: "🔁" },
	greed: { amount: 0.2, maxStacks: 3, icon: "💰" },
};

export const BLESSING_IDS: ReadonlyArray<BlessingId> = [
	"power",
	"haste",
	"reach",
	"precision",
	"leech",
	"guard",
	"focus",
	"greed",
];

export type StyleRank = "D" | "C" | "B" | "A" | "S";

/** Hits in a row without being hurt raise the rank; the best rank of a wave multiplies its money. */
export const STYLE_RANKS: ReadonlyArray<{ readonly rank: StyleRank; readonly hits: number; readonly money: number }> = [
	{ rank: "D", hits: 0, money: 1 },
	{ rank: "C", hits: 6, money: 1.1 },
	{ rank: "B", hits: 14, money: 1.2 },
	{ rank: "A", hits: 26, money: 1.35 },
	{ rank: "S", hits: 42, money: 1.5 },
];

export type ArenaModifierId = "calm" | "gold_rush" | "essence_storm" | "frenzy";

export interface ArenaModifier {
	readonly id: ArenaModifierId;
	/** Multipliers of the usual chance, essence, wave money and enemy speed. */
	readonly mutations: number;
	readonly essence: number;
	readonly money: number;
	readonly speed: number;
	readonly icon: string;
}

/** The "arena of the day": one rule changes every day, for everyone the same. A reason to come back tomorrow. */
export const ARENA_MODIFIERS: ReadonlyArray<ArenaModifier> = [
	{ id: "calm", mutations: 1, essence: 1, money: 1, speed: 1, icon: "🏟️" },
	{ id: "gold_rush", mutations: 3, essence: 1, money: 1, speed: 1, icon: "💰" },
	{ id: "essence_storm", mutations: 1, essence: 1.5, money: 1, speed: 1, icon: "🔷" },
	{ id: "frenzy", mutations: 1, essence: 1, money: 1.3, speed: 1.2, icon: "🔥" },
];
