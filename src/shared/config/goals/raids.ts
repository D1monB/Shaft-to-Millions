// Guardian raids (decision 078, wired as stage R1: docs/archive/briefs/raids-r1.md). R1 uses the first raid only. Rewards are
// FIXED tokens spent at set prices, so nothing is a paid random item.
import type { BossPattern } from "../combat/enemies";
import { WORLDS, WorldId } from "../world/worlds";

// Rooms are fights (docs/archive/briefs/raids-r1.md): the old mining rooms depended on the map that will be rebuilt.
export type RaidRoomKind = "front_gate" | "crystal_den" | "ember_hall";

export interface RaidRoom {
	readonly kind: RaidRoomKind;
	/** The arena wave whose enemies and strength fill this room. Never a boss wave. */
	readonly wave: number;
	/** When this runs out the group moves on and the enemies left behind are gone. */
	readonly seconds: number;
}

export const RAID_ROOMS: ReadonlyArray<RaidRoom> = [
	{ kind: "front_gate", wave: 6, seconds: 75 },
	{ kind: "crystal_den", wave: 8, seconds: 90 },
	{ kind: "ember_hall", wave: 9, seconds: 90 },
];

export type RaidTierId = "normal" | "hard" | "heroic";

export interface RaidTier {
	readonly id: RaidTierId;
	/** Added to the arena wave of every room and of the guardian: stronger and harder-hitting enemies. */
	readonly waveOffset: number;
	/** Multiplies the guardian's health. */
	readonly healthFactor: number;
	/** Multiplies the tokens. */
	readonly tokenFactor: number;
	/** The guardian takes these in turn, three attacks each. */
	readonly patterns: ReadonlyArray<BossPattern>;
}

/** In order: a tier opens once the one before it has been won. */
export const RAID_TIERS: ReadonlyArray<RaidTier> = [
	{ id: "normal", waveOffset: 0, healthFactor: 1, tokenFactor: 1, patterns: ["slam", "safeField"] },
	{ id: "hard", waveOffset: 5, healthFactor: 2, tokenFactor: 1.75, patterns: ["slam", "ring", "safeField"] },
	{ id: "heroic", waveOffset: 10, healthFactor: 3.5, tokenFactor: 2.5, patterns: ["ring", "safeField", "slam"] },
];

export const RAID_RULES = {
	maxPlayers: 4,
	/** An unanswered party invite disappears after this long. */
	inviteSeconds: 30,
	/** Pause before the same players may start again, so one party cannot hold the only raid floor. */
	restSeconds: 120,
	/** A party that found the floor busy has it to itself for this long once it is free. */
	claimSeconds: 30,
	/** The share of the guardian's health a player must deal to be paid: a few token hits are not a fight. */
	paidDamageShare: 0.08,
	rooms: 2,
	lobbySeconds: 20,
	bossSeconds: 180,
	/** Extra boss health for each player after the first. */
	bossHealthPerPlayer: 0.7,
	/** Share of the tokens kept after a loss to the boss; a run lost before the boss pays nothing. */
	lossShare: 0.35,
	/** Extra share for the first win of a UTC day. */
	firstWinBonus: 1,
	/** The weekly goal: this many paid wins in one week (it starts on Monday, UTC) ... */
	weeklyWins: 3,
	/** ... bring this many extra tokens, once. */
	weeklyBonus: 40,
} as const;

export interface RaidDef {
	readonly id: string;
	readonly world: WorldId;
	readonly boss: string;
	readonly bossHealth: number;
	readonly tokens: number;
}

const BOSS_HEALTH = [4_000, 12_000, 36_000, 100_000, 280_000, 800_000, 2_200_000];

export const RAIDS: ReadonlyArray<RaidDef> = WORLDS.map((world, index) => ({
	id: `${world.id}_guardian`,
	world: world.id,
	boss: world.boss.id,
	bossHealth: BOSS_HEALTH[index],
	tokens: 20 + index * 10,
}));
