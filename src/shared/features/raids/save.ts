// What a player keeps from guardian raids. The server alone writes it.
import { RAID_RULES } from "shared/config/raids";
import { MAX_COUNTER, repairInteger, repairTable } from "shared/lib/repair";
import { PlainTable } from "shared/lib/tables";
import { REMEMBERED_RUNS, RaidPlayerRecord } from "./raids";

export interface RaidSave extends RaidPlayerRecord {
	/** Spent on relics only. */
	tokens: number;
	/** The week the win counter belongs to, and the paid wins in it. */
	week: number;
	weekWins: number;
}

export function newRaidSave(): RaidSave {
	return { tokens: 0, week: 0, weekWins: 0, paidRuns: [], bonusDay: 0 };
}

const MAX_DAY = 1_000_000;
const MAX_RUN_ID = 64;

export function repairRaidSave(data: PlainTable, key: string, repairs: string[]): void {
	const save = repairTable(data, key, key, repairs);
	repairInteger(save, "tokens", 0, MAX_COUNTER, 0, `${key}.tokens`, repairs);
	repairInteger(save, "bonusDay", 0, MAX_DAY, 0, `${key}.bonusDay`, repairs);
	repairInteger(save, "week", 0, MAX_DAY, 0, `${key}.week`, repairs);
	repairInteger(save, "weekWins", 0, RAID_RULES.weeklyWins, 0, `${key}.weekWins`, repairs);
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
