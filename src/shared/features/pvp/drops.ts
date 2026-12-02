// A thing that falls in the PvP arena is in exactly ONE place at any time: the owner's holder, a pending-drop record
// (also saved in the owner's profile), or the picker's holder. These functions move it between them in single steps, so a
// crash between steps can lose nothing and copy nothing. Pure logic; the server calls them and saves the profile after.
// A "holder" is the list of risk keys ("weapon:sword_x") a profile owns; the real item records are moved by the server.
import { parseRiskKey } from "shared/features/kits";
import { MAX_PENDING_DROPS } from "./tuning";

export interface PendingDrop {
	/** Unique inside the owner's list. */
	readonly id: number;
	readonly key: string;
	readonly ownerId: number;
	readonly killerId: number;
	readonly droppedAt: number;
	/** Set synchronously by the first pick-up, before anything yields. Once set, no one else and no return can take it. */
	claimedBy?: number;
}

/** Removes the first copy of `key` from a list; false if it was not there. */
function removeKey(list: string[], key: string): boolean {
	const at = list.indexOf(key);
	if (at < 0) {
		return false;
	}
	list.remove(at);
	return true;
}

function findDrop(pending: ReadonlyArray<PendingDrop>, id: number): PendingDrop | undefined {
	return pending.find((drop) => drop.id === id);
}

/**
 * The thing leaves the owner's holder and a record takes its place in ONE step. Refused (nothing changes) when the key is
 * broken, the owner does not have it, it is already pending, or the list is full.
 */
export function startDrop(
	holder: string[],
	pending: PendingDrop[],
	key: string,
	ownerId: number,
	killerId: number,
	now: number,
): PendingDrop | undefined {
	if (parseRiskKey(key) === undefined || pending.size() >= MAX_PENDING_DROPS) {
		return undefined;
	}
	if (pending.some((drop) => drop.key === key) || !holder.includes(key)) {
		return undefined;
	}
	let id = 1;
	for (const drop of pending) {
		id = math.max(id, drop.id + 1);
	}
	removeKey(holder, key);
	const record: PendingDrop = { id, key, ownerId, killerId, droppedAt: now };
	pending.push(record);
	return record;
}

/**
 * The first pick-up marks the record as taken and nothing else (no yield, no other work in between). A second call, or a
 * return of the same record, sees it taken and gets nothing.
 */
export function claimDrop(pending: ReadonlyArray<PendingDrop>, id: number, pickerId: number): PendingDrop | undefined {
	const drop = findDrop(pending, id);
	if (drop === undefined || drop.claimedBy !== undefined) {
		return undefined;
	}
	drop.claimedBy = pickerId;
	return drop;
}

/**
 * Second half of a pick-up: the key goes into the picker's holder and into their trophies (a trophy cannot drop again,
 * go in a PvP kit or be handed on), then the record is removed. A picker who somehow has it already gets no second copy.
 */
export function completeClaim(
	pending: PendingDrop[],
	id: number,
	pickerHolder: string[],
	pickerTrophies: string[],
): boolean {
	const drop = findDrop(pending, id);
	if (drop === undefined || drop.claimedBy === undefined) {
		return false;
	}
	if (!pickerHolder.includes(drop.key)) {
		pickerHolder.push(drop.key);
	}
	if (!pickerTrophies.includes(drop.key)) {
		pickerTrophies.push(drop.key);
	}
	pending.remove(pending.indexOf(drop));
	return true;
}

/** An unclaimed record goes back to its owner (nobody picked it up, the server closed, the owner logs in again). */
export function returnToOwner(pending: PendingDrop[], id: number, ownerHolder: string[]): boolean {
	const drop = findDrop(pending, id);
	if (drop === undefined || drop.claimedBy !== undefined) {
		return false;
	}
	if (!ownerHolder.includes(drop.key)) {
		ownerHolder.push(drop.key);
	}
	pending.remove(pending.indexOf(drop));
	return true;
}

/** Ids of unclaimed records older than `lifetime`, to return to their owners. */
export function expiredDrops(pending: ReadonlyArray<PendingDrop>, now: number, lifetime: number): number[] {
	const ids: number[] = [];
	for (const drop of pending) {
		if (drop.claimedBy === undefined && now - drop.droppedAt >= lifetime) {
			ids.push(drop.id);
		}
	}
	return ids;
}

/**
 * At the owner's next login: every unclaimed record goes back to the holder. A claimed one is only deleted: its thing is
 * already with the picker (the picker's profile is saved before the owner's record is dropped), so returning it too would
 * make two. Returns how many things came back.
 */
export function settlePending(pending: PendingDrop[], ownerHolder: string[]): number {
	let back = 0;
	for (const drop of [...pending]) {
		if (drop.claimedBy === undefined && returnToOwner(pending, drop.id, ownerHolder)) {
			back += 1;
		} else if (drop.claimedBy !== undefined) {
			pending.remove(pending.indexOf(drop));
		}
	}
	return back;
}
