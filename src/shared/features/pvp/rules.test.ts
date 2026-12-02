import { Assert, Test } from "@rbxts/lunit";
import {
	Combatant,
	DropContext,
	PickupContext,
	chooseDrop,
	dropCheck,
	hitCheck,
	inCombat,
	pickupCheck,
	playerDamage,
	protectionAfterAttack,
} from ".";
import {
	DROP_LIFETIME_SECONDS,
	IN_COMBAT_SECONDS,
	KILLER_PICKUP_DELAY_SECONDS,
	MAX_KILLER_DROPS_PER_HOUR,
	MAX_DROPS_PER_HOUR,
	MAX_PICKUPS_PER_HOUR,
	PICKUP_RANGE,
	PVP_MAX_HIT_SHARE,
} from "./tuning";

const NAN = 0 / 0;

function fighter(userId: number, extra: Partial<Combatant> = {}): Combatant {
	return { userId, alive: true, inArena: true, inSafeZone: false, protectedUntil: 0, ...extra };
}

function dropContext(extra: Partial<DropContext> = {}): DropContext {
	return {
		killedByPlayer: true,
		killerUserId: 1,
		victimUserId: 2,
		victimSecondsInArena: 600,
		killerAccountAgeDays: 100,
		victimAccountAgeDays: 100,
		sameGroup: false,
		now: 10000,
		victimDropsLastHour: 0,
		killerDropsLastHour: 0,
		fightSeconds: 30,
		killerMayTrade: true,
		victimMayTrade: true,
		riskCount: 2,
		...extra,
	};
}

function pickupContext(extra: Partial<PickupContext> = {}): PickupContext {
	return {
		pickerUserId: 3,
		pickerSecondsInArena: 600,
		pickerAccountAgeDays: 100,
		pickerMayTrade: true,
		pickupsLastHour: 0,
		distance: 4,
		claimed: false,
		ageSeconds: 5,
		lifetimeSeconds: DROP_LIFETIME_SECONDS,
		killerUserId: 1,
		pickerInGroupOfKillerOrOwner: false,
		...extra,
	};
}

class PvpRuleTests {
	@Test
	public twoFightersInTheOpenCanHitEachOther() {
		Assert.equal("ok", hitCheck(fighter(1), fighter(2), 100));
	}

	@Test
	public theSafeZoneStopsBlowsBothWays() {
		Assert.equal("safe-zone", hitCheck(fighter(1, { inSafeZone: true }), fighter(2), 100));
		Assert.equal("safe-zone", hitCheck(fighter(1), fighter(2, { inSafeZone: true }), 100));
	}

	@Test
	public arrivalProtectionHoldsUntilItsTimeAndEndsWithTheOwnBlow() {
		const fresh = fighter(2, { protectedUntil: 105 });
		Assert.equal("protected", hitCheck(fighter(1), fresh, 100));
		Assert.equal("ok", hitCheck(fighter(1), fresh, 105));
		// A protected fighter may hit; their own blow clears the protection.
		Assert.equal("ok", hitCheck(fresh, fighter(1), 100));
		Assert.equal(0, protectionAfterAttack());
	}

	@Test
	public selfDeadOutsideAndSameGroupNeverHit() {
		Assert.equal("self", hitCheck(fighter(1), fighter(1), 100));
		Assert.equal("dead", hitCheck(fighter(1), fighter(2, { alive: false }), 100));
		Assert.equal("not-in-arena", hitCheck(fighter(1), fighter(2, { inArena: false }), 100));
		Assert.equal("same-group", hitCheck(fighter(1, { groupId: 7 }), fighter(2, { groupId: 7 }), 100));
		Assert.equal("ok", hitCheck(fighter(1, { groupId: 7 }), fighter(2, { groupId: 8 }), 100));
	}

	@Test
	public aBrokenClockRefusesTheBlow() {
		Assert.equal("bad-clock", hitCheck(fighter(1), fighter(2), NAN));
		Assert.equal("bad-clock", hitCheck(fighter(1), fighter(2), math.huge));
	}

	@Test
	public playerDamageIsScaledAndCapped() {
		Assert.true(playerDamage(100, 1000) < 100);
		// A huge hit takes at most a share of the victim's health.
		Assert.equal(1000 * PVP_MAX_HIT_SHARE, playerDamage(1e9, 1000));
		for (const bad of [NAN, -5, 0, math.huge]) {
			Assert.equal(0, playerDamage(bad, 1000));
			Assert.equal(0, playerDamage(50, bad));
		}
	}

	@Test
	public inCombatCountsOnlyRecentBlows() {
		Assert.true(inCombat(100, 100 + IN_COMBAT_SECONDS));
		Assert.false(inCombat(100, 100 + IN_COMBAT_SECONDS + 1));
		Assert.false(inCombat(undefined, 100));
		Assert.false(inCombat(NAN, 100));
		// A blow "in the future" is a broken clock, not a fight.
		Assert.false(inCombat(200, 100));
	}

	@Test
	public chooseDropGivesExactlyOneRiskedThing() {
		const risk = ["weapon:a", "armor:b", "bag:c"];
		Assert.equal(undefined, chooseDrop([], 0.5));
		Assert.equal("weapon:a", chooseDrop(risk, 0));
		Assert.equal("armor:b", chooseDrop(risk, 0.5));
		Assert.equal("bag:c", chooseDrop(risk, 0.999999));
		// Out-of-range and broken rolls stay inside the list.
		Assert.equal("bag:c", chooseDrop(risk, 5));
		Assert.equal("weapon:a", chooseDrop(risk, -1));
		Assert.equal("weapon:a", chooseDrop(risk, NAN));
	}

	@Test
	public aGoodKillMakesOneThingDrop() {
		Assert.equal("ok", dropCheck(dropContext()));
	}

	@Test
	public deathsThatAreNotKillsDropNothing() {
		Assert.equal("not-by-player", dropCheck(dropContext({ killedByPlayer: false })));
		Assert.equal("self", dropCheck(dropContext({ killerUserId: 2, victimUserId: 2 })));
		Assert.equal("no-risk", dropCheck(dropContext({ riskCount: 0 })));
	}

	@Test
	public feedingATwinAccountIsRefused() {
		Assert.equal("same-group", dropCheck(dropContext({ sameGroup: true })));
		Assert.equal("victim-too-new-in-arena", dropCheck(dropContext({ victimSecondsInArena: 30 })));
		Assert.equal("young-account", dropCheck(dropContext({ victimAccountAgeDays: 1 })));
		Assert.equal("young-account", dropCheck(dropContext({ killerAccountAgeDays: 1 })));
		Assert.equal("bad-number", dropCheck(dropContext({ killerAccountAgeDays: NAN })));
		Assert.equal("pair-cooldown", dropCheck(dropContext({ lastPairDropAt: 9900 })));
		Assert.equal("ok", dropCheck(dropContext({ lastPairDropAt: 100 })));
		Assert.equal("victim-limit", dropCheck(dropContext({ victimDropsLastHour: MAX_DROPS_PER_HOUR })));
	}

	@Test
	public restrictedPlayersNeitherDropNorPickUp() {
		Assert.equal("policy", dropCheck(dropContext({ victimMayTrade: false })));
		Assert.equal("policy", dropCheck(dropContext({ killerMayTrade: false })));
		Assert.equal("policy", pickupCheck(pickupContext({ pickerMayTrade: false })));
	}

	@Test
	public brokenDropNumbersRefuse() {
		Assert.equal("bad-number", dropCheck(dropContext({ now: NAN })));
		Assert.equal("bad-number", dropCheck(dropContext({ victimSecondsInArena: math.huge })));
		// Every number fails closed: a broken one never lets a limit slip.
		for (const bad of [NAN, math.huge]) {
			Assert.equal("bad-number", dropCheck(dropContext({ riskCount: bad })));
			Assert.equal("bad-number", dropCheck(dropContext({ victimDropsLastHour: bad })));
			Assert.equal("bad-number", dropCheck(dropContext({ killerDropsLastHour: bad })));
			Assert.equal("bad-number", dropCheck(dropContext({ lastPairDropAt: bad })));
			Assert.equal("bad-number", dropCheck(dropContext({ fightSeconds: bad })));
			Assert.equal("bad-number", dropCheck(dropContext({ killerUserId: bad })));
		}
	}

	@Test
	public aOneHitFightAndAFarmingKillerDropNothing() {
		Assert.equal("short-fight", dropCheck(dropContext({ fightSeconds: 1 })));
		Assert.equal("killer-limit", dropCheck(dropContext({ killerDropsLastHour: MAX_KILLER_DROPS_PER_HOUR })));
	}

	@Test
	public theKillerWaitsAndFriendsOfTheKillerOrOwnerNeverTake() {
		Assert.equal("killer-waits", pickupCheck(pickupContext({ pickerUserId: 1, ageSeconds: 5 })));
		Assert.equal("ok", pickupCheck(pickupContext({ pickerUserId: 1, ageSeconds: KILLER_PICKUP_DELAY_SECONDS })));
		Assert.equal("friend-of-killer-or-owner", pickupCheck(pickupContext({ pickerInGroupOfKillerOrOwner: true })));
	}

	@Test
	public listingAThingTwiceDoesNotHideAnother() {
		const risk = ["weapon:a", "weapon:a", "bag:b"];
		Assert.equal("bag:b", chooseDrop(risk, 0.6));
		Assert.equal("weapon:a", chooseDrop(risk, 0.4));
	}

	@Test
	public anEndlessProtectionIsABrokenClock() {
		Assert.equal("bad-clock", hitCheck(fighter(1), fighter(2, { protectedUntil: math.huge }), 100));
	}

	@Test
	public aPickupNeedsRangeTimeAndFreeLimits() {
		Assert.equal("ok", pickupCheck(pickupContext()));
		Assert.equal("claimed", pickupCheck(pickupContext({ claimed: true })));
		Assert.equal("expired", pickupCheck(pickupContext({ ageSeconds: DROP_LIFETIME_SECONDS })));
		Assert.equal("too-far", pickupCheck(pickupContext({ distance: PICKUP_RANGE + 1 })));
		Assert.equal("too-far", pickupCheck(pickupContext({ distance: -1 })));
		Assert.equal("too-new-in-arena", pickupCheck(pickupContext({ pickerSecondsInArena: 10 })));
		Assert.equal("young-account", pickupCheck(pickupContext({ pickerAccountAgeDays: 2 })));
		Assert.equal("limit", pickupCheck(pickupContext({ pickupsLastHour: MAX_PICKUPS_PER_HOUR })));
	}

	@Test
	public brokenPickupNumbersNeverPass() {
		for (const bad of [NAN, math.huge, -math.huge]) {
			Assert.equal("bad-number", pickupCheck(pickupContext({ distance: bad })));
			Assert.equal("bad-number", pickupCheck(pickupContext({ ageSeconds: bad })));
			Assert.equal("bad-number", pickupCheck(pickupContext({ pickerSecondsInArena: bad })));
		}
	}

	@Test
	public everyPickupNumberFailsClosed() {
		const fields = [
			"pickerUserId",
			"pickerSecondsInArena",
			"pickerAccountAgeDays",
			"pickupsLastHour",
			"distance",
			"ageSeconds",
			"lifetimeSeconds",
			"killerUserId",
		] as const;
		for (const field of fields) {
			for (const bad of [NAN, math.huge, -math.huge]) {
				Assert.equal("bad-number", pickupCheck(pickupContext({ [field]: bad })), `${field} ${bad}`);
			}
		}
	}

	@Test
	public countersAreWholeAndNotNegative() {
		for (const bad of [-1, 0.5]) {
			Assert.equal("bad-number", dropCheck(dropContext({ victimDropsLastHour: bad })));
			Assert.equal("bad-number", dropCheck(dropContext({ killerDropsLastHour: bad })));
			Assert.equal("bad-number", pickupCheck(pickupContext({ pickupsLastHour: bad })));
		}
	}

	@Test
	public aDropFromTheFutureOrWithNoLifetimeIsRefused() {
		Assert.equal("bad-number", pickupCheck(pickupContext({ ageSeconds: -5 })));
		Assert.equal("bad-number", pickupCheck(pickupContext({ lifetimeSeconds: 0 })));
	}
}

export = PvpRuleTests;
