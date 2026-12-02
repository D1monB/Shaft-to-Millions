// A thing that falls in the PvP arena is in exactly ONE place at any time: the owner's holder, a pending-drop record
// (also saved in the owner's profile), or the picker's holder. These functions move it between them in single steps, so a
// crash between steps can lose nothing and copy nothing. Pure logic; the server calls them and saves the profile after.
// A "holder" is the list of risk keys ("weapon:sword_x") a profile owns; the real item records are moved by the server.
//
// What the server MUST still do (a pure layer cannot): claim and complete in one block with no yield; save the picker's
// profile BEFORE the owner's record is removed; keep counters (pairs, hours) in the profile, not in server memory; return
// every unclaimed drop of a player who leaves, and destroy the objects on the ground.
import { parseRiskKey } from "shared/features/kits";
import { isFiniteNumber } from "shared/lib/validate";
import { CLAIM_TIMEOUT_SECONDS, MAX_PENDING_DROPS, MAX_TROPHIES } from "./tuning";

export interface PendingDrop {
	/** Unique forever inside the owner's profile: the server passes a counter that only grows, so an id is never reused. */
	readonly id: number;
	readonly key: string;
	readonly ownerId: number;
	readonly killerId: number;
	readonly droppedAt: number;
	/** Set synchronously by the first pick-up, before anything yields. Once set, no one else and no return can take it. */
	claimedBy?: number;
	claimedAt?: number;
}

/** The side that picks a thing up: who they are and what they already hold. */
export interface Picker {
	readonly userId: number;
	readonly holder: string[];
	readonly trophies: string[];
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
 * broken, the thing is a trophy (a trophy never drops again), the owner does not have it, it is already pending, the
 * list is full or the id is not a fresh number.
 */
export function startDrop(
	holder: string[],
	pending: PendingDrop[],
	trophies: ReadonlyArray<string>,
	key: string,
	ownerId: number,
	killerId: number,
	now: number,
	id: number,
): PendingDrop | undefined {
	if (parseRiskKey(key) === undefined || pending.size() >= MAX_PENDING_DROPS) {
		return undefined;
	}
	if (!isFiniteNumber(now) || !isFiniteNumber(id) || id !== math.floor(id) || id < 1) {
		return undefined;
	}
	if (trophies.includes(key) || pending.some((drop) => drop.key === key || drop.id === id) || !holder.includes(key)) {
		return undefined;
	}
	// Exactly one copy: a holder listing the key twice is a broken state, and moving one copy would leave the other behind.
	if (holder.filter((entry) => entry === key).size() !== 1) {
		return undefined;
	}
	removeKey(holder, key);
	const record: PendingDrop = { id, key, ownerId, killerId, droppedAt: now };
	pending.push(record);
	return record;
}

/**
 * The first pick-up marks the record as taken and nothing else (no yield, no other work in between). Refused when it is
 * already taken, when the record belongs to someone else than `ownerId` (a stale prompt cannot claim a newer record), when
 * the picker already has that thing (it would be destroyed) or when their trophy shelf is full.
 */
export function claimDrop(
	pending: ReadonlyArray<PendingDrop>,
	id: number,
	ownerId: number,
	picker: Picker,
	now: number,
): PendingDrop | undefined {
	const drop = findDrop(pending, id);
	if (drop === undefined || drop.ownerId !== ownerId || drop.claimedBy !== undefined || !isFiniteNumber(now)) {
		return undefined;
	}
	if (picker.holder.includes(drop.key) || picker.trophies.size() >= MAX_TROPHIES) {
		return undefined;
	}
	drop.claimedBy = picker.userId;
	drop.claimedAt = now;
	return drop;
}

/** The pick-up failed (the picker left, their profile is gone): the thing is free again. */
export function releaseClaim(pending: ReadonlyArray<PendingDrop>, id: number): boolean {
	const drop = findDrop(pending, id);
	if (drop === undefined || drop.claimedBy === undefined) {
		return false;
	}
	drop.claimedBy = undefined;
	drop.claimedAt = undefined;
	return true;
}

/** Cancels every claim that has hung longer than CLAIM_TIMEOUT_SECONDS; returns how many. The server calls this often. */
export function releaseStaleClaims(pending: ReadonlyArray<PendingDrop>, now: number): number {
	let count = 0;
	if (!isFiniteNumber(now)) {
		return count;
	}
	for (const drop of pending) {
		if (
			drop.claimedBy !== undefined &&
			(!isFiniteNumber(drop.claimedAt) || now - drop.claimedAt >= CLAIM_TIMEOUT_SECONDS)
		) {
			releaseClaim(pending, drop.id);
			count += 1;
		}
	}
	return count;
}

/**
 * Second half of a pick-up: the key goes into the picker's holder and into their trophies (a trophy cannot drop again,
 * go in a PvP kit or be handed on), then the record is removed. Only the claimer may complete it.
 */
export function completeClaim(pending: PendingDrop[], id: number, picker: Picker): boolean {
	const drop = findDrop(pending, id);
	if (drop === undefined || drop.claimedBy !== picker.userId || picker.holder.includes(drop.key)) {
		return false;
	}
	picker.holder.push(drop.key);
	if (!picker.trophies.includes(drop.key)) {
		picker.trophies.push(drop.key);
	}
	pending.remove(pending.indexOf(drop));
	return true;
}

/**
 * An unclaimed record goes back to its owner (nobody picked it up, the owner leaves, the server closes). If the owner has
 * somehow got the same thing again the record stays, so nothing is merged away silently.
 */
export function returnToOwner(pending: PendingDrop[], id: number, ownerHolder: string[]): boolean {
	const drop = findDrop(pending, id);
	if (drop === undefined || drop.claimedBy !== undefined || ownerHolder.includes(drop.key)) {
		return false;
	}
	ownerHolder.push(drop.key);
	pending.remove(pending.indexOf(drop));
	return true;
}

/** Ids of unclaimed records older than `lifetime`, to return to their owners. */
export function expiredDrops(pending: ReadonlyArray<PendingDrop>, now: number, lifetime: number): number[] {
	const ids: number[] = [];
	if (!isFiniteNumber(now) || !isFiniteNumber(lifetime)) {
		return ids;
	}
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
 * make two. If the server died between the two saves the thing is lost rather than copied: the safe side. Returns how
 * many things came back.
 */
export function settlePending(pending: PendingDrop[], ownerHolder: string[]): number {
	let back = 0;
	for (const drop of [...pending]) {
		if (drop.claimedBy !== undefined) {
			pending.remove(pending.indexOf(drop));
		} else if (returnToOwner(pending, drop.id, ownerHolder)) {
			back += 1;
		}
	}
	return back;
}
