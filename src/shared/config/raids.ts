// CONTENT PACK, not wired yet (decision 078). One co-op raid per world: two rooms picked from a pool, then the boss.
// Rewards are FIXED (tokens and materials spent in a token shop with set prices), so nothing is a paid random item.
import { WORLDS, WorldId } from "./worlds";

export type RaidRoomKind = "golden_vein" | "defend_drill" | "carry_cart" | "light_beacons";

export interface RaidRoom {
	readonly kind: RaidRoomKind;
	readonly seconds: number;
}

export const RAID_ROOMS: ReadonlyArray<RaidRoom> = [
	{ kind: "golden_vein", seconds: 60 },
	{ kind: "defend_drill", seconds: 90 },
	{ kind: "carry_cart", seconds: 90 },
	{ kind: "light_beacons", seconds: 75 },
];

export const RAID_RULES = {
	maxPlayers: 4,
	rooms: 2,
	lobbySeconds: 20,
	bossSeconds: 180,
	/** Extra boss health for each player after the first. */
	bossHealthPerPlayer: 0.7,
	/** Share of the tokens kept after a loss. */
	lossShare: 0.35,
	/** Extra share for the first win of a UTC day. */
	firstWinBonus: 1,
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
