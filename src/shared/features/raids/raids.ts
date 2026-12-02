// One raid run: its phases, rooms, boss health and rewards. Pure: the raid server will drive it with its own clock.
import { RAIDS, RAID_ROOMS, RAID_RULES, RaidDef, RaidRoom } from "shared/config/goals/raids";

export type RaidPhase = "lobby" | "room" | "boss" | "won" | "lost";

export interface RaidRun {
	readonly id: string;
	phase: RaidPhase;
	/** 0-based room while in "room". */
	room: number;
	/** Set when the boss phase starts: only such a run pays anything after a loss. */
	reachedBoss: boolean;
	readonly rooms: ReadonlyArray<RaidRoom>;
	phaseEndsAt: number;
}

export function findRaid(id: unknown): RaidDef | undefined {
	return RAIDS.find((raid) => raid.id === id);
}

function playerCount(players: number): number {
	return players === players ? math.clamp(math.floor(players), 1, RAID_RULES.maxPlayers) : 1;
}

export function raidBossHealth(def: RaidDef, players: number): number {
	return math.floor(def.bossHealth * (1 + RAID_RULES.bossHealthPerPlayer * (playerCount(players) - 1)));
}

/** Different rooms each run. `roll` gives 0..1 from the server. */
export function pickRaidRooms(roll: () => number): RaidRoom[] {
	const pool = [...RAID_ROOMS];
	const picked: RaidRoom[] = [];
	while (picked.size() < RAID_RULES.rooms && pool.size() > 0) {
		const value = roll();
		const unit = value === value ? math.clamp(value, 0, 0.999999) : 0;
		const index = math.floor(unit * pool.size());
		picked.push(pool[index]);
		pool.remove(index);
	}
	return picked;
}

export function newRaidRun(id: string, now: number, roll: () => number): RaidRun {
	return {
		id,
		phase: "lobby",
		room: 0,
		reachedBoss: false,
		rooms: pickRaidRooms(roll),
		phaseEndsAt: now + RAID_RULES.lobbySeconds,
	};
}

export interface RaidSignals {
	/** The room's task is complete before its time. */
	readonly roomCleared?: boolean;
	/** The thing to defend was destroyed, or everyone is down. */
	readonly failed?: boolean;
	readonly bossDefeated?: boolean;
}

/** Moves the run on. A finished run ("won" or "lost") never changes again. */
export function stepRaid(run: RaidRun, now: number, signals: RaidSignals): RaidPhase {
	if (run.phase === "won" || run.phase === "lost") {
		return run.phase;
	}
	if (signals.failed === true && run.phase !== "lobby") {
		run.phase = "lost";
		return run.phase;
	}
	const timeUp = now >= run.phaseEndsAt;
	if (run.phase === "lobby" && timeUp) {
		run.phase = "room";
		run.room = 0;
		run.phaseEndsAt = now + run.rooms[0].seconds;
	} else if (run.phase === "room" && (timeUp || signals.roomCleared === true)) {
		// A room that runs out of time still lets the group on: only "failed" ends the raid early.
		if (run.room + 1 < run.rooms.size()) {
			run.room += 1;
			run.phaseEndsAt = now + run.rooms[run.room].seconds;
		} else {
			run.phase = "boss";
			run.reachedBoss = true;
			run.phaseEndsAt = now + RAID_RULES.bossSeconds;
		}
	} else if (run.phase === "boss") {
		if (signals.bossDefeated === true) {
			run.phase = "won";
		} else if (timeUp) {
			run.phase = "lost";
		}
	}
	return run.phase;
}

/** Whether this much damage to the guardian counts as having fought it. */
export function foughtGuardian(damage: number, bossHealth: number): boolean {
	// Written so that NaN never counts.
	return bossHealth > 0 && damage >= bossHealth * RAID_RULES.paidDamageShare && damage < math.huge;
}

/** Seconds a player still has to wait, 0 when free to start. `restUntil` is on the same clock as `now`. */
export function restLeft(restUntil: number | undefined, now: number): number {
	return restUntil === undefined ? 0 : math.max(0, math.ceil(restUntil - now));
}

export interface RaidPlayerRecord {
	/** Ids of runs already paid, newest last. */
	paidRuns: string[];
	/** UTC day of the last first-win bonus. */
	bonusDay: number;
}

/** Remembered run ids: enough to stop any realistic retry, small enough for the save. */
export const REMEMBERED_RUNS = 30;

/**
 * Pays a finished run once. Returns the tokens, or undefined if the run is not over or was already paid. The id of
 * the run comes from the server that ran it, never from the player.
 */
export function payRaid(def: RaidDef, run: RaidRun, record: RaidPlayerRecord, unixSeconds: number): number | undefined {
	if ((run.phase !== "won" && run.phase !== "lost") || record.paidRuns.includes(run.id)) {
		return undefined;
	}
	record.paidRuns.push(run.id);
	while (record.paidRuns.size() > REMEMBERED_RUNS) {
		record.paidRuns.remove(0);
	}
	if (run.phase === "lost") {
		// Otherwise losing in the first room, again and again, would beat winning.
		return run.reachedBoss ? math.floor(def.tokens * RAID_RULES.lossShare) : 0;
	}
	const day = unixSeconds === unixSeconds && unixSeconds > 0 ? math.floor(unixSeconds / 86_400) : 0;
	const first = day > record.bonusDay;
	if (first) {
		record.bonusDay = day;
	}
	return math.floor(def.tokens * (1 + (first ? RAID_RULES.firstWinBonus : 0)));
}
