// What a wave contains, what it pays, and where a new run starts.
import { ARENA, ARENA_MODIFIERS, ArenaModifier } from "shared/config/combat/arena";
import {
	ARENA_BOSSES,
	ARENA_MOB_POOLS,
	ENEMIES,
	EnemyId,
	MUTATIONS,
	MUTATION_IDS,
	MutationId,
} from "shared/config/combat/enemies";
import { MIN_DAMAGE_SHARE, MIN_HITS_FOR_REWARD } from "../tuning";

export interface EnemySpawn {
	readonly enemy: EnemyId;
	readonly mutation?: MutationId;
	readonly health: number;
	readonly damage: number;
}

function clampWave(wave: number): number {
	return wave === wave ? math.clamp(math.floor(wave), 1, ARENA.maxWave) : 1;
}

export function isBossWave(wave: number): boolean {
	return wave % ARENA.bossEveryWaves === 0;
}

/** The boss of a boss wave: the arena's bosses come in turn. */
function bossOfWave(wave: number): EnemyId {
	return ARENA_BOSSES[(wave / ARENA.bossEveryWaves - 1) % ARENA_BOSSES.size()];
}

/** The first boss wave above this record, and who waits there; at the top it stays the last boss. */
export function nextBossAfter(bestWave: number): { readonly wave: number; readonly boss: EnemyId } {
	const best = bestWave === bestWave && bestWave !== math.huge && bestWave > 0 ? bestWave : 0;
	const last = ARENA.maxWave - (ARENA.maxWave % ARENA.bossEveryWaves);
	const wave = math.min((math.floor(best / ARENA.bossEveryWaves) + 1) * ARENA.bossEveryWaves, last);
	return { wave, boss: bossOfWave(wave) };
}

export function spawnOf(enemy: EnemyId, wave: number, players: number, mutation?: MutationId): EnemySpawn {
	const def = ENEMIES[enemy];
	const tough = mutation === undefined ? 1 : MUTATIONS[mutation].health;
	const health =
		def.health *
		(1 + ARENA.healthPerWave * (wave - 1)) ** (wave > 10 ? 1.25 : 1) *
		(1 + ARENA.healthPerPlayer * (players - 1)) *
		tough;
	return {
		enemy,
		mutation,
		health: math.floor(health),
		damage: math.floor(def.damage * (1 + ARENA.damagePerWave * (wave - 1))),
	};
}

/** The mob of a given slot: the pool turns with the wave, so waves differ and the same input gives the same wave. */
function fromPool(pool: ReadonlyArray<EnemyId>, slot: number, wave: number): EnemyId {
	return pool[(slot + wave) % pool.size()];
}

/**
 * The enemies of a wave. The first waves are small and weak so a new player wins in seconds; heavy and ranged mobs join
 * later, one at a time. Boss waves take the arena's bosses in turn.
 */
export function buildWave(rawWave: number, rawPlayers: number, roll: () => number, mutations = 1): EnemySpawn[] {
	const wave = clampWave(rawWave);
	const players = math.clamp(math.floor(rawPlayers), 1, ARENA.maxPlayers);
	const spawns: EnemySpawn[] = [];
	if (isBossWave(wave)) {
		const boss = bossOfWave(wave);
		spawns.push(spawnOf(boss, wave, players));
		for (let i = 0; i < math.min(1 + players, 5); i++) {
			spawns.push(spawnOf(fromPool(ARENA_MOB_POOLS.light, i, wave), wave, players));
		}
		return spawns;
	}
	const count = math.min(ARENA.maxEnemies, 3 + math.floor(wave / 2) + (players - 1) * 2);
	const brutes = wave >= 4 ? math.min(1 + math.floor((wave - 4) / 4), 3) : 0;
	const spitters = wave >= 3 ? math.min(1 + math.floor((wave - 3) / 4), 3) : 0;
	for (let i = 0; i < count; i++) {
		const enemy: EnemyId =
			i < brutes
				? fromPool(ARENA_MOB_POOLS.heavy, i, wave)
				: i < brutes + spitters
					? fromPool(ARENA_MOB_POOLS.ranged, i, wave)
					: fromPool(ARENA_MOB_POOLS.light, i, wave);
		let mutation: MutationId | undefined;
		if (wave >= ARENA.mutationFromWave && roll() < ARENA.mutationChance * mutations) {
			mutation = MUTATION_IDS[math.clamp(math.floor(roll() * MUTATION_IDS.size()), 0, MUTATION_IDS.size() - 1)];
		}
		spawns.push(spawnOf(enemy, wave, players, mutation));
	}
	return spawns;
}

/** Money for one player for one cleared wave. `styleMoney` is the rank multiplier of that player. */
export function waveReward(rawWave: number, styleMoney: number, greed: number, mutationBonus: number): number {
	const wave = math.min(clampWave(rawWave), ARENA.rewardCapWave);
	const base = ARENA.rewardPerWave * wave + ARENA.rewardPerWaveSquared * wave * wave;
	return math.floor(base * styleMoney * (1 + greed + math.min(mutationBonus, 2)));
}

const SECONDS_PER_DAY = 86_400;

/** Today's arena rule from the server's unix time (a UTC day). */
export function modifierAt(unixSeconds: number): ArenaModifier {
	const day = unixSeconds === unixSeconds && unixSeconds > 0 ? math.floor(unixSeconds / SECONDS_PER_DAY) : 0;
	return ARENA_MODIFIERS[day % ARENA_MODIFIERS.size()];
}

/**
 * A wave pays (money, essence, record) only near the player's own record: at most one boss ahead of it. A strong
 * friend cannot carry a new account to wave 30 and unlock every weapon at once.
 */
export function canProgress(wave: number, bestWave: number): boolean {
	return wave <= bestWave + ARENA.bossEveryWaves;
}

/**
 * The record after being paid for `wave`. It only grows one wave at a time, so every boss on the way has to be fought:
 * the record unlocks recipes, the armor market and the boss cores for good, and joining a strong friend only for the
 * boss waves must not hand them out (decision 103). Money and essence still follow `canProgress`.
 */
export function recordAfter(wave: number, bestWave: number): number {
	return wave === wave && wave <= bestWave + 1 ? math.max(bestWave, wave) : bestWave;
}

/** Took part in a wave: enough hits, or a real share of its health (a strong player may need only one swing). */
export function tookPart(hits: number, damage: number, waveHealth: number): boolean {
	return hits >= MIN_HITS_FOR_REWARD || (waveHealth > 0 && damage >= waveHealth * MIN_DAMAGE_SHARE);
}

export function offersBlessing(wave: number): boolean {
	return (wave - 1) % ARENA.blessingEveryWaves === 0;
}

/**
 * The wave a new run starts at: right after the last boss the player has beaten, so a death never sends a strong
 * player back through the easy waves.
 */
export function checkpointWave(bestWave: number): number {
	const best = bestWave === bestWave ? math.clamp(math.floor(bestWave), 0, ARENA.maxWave) : 0;
	const bosses = math.floor(best / ARENA.bossEveryWaves);
	// Never on a boss wave: a run that started there could be left and re-entered for the boss's reward again and
	// again. With the last wave beaten, the run starts after the boss before it.
	const lastStart = ARENA.maxWave - ARENA.bossEveryWaves + 1;
	return math.min(bosses * ARENA.bossEveryWaves + 1, lastStart);
}
