// What a player keeps from guardian raids. The server alone writes it.
import { RAID_RULES, RAID_TIERS } from "shared/config/goals/raids";
import { MAX_COUNTER, repairInteger, repairTable } from "shared/lib/repair";
import { PlainTable } from "shared/lib/tables";
import { REMEMBERED_RUNS, RaidPlayerRecord } from "./raids";

export interface RaidSave extends RaidPlayerRecord {
	/** Spent on relics only. */
	tokens: number;
	/** The week the win counter belongs to, and the paid wins in it. */
	week: number;
	weekWins: number;
	/** How many tiers have been won, in order: 0..3. */
	cleared: number;
	/** Fastest win per tier in seconds, 0 = none yet. */
	best: { normal: number; hard: number; heroic: number };
}

export function newRaidSave(): RaidSave {
	return {
		tokens: 0,
		week: 0,
		weekWins: 0,
		cleared: 0,
		best: { normal: 0, hard: 0, heroic: 0 },
		paidRuns: [],
		bonusDay: 0,
	};
}

const MAX_DAY = 1_000_000;
const MAX_RUN_ID = 64;
const MAX_SECONDS = 3_600;

export function repairRaidSave(data: PlainTable, key: string, repairs: string[]): void {
	const save = repairTable(data, key, key, repairs);
	repairInteger(save, "tokens", 0, MAX_COUNTER, 0, `${key}.tokens`, repairs);
	repairInteger(save, "bonusDay", 0, MAX_DAY, 0, `${key}.bonusDay`, repairs);
	repairInteger(save, "week", 0, MAX_DAY, 0, `${key}.week`, repairs);
	repairInteger(save, "weekWins", 0, RAID_RULES.weeklyWins, 0, `${key}.weekWins`, repairs);
	repairInteger(save, "cleared", 0, RAID_TIERS.size(), 0, `${key}.cleared`, repairs);
	const best = repairTable(save, "best", `${key}.best`, repairs);
	for (const tier of RAID_TIERS) {
		repairInteger(best, tier.id, 0, MAX_SECONDS, 0, `${key}.best.${tier.id}`, repairs);
	}
	const runs = repairTable(save, "paidRuns", `${key}.paidRuns`, repairs);
	const kept: string[] = [];
	let total = 0;
	for (const [, id] of pairs(runs as unknown as { [index: string]: unknown })) {
		total += 1;
		if (typeIs(id, "string") && id.size() <= MAX_RUN_ID && !kept.includes(id)) {
			kept.push(id);
		}
	}
	while (kept.size() > REMEMBERED_RUNS) {
		kept.remove(0);
	}
	if (kept.size() !== total) {
		save.paidRuns = kept as unknown as PlainTable;
		repairs.push(`${key}.paidRuns`);
	}
}
