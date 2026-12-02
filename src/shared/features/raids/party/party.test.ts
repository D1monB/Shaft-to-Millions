import { Assert, Test } from "@rbxts/lunit";
import { RAID_RULES } from "shared/config/goals/raids";
import {
	PartyBook,
	acceptInvite,
	createParty,
	declineInvite,
	findParty,
	forgetPlayer,
	invitePlayer,
	invitesOf,
	kickMember,
	leaveParty,
	newPartyBook,
} from "./party";

const NAN = 0 / 0;
const TTL = RAID_RULES.inviteSeconds;

/** Player 1 leads a party of the given size; members are 1..size. */
function partyOfSize(size: number): PartyBook {
	const book = newPartyBook();
	createParty(book, 1);
	for (let user = 2; user <= size; user++) {
		invitePlayer(book, 1, user, 0);
		acceptInvite(book, user, 1, 1);
	}
	return book;
}

class PartyTests {
	@Test
	public anInviteWorksUntilItRunsOut() {
		const book = newPartyBook();
		Assert.equal("ok", invitePlayer(book, 1, 2, 100));
		Assert.equal(1, invitesOf(book, 2, 100 + TTL - 0.5).size());
		Assert.equal(0, invitesOf(book, 2, 100 + TTL).size());
		Assert.equal("no-invite", acceptInvite(book, 2, 1, 100 + TTL));
		Assert.equal("ok", acceptInvite(book, 2, 1, 100 + TTL - 0.5));
	}

	@Test
	public aBrokenClockNeverMakesAnInviteLastForever() {
		const book = newPartyBook();
		invitePlayer(book, 1, 2, 0);
		Assert.equal("no-invite", acceptInvite(book, 2, 1, NAN));
		Assert.equal("no-invite", acceptInvite(book, 2, 1, math.huge));
		Assert.equal(0, invitesOf(book, 2, NAN).size());
		Assert.equal(0, invitesOf(book, 2, math.huge).size());
		for (const sentAt of [NAN, math.huge, -math.huge]) {
			invitePlayer(book, 1, 3, sentAt);
			Assert.equal("no-invite", acceptInvite(book, 3, 1, 10));
			Assert.equal(0, invitesOf(book, 3, 10).size());
			declineInvite(book, 3, 1);
		}
	}

	@Test
	public selfBusyAndNonLeaderInvitesAreRefused() {
		const book = newPartyBook();
		Assert.equal("self", invitePlayer(book, 1, 1, 0));
		Assert.equal(undefined, findParty(book, 1));
		const two = partyOfSize(2);
		Assert.equal("not-leader", invitePlayer(two, 2, 3, 0));
		Assert.equal("busy", invitePlayer(two, 1, 2, 0));
		Assert.equal("busy", invitePlayer(two, 9, 1, 0));
		// A refused invite must not leave an empty party behind.
		Assert.equal(undefined, findParty(two, 9));
	}

	@Test
	public aFullPartyTakesNobodyEvenWithAnOlderInvite() {
		const book = newPartyBook();
		const late = RAID_RULES.maxPlayers + 1;
		invitePlayer(book, 1, late, 0);
		for (let user = 2; user <= RAID_RULES.maxPlayers; user++) {
			invitePlayer(book, 1, user, 0);
			Assert.equal("ok", acceptInvite(book, user, 1, 1));
		}
		Assert.equal("full", acceptInvite(book, late, 1, 1));
		Assert.equal("full", invitePlayer(book, 1, 99, 1));
		Assert.equal(RAID_RULES.maxPlayers, findParty(book, 1)?.members.size());
		Assert.equal(undefined, findParty(book, late));
	}

	@Test
	public aLockedPartyCanOnlyBeLeft() {
		const book = partyOfSize(2);
		invitePlayer(book, 1, 3, 0);
		const party = findParty(book, 1);
		if (party === undefined) {
			throw "player 1 has no party";
		}
		party.locked = true;
		Assert.equal("locked", acceptInvite(book, 3, 1, 1));
		Assert.equal("locked", invitePlayer(book, 1, 4, 1));
		Assert.equal("locked", kickMember(book, 1, 2));
		leaveParty(book, 2);
		Assert.equal(1, party.members.size());
	}

	@Test
	public acceptingNeedsARealInviteAndNoOtherParty() {
		const book = newPartyBook();
		Assert.equal("no-invite", acceptInvite(book, 2, 1, 0));
		invitePlayer(book, 1, 2, 0);
		invitePlayer(book, 3, 2, 0);
		for (const bad of [0, -1, 1.5, NAN, math.huge, 999]) {
			Assert.equal("no-invite", acceptInvite(book, 2, bad, 1));
		}
		Assert.equal(2, invitesOf(book, 2, 1).size());
		Assert.equal("ok", acceptInvite(book, 2, 2, 1));
		// Joining one party drops every other invite.
		Assert.equal(0, invitesOf(book, 2, 1).size());
		Assert.equal("no-invite", acceptInvite(book, 2, 1, 1));
		leaveParty(book, 2);
		invitePlayer(book, 1, 4, 0);
		createParty(book, 4);
		Assert.equal("busy", acceptInvite(book, 4, 1, 1));
	}

	@Test
	public decliningRemovesOnlyThatInviteAndIgnoresJunk() {
		const book = newPartyBook();
		declineInvite(book, 2, 1);
		invitePlayer(book, 1, 2, 0);
		invitePlayer(book, 3, 2, 0);
		for (const bad of [0, -1, 1.5, NAN, math.huge, 999]) {
			declineInvite(book, 2, bad);
		}
		Assert.equal(2, invitesOf(book, 2, 1).size());
		declineInvite(book, 2, 1);
		declineInvite(book, 2, 1);
		Assert.equal("no-invite", acceptInvite(book, 2, 1, 1));
		Assert.equal("ok", acceptInvite(book, 2, 2, 1));
	}

	@Test
	public leadershipPassesToTheLongestStandingMember() {
		const book = partyOfSize(3);
		const party = leaveParty(book, 1);
		Assert.equal(2, party?.leader);
		Assert.equal(2, party?.members.size());
		Assert.equal(undefined, findParty(book, 1));
		leaveParty(book, 3);
		Assert.equal(2, party?.leader);
		Assert.equal(undefined, leaveParty(book, 3));
	}

	@Test
	public disbandingRemovesItsInvites() {
		const book = newPartyBook();
		invitePlayer(book, 1, 2, 0);
		leaveParty(book, 1);
		Assert.equal(0, book.parties.size());
		Assert.equal(0, invitesOf(book, 2, 1).size());
		Assert.equal("no-invite", acceptInvite(book, 2, 1, 1));
		// Ids are never reused, so an old invite cannot point at a newer party.
		Assert.equal(2, createParty(book, 1).id);
	}

	@Test
	public onlyTheLeaderKicksAndOnlyMembers() {
		const book = partyOfSize(3);
		Assert.equal("not-leader", kickMember(book, 2, 3));
		Assert.equal("not-leader", kickMember(book, 9, 1));
		Assert.equal("self", kickMember(book, 1, 1));
		for (const bad of [9, 0, -1, 1.5, NAN, math.huge]) {
			Assert.equal("not-member", kickMember(book, 1, bad));
		}
		Assert.equal("ok", kickMember(book, 1, 2));
		Assert.equal("not-member", kickMember(book, 1, 2));
		Assert.equal(undefined, findParty(book, 2));
		Assert.equal(2, findParty(book, 1)?.members.size());
	}

	@Test
	public forgettingAPlayerDropsMembershipAndInvites() {
		const book = partyOfSize(2);
		invitePlayer(book, 1, 3, 0);
		forgetPlayer(book, 3);
		Assert.equal(0, invitesOf(book, 3, 1).size());
		forgetPlayer(book, 1);
		forgetPlayer(book, 1);
		Assert.equal(2, findParty(book, 2)?.leader);
		forgetPlayer(book, 2);
		Assert.equal(0, book.parties.size());
		Assert.equal(0, book.partyOf.size());
	}

	@Test
	public spamNeverMakesDuplicates() {
		const book = newPartyBook();
		for (let i = 0; i < 100; i++) {
			createParty(book, 1);
			invitePlayer(book, 1, 2, i);
		}
		Assert.equal(1, book.parties.size());
		Assert.equal(1, invitesOf(book, 2, 100).size());
		let joined = 0;
		for (let i = 0; i < 100; i++) {
			if (acceptInvite(book, 2, 1, 100) === "ok") {
				joined += 1;
			}
		}
		Assert.equal(1, joined);
		Assert.equal(2, findParty(book, 1)?.members.size());
	}
}

export = PartyTests;
