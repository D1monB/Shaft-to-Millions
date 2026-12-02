// Parties of one server: who is with whom, who leads and who is invited. Pure; players are their user ids and the
// server passes only ids of players who are really here. No names or free text are stored.
import { RAID_RULES } from "shared/config/goals/raids";
import { tierAt } from "../schedule/tiers";

export interface Party {
	readonly id: number;
	leader: number;
	/** In joining order, the leader included. */
	readonly members: number[];
	/** True while the party is in a raid: the roster cannot change except by leaving. */
	locked: boolean;
	/** The raid difficulty the leader chose (position in RAID_TIERS). */
	tier: number;
}

export interface PartyBook {
	nextId: number;
	readonly parties: Map<number, Party>;
	readonly partyOf: Map<number, number>;
	/** Invited player -> party id -> when the invite runs out. */
	readonly invites: Map<number, Map<number, number>>;
}

export type PartyCheck = "ok" | "self" | "not-leader" | "full" | "busy" | "locked" | "no-invite" | "not-member";

export function newPartyBook(): PartyBook {
	return { nextId: 1, parties: new Map(), partyOf: new Map(), invites: new Map() };
}

export function findParty(book: PartyBook, user: number): Party | undefined {
	const id = book.partyOf.get(user);
	return id === undefined ? undefined : book.parties.get(id);
}

/** A new party of one. A player who already has a party keeps it. */
export function createParty(book: PartyBook, user: number): Party {
	const existing = findParty(book, user);
	if (existing !== undefined) {
		return existing;
	}
	const party: Party = { id: book.nextId, leader: user, members: [user], locked: false, tier: 0 };
	book.nextId += 1;
	book.parties.set(party.id, party);
	book.partyOf.set(user, party.id);
	return party;
}

/** Invites a player; a leader without a party gets one. */
export function invitePlayer(book: PartyBook, from: number, to: number, now: number): PartyCheck {
	if (from === to) {
		return "self";
	}
	if (findParty(book, to) !== undefined) {
		return "busy";
	}
	const own = findParty(book, from);
	if (own !== undefined) {
		if (own.leader !== from) {
			return "not-leader";
		}
		if (own.locked) {
			return "locked";
		}
		if (own.members.size() >= RAID_RULES.maxPlayers) {
			return "full";
		}
	}
	const party = own ?? createParty(book, from);
	const invites = book.invites.get(to) ?? new Map<number, number>();
	invites.set(party.id, now + RAID_RULES.inviteSeconds);
	book.invites.set(to, invites);
	return "ok";
}

/** NaN fails both comparisons; an infinite end would make an invite that never runs out. */
function isLive(endsAt: number, now: number): boolean {
	return now < endsAt && endsAt < math.huge;
}

/** The parties whose invite to this player still works. */
export function invitesOf(book: PartyBook, user: number, now: number): Party[] {
	const found: Party[] = [];
	const invites = book.invites.get(user);
	if (invites !== undefined) {
		for (const [id, endsAt] of invites) {
			const party = book.parties.get(id);
			if (party !== undefined && isLive(endsAt, now)) {
				found.push(party);
			}
		}
	}
	return found.sort((a, b) => a.id < b.id);
}

export function acceptInvite(book: PartyBook, user: number, partyId: number, now: number): PartyCheck {
	const endsAt = book.invites.get(user)?.get(partyId);
	const party = book.parties.get(partyId);
	if (endsAt === undefined || party === undefined || !isLive(endsAt, now)) {
		return "no-invite";
	}
	if (findParty(book, user) !== undefined) {
		return "busy";
	}
	if (party.locked) {
		return "locked";
	}
	if (party.members.size() >= RAID_RULES.maxPlayers) {
		return "full";
	}
	party.members.push(user);
	book.partyOf.set(user, party.id);
	book.invites.delete(user);
	return "ok";
}

export function declineInvite(book: PartyBook, user: number, partyId: number): void {
	// The id comes from the player, and Luau throws on writing a NaN table key.
	if (partyId === partyId) {
		book.invites.get(user)?.delete(partyId);
	}
}

function disband(book: PartyBook, party: Party): void {
	book.parties.delete(party.id);
	for (const [, invites] of book.invites) {
		invites.delete(party.id);
	}
}

/** Takes a player out. The longest-standing member leads next; an empty party disappears. */
export function leaveParty(book: PartyBook, user: number): Party | undefined {
	const party = findParty(book, user);
	if (party === undefined) {
		return undefined;
	}
	book.partyOf.delete(user);
	party.members.remove(party.members.indexOf(user));
	if (party.members.size() === 0) {
		disband(book, party);
	} else if (party.leader === user) {
		party.leader = party.members[0];
	}
	return party;
}

export function setPartyTier(book: PartyBook, user: number, tier: number): PartyCheck {
	const party = findParty(book, user);
	if (party === undefined || party.leader !== user) {
		return "not-leader";
	}
	if (party.locked) {
		return "locked";
	}
	if (tierAt(tier) === undefined) {
		return "not-member";
	}
	party.tier = tier;
	return "ok";
}

export function kickMember(book: PartyBook, leader: number, target: number): PartyCheck {
	const party = findParty(book, leader);
	if (party === undefined || party.leader !== leader) {
		return "not-leader";
	}
	if (leader === target) {
		return "self";
	}
	if (party.locked) {
		return "locked";
	}
	if (!party.members.includes(target)) {
		return "not-member";
	}
	leaveParty(book, target);
	return "ok";
}

/** A player left the server: out of the party, and their invites are gone. */
export function forgetPlayer(book: PartyBook, user: number): void {
	leaveParty(book, user);
	book.invites.delete(user);
}
