// What the UI shows about a bought machine: its upgrade tracks and the progress bar above it. Pure and read-only:
// nothing here changes the line, the server stays the only one that does.
import {
	LINE_MACHINES,
	LINE_UPGRADES,
	LINE_UPGRADE_TRACKS,
	LineUpgradeTrack,
	MACHINE_BUFFER,
} from "shared/config/world/line";
import { formatPercent } from "shared/lib/format";
import { LineState, NextLineUpgrade, nextLineUpgrade, upgradeValue } from "./line";

export interface UpgradeRow {
	readonly track: LineUpgradeTrack;
	readonly level: number;
	readonly maxLevel: number;
	/** The track's value at the current level (see LineUpgradeLevel). */
	readonly value: number;
	/** The next level, or undefined when the track is maxed. */
	readonly upgrade?: NextLineUpgrade;
}

/** One row per upgrade track of bought machine `index` (0-based); empty for a machine that is not bought. */
export function upgradeRows(state: LineState, index: number): UpgradeRow[] {
	const machine = state.machines[index];
	if (machine === undefined) {
		return [];
	}
	return LINE_UPGRADE_TRACKS.map((track) => ({
		track,
		level: machine[track],
		maxLevel: LINE_UPGRADES[track].size(),
		value: upgradeValue(track, machine[track]),
		upgrade: nextLineUpgrade(state, index, track),
	}));
}

/** One level for a whole bought machine: 1 when new, plus one for every upgrade bought on any track. */
export function machineLevel(state: LineState, index: number): { readonly level: number; readonly max: number } {
	let level = 1;
	let max = 1;
	for (const row of upgradeRows(state, index)) {
		level += row.level - 1;
		max += row.maxLevel - 1;
	}
	return { level, max };
}

/** A track value as the player reads it: "×1.25" for speed, "+5%" for quality, "5%" for double output. */
export function formatUpgradeValue(track: LineUpgradeTrack, value: number): string {
	if (track === "duplicate") {
		return formatPercent(value);
	}
	if (track === "quality") {
		return `+${formatPercent(value)}`;
	}
	return `×${value}`;
}

export type GaugeStatus = "idle" | "working" | "stalled";

export interface MachineGauge {
	readonly status: GaugeStatus;
	/** 0..1 of the item being processed. */
	readonly fraction: number;
}

/**
 * The bar above machine `index`. `elapsed` is the time since the state arrived from the server: the bar keeps moving
 * between updates, but never past a finished item. "stalled" = finished, and there is no room at the next machine.
 */
export function machineGauge(state: LineState, index: number, elapsed: number): MachineGauge | undefined {
	const machine = state.machines[index];
	const def = LINE_MACHINES[index];
	if (machine === undefined || def === undefined) {
		return undefined;
	}
	if (machine.queue.size() === 0) {
		return { status: "idle", fraction: 0 };
	}
	const nextMachine = state.machines[index + 1];
	if (nextMachine !== undefined && nextMachine.queue.size() >= MACHINE_BUFFER && machine.progress >= def.seconds) {
		return { status: "stalled", fraction: 1 };
	}
	const since = elapsed === elapsed ? math.max(elapsed, 0) : 0; // NaN counts as no time
	const done = machine.progress + since * upgradeValue("speed", machine.speed);
	return { status: "working", fraction: math.clamp(done / def.seconds, 0, 1) };
}
