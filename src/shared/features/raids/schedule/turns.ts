// Whose turn the only raid floor is. Parties that found it busy wait in line, so two groups cannot pass it back and
// forth while others never get in. Pure.
import { RAID_RULES } from "shared/config/goals/raids";

export interface FloorTurns {
	/** Party ids in the order they were refused. */
	readonly waiting: number[];
	/** The party the free floor is held for, and until when. */
	held?: { readonly party: number; readonly until: number };
}

export function newFloorTurns(): FloorTurns {
	return { waiting: [] };
}

/** Puts a refused party in line, once. */
export function waitForFloor(turns: FloorTurns, party: number): void {
	if (!turns.waiting.includes(party) && turns.held?.party !== party) {
		turns.waiting.push(party);
	}
}

/**
 * The party the free floor is held for now, or undefined if anyone may start. A hold that ran out passes to the next in
 * line; parties that no longer `exist` are skipped. Each place in line is good for one hold.
 */
export function floorHolder(turns: FloorTurns, now: number, exists: (party: number) => boolean): number | undefined {
	const held = turns.held;
	if (held !== undefined && now < held.until && exists(held.party)) {
		return held.party;
	}
	turns.held = undefined;
	while (turns.waiting.size() > 0) {
		const nextParty = turns.waiting[0];
		turns.waiting.remove(0);
		if (exists(nextParty)) {
			turns.held = { party: nextParty, until: now + RAID_RULES.claimSeconds };
			return nextParty;
		}
	}
	return undefined;
}

/** The party started: its hold is used up. */
export function takeFloor(turns: FloorTurns, party: number): void {
	if (turns.held?.party === party) {
		turns.held = undefined;
	}
	const at = turns.waiting.indexOf(party);
	if (at >= 0) {
		turns.waiting.remove(at);
	}
}
