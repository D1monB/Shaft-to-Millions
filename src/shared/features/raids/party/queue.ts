// Quick match: putting waiting parties together into a raid group. Pure, and NOT wired yet: stage R3 will keep the
// tickets in MemoryStore across servers. Tickets are built by servers; a client never sends one.
import { RAID_RULES } from "shared/config/goals/raids";

export interface QueueTicket {
	/** Unique per waiting party, made by its server. */
	readonly id: string;
	/** User ids. A party is never split. */
	readonly members: ReadonlyArray<number>;
	readonly joinedAt: number;
}

export const QUEUE_RULES = {
	/** After this long the oldest party starts with whoever fits, even alone. */
	waitSeconds: 45,
	/** A ticket this old is stale: its server is probably gone. */
	expireSeconds: 300,
} as const;

function isFinite(value: number): boolean {
	return value === value && value !== math.huge && value !== -math.huge;
}

function isValid(ticket: QueueTicket): boolean {
	const size = ticket.members.size();
	if (ticket.id === "" || size < 1 || size > RAID_RULES.maxPlayers || !isFinite(ticket.joinedAt)) {
		return false;
	}
	const seen = new Set<number>();
	for (const user of ticket.members) {
		if (!isFinite(user) || user % 1 !== 0 || seen.has(user)) {
			return false;
		}
		seen.add(user);
	}
	return true;
}

/**
 * Adds a ticket and returns the new queue. A broken ticket changes nothing. A newer ticket replaces any older one
 * with the same id or a shared member, so nobody waits twice.
 */
export function joinQueue(queue: ReadonlyArray<QueueTicket>, ticket: QueueTicket): QueueTicket[] {
	if (!isValid(ticket)) {
		return [...queue];
	}
	const kept = queue.filter(
		(other) => other.id !== ticket.id && !other.members.some((user) => ticket.members.includes(user)),
	);
	kept.push(ticket);
	return kept;
}

export function leaveQueue(queue: ReadonlyArray<QueueTicket>, id: string): QueueTicket[] {
	return queue.filter((ticket) => ticket.id !== id);
}

export interface QueueStep {
	/** The parties that start together now; empty if nobody does yet. */
	readonly matched: QueueTicket[];
	readonly waiting: QueueTicket[];
}

/**
 * One matching step. The longest-waiting party goes first and others join it in waiting order while they fit. The
 * group starts when it is full, or when that first party has waited long enough. Stale tickets are dropped.
 */
export function matchQueue(queue: ReadonlyArray<QueueTicket>, now: number): QueueStep {
	if (!isFinite(now)) {
		return { matched: [], waiting: [...queue] };
	}
	const alive = queue.filter((ticket) => now - ticket.joinedAt < QUEUE_RULES.expireSeconds);
	const ordered = [...alive].sort((a, b) => (a.joinedAt === b.joinedAt ? a.id < b.id : a.joinedAt < b.joinedAt));
	// Every party gets a try as the first one: a trio that fits nobody must not hold up two pairs behind it.
	for (const first of ordered) {
		const group = [first];
		let size = first.members.size();
		for (const ticket of ordered) {
			if (ticket !== first && size + ticket.members.size() <= RAID_RULES.maxPlayers) {
				group.push(ticket);
				size += ticket.members.size();
			}
		}
		if (size === RAID_RULES.maxPlayers || now - first.joinedAt >= QUEUE_RULES.waitSeconds) {
			return { matched: group, waiting: ordered.filter((ticket) => !group.includes(ticket)) };
		}
	}
	return { matched: [], waiting: ordered };
}
