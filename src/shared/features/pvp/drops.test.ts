import { Assert, Test } from "@rbxts/lunit";
import {
	PendingDrop,
	Picker,
	addLoot,
	bankBag,
	claimDrop,
	completeClaim,
	emptyBag,
	expiredDrops,
	isBagEmpty,
	newLootBag,
	releaseClaim,
	releaseStaleClaims,
	returnToOwner,
	settlePending,
	startDrop,
} from ".";
import { CLAIM_TIMEOUT_SECONDS, LOOT_BAG_MAX_MONEY, MAX_PENDING_DROPS, MAX_TROPHIES } from "./tuning";

const NAN = 0 / 0;

/** How many copies of a key exist across all places: it must always be exactly one. */
function copies(key: string, ...places: ReadonlyArray<ReadonlyArray<string | PendingDrop>>): number {
	let count = 0;
	for (const place of places) {
		for (const entry of place) {
			if ((typeIs(entry, "string") ? entry : entry.key) === key) {
				count += 1;
			}
		}
	}
	return count;
}

function picker(userId: number, holder: string[] = [], trophies: string[] = []): Picker {
	return { userId, holder, trophies };
}

/** A pending list with one drop of `key` made from a holder that had it. */
function oneDrop(key = "weapon:a") {
	const owner = [key];
	const pending: PendingDrop[] = [];
	const record = startDrop(owner, pending, [], key, 2, 1, 0, 1);
	return { owner, pending, id: record === undefined ? 0 : record.id };
}

class PvpDropTests {
	@Test
	public aDropMovesTheThingFromTheHolderToARecordInOneStep() {
		const holder = ["weapon:a", "bag:b"];
		const pending: PendingDrop[] = [];
		Assert.notEqual(undefined, startDrop(holder, pending, [], "weapon:a", 2, 1, 100, 1));
		Assert.equal(1, copies("weapon:a", holder, pending));
		Assert.false(holder.includes("weapon:a"));
	}

	@Test
	public aBadOrAbsentKeyDropsNothing() {
		const holder = ["weapon:a"];
		const pending: PendingDrop[] = [];
		Assert.equal(undefined, startDrop(holder, pending, [], "weapon:missing", 2, 1, 0, 1));
		Assert.equal(undefined, startDrop(holder, pending, [], "pet:x", 2, 1, 0, 1));
		Assert.equal(undefined, startDrop(holder, pending, [], "nonsense", 2, 1, 0, 1));
		Assert.equal(1, holder.size());
		Assert.equal(0, pending.size());
	}

	@Test
	public aTrophyNeverDropsAgain() {
		const holder = ["weapon:a"];
		const pending: PendingDrop[] = [];
		Assert.equal(undefined, startDrop(holder, pending, ["weapon:a"], "weapon:a", 2, 1, 0, 1));
		Assert.equal(1, holder.size());
	}

	@Test
	public theSameThingOrIdCannotBePendingTwice() {
		const holder = ["weapon:a", "bag:b"];
		const pending: PendingDrop[] = [];
		Assert.notEqual(undefined, startDrop(holder, pending, [], "weapon:a", 2, 1, 0, 1));
		Assert.equal(undefined, startDrop(holder, pending, [], "weapon:a", 2, 1, 1, 2));
		// An id that is already in use is refused, so an old prompt can never meet a newer record.
		Assert.equal(undefined, startDrop(holder, pending, [], "bag:b", 2, 1, 1, 1));
		for (const bad of [NAN, 0, -1, 1.5, math.huge]) {
			Assert.equal(undefined, startDrop(holder, pending, [], "bag:b", 2, 1, 1, bad));
		}
		Assert.equal(1, pending.size());
	}

	@Test
	public theListIsCapped() {
		const holder: string[] = [];
		const pending: PendingDrop[] = [];
		for (let i = 0; i < MAX_PENDING_DROPS + 5; i++) {
			holder.push(`weapon:w${i}`);
			startDrop(holder, pending, [], `weapon:w${i}`, 2, 1, i, i + 1);
		}
		Assert.equal(MAX_PENDING_DROPS, pending.size());
	}

	@Test
	public onlyTheFirstPickerGetsTheThing() {
		const { owner, pending, id } = oneDrop();
		const first = picker(3);
		Assert.notEqual(undefined, claimDrop(pending, id, 2, first, 10));
		Assert.equal(undefined, claimDrop(pending, id, 2, picker(4), 10));
		// A return while it is claimed gets nothing either.
		Assert.false(returnToOwner(pending, id, owner));
		// Someone else cannot finish another's claim.
		Assert.false(completeClaim(pending, id, picker(4)));
		Assert.true(completeClaim(pending, id, first));
		Assert.equal(1, copies("weapon:a", owner, pending, first.holder));
		Assert.equal("weapon:a", first.trophies[0]);
	}

	@Test
	public aStalePromptOfAnotherOwnerCannotClaim() {
		const { pending, id } = oneDrop();
		Assert.equal(undefined, claimDrop(pending, id, 99, picker(3), 10));
		Assert.equal(undefined, claimDrop(pending, 999, 2, picker(3), 10));
		Assert.equal(undefined, claimDrop(pending, id, 2, picker(3), NAN));
	}

	@Test
	public aPickerWhoHasTheThingAlreadyIsRefusedInsteadOfDestroyingIt() {
		const { owner, pending, id } = oneDrop();
		const twin = picker(3, ["weapon:a"]);
		Assert.equal(undefined, claimDrop(pending, id, 2, twin, 10));
		// The record is still free: the thing is not lost.
		Assert.true(returnToOwner(pending, id, owner));
		Assert.equal(1, copies("weapon:a", owner, pending));
	}

	@Test
	public aFullTrophyShelfCannotTakeMore() {
		const { pending, id } = oneDrop();
		const shelf: string[] = [];
		for (let i = 0; i < MAX_TROPHIES; i++) {
			shelf.push(`weapon:t${i}`);
		}
		Assert.equal(undefined, claimDrop(pending, id, 2, picker(3, [], shelf), 10));
	}

	@Test
	public aClaimThatHangsIsReleasedAndTheThingIsFreeAgain() {
		const { owner, pending, id } = oneDrop();
		Assert.notEqual(undefined, claimDrop(pending, id, 2, picker(3), 10));
		Assert.equal(0, releaseStaleClaims(pending, 10 + CLAIM_TIMEOUT_SECONDS - 1));
		Assert.equal(1, releaseStaleClaims(pending, 10 + CLAIM_TIMEOUT_SECONDS));
		Assert.false(releaseClaim(pending, id));
		Assert.true(returnToOwner(pending, id, owner));
		Assert.equal(1, copies("weapon:a", owner, pending));
	}

	@Test
	public aCompletedClaimNeedsAClaimFirst() {
		const { pending, id } = oneDrop();
		Assert.false(completeClaim(pending, id, picker(3)));
		Assert.false(completeClaim(pending, 999, picker(3)));
		Assert.equal(1, pending.size());
	}

	@Test
	public anUnclaimedThingGoesBackExactlyOnce() {
		const { owner, pending, id } = oneDrop();
		Assert.equal(0, expiredDrops(pending, 30, 60).size());
		Assert.equal(id, expiredDrops(pending, 60, 60)[0]);
		Assert.equal(0, expiredDrops(pending, NAN, 60).size());
		Assert.true(returnToOwner(pending, id, owner));
		Assert.false(returnToOwner(pending, id, owner));
		Assert.equal(1, copies("weapon:a", owner, pending));
	}

	@Test
	public loginSettlesRecordsWithoutCopying() {
		const owner = ["bag:keep", "weapon:x"];
		const pending: PendingDrop[] = [];
		startDrop(owner, pending, [], "bag:keep", 2, 1, 0, 1);
		startDrop(owner, pending, [], "weapon:x", 2, 1, 0, 2);
		// One was picked up before the crash, the other was not.
		claimDrop(pending, 1, 2, picker(3), 1);
		Assert.equal(1, settlePending(pending, owner));
		Assert.equal(0, pending.size());
		Assert.equal(0, copies("bag:keep", owner));
		Assert.equal(1, copies("weapon:x", owner));
	}

	@Test
	public theLootBagFillsToItsLimitsAndFallsWhole() {
		const bag = newLootBag();
		Assert.true(isBagEmpty(bag));
		const taken = addLoot(bag, { money: LOOT_BAG_MAX_MONEY + 500, essence: 3.9, ore: 2 });
		Assert.equal(LOOT_BAG_MAX_MONEY, taken.money);
		Assert.equal(3, taken.essence);
		Assert.equal(0, addLoot(bag, { money: 10 }).money);
		const fallen = emptyBag(bag);
		Assert.equal(LOOT_BAG_MAX_MONEY, fallen.money);
		Assert.true(isBagEmpty(bag));
		const living = newLootBag();
		addLoot(living, { ore: 2 });
		Assert.equal(2, bankBag(living).ore);
		Assert.true(isBagEmpty(living));
	}

	@Test
	public aBagAlreadyOverTheLimitNeverShrinks() {
		const bag = { money: LOOT_BAG_MAX_MONEY + 1000, essence: 0, ore: 0 };
		Assert.equal(0, addLoot(bag, { money: 50 }).money);
		Assert.equal(LOOT_BAG_MAX_MONEY + 1000, bag.money);
	}

	@Test
	public brokenLootAmountsAddNothing() {
		const bag = newLootBag();
		for (const bad of [NAN, -50, math.huge, -math.huge, 0.4]) {
			const taken = addLoot(bag, { money: bad, essence: bad, ore: bad });
			Assert.true(isBagEmpty(taken));
		}
		Assert.true(isBagEmpty(bag));
	}

	@Test
	public aHolderListingTheKeyTwiceDropsNothing() {
		const holder = ["weapon:a", "weapon:a"];
		const pending: PendingDrop[] = [];
		Assert.equal(undefined, startDrop(holder, pending, [], "weapon:a", 2, 1, 0, 1));
		Assert.equal(2, holder.size());
		Assert.equal(0, pending.size());
	}

	@Test
	public brokenClocksNeverReleaseOrStickAClaim() {
		const { pending, id } = oneDrop();
		claimDrop(pending, id, 2, picker(3), 10);
		Assert.equal(0, releaseStaleClaims(pending, NAN));
		Assert.equal(0, releaseStaleClaims(pending, math.huge));
		// A claim with a broken time is treated as stale, so it cannot hang forever.
		pending[0].claimedAt = NAN;
		Assert.equal(1, releaseStaleClaims(pending, 11));
	}
}

export = PvpDropTests;
