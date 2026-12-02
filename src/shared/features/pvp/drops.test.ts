import { Assert, Test } from "@rbxts/lunit";
import {
	PendingDrop,
	addLoot,
	bankBag,
	claimDrop,
	completeClaim,
	emptyBag,
	expiredDrops,
	isBagEmpty,
	newLootBag,
	returnToOwner,
	settlePending,
	startDrop,
} from ".";
import { LOOT_BAG_MAX_MONEY, MAX_PENDING_DROPS } from "./tuning";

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

class PvpDropTests {
	@Test
	public aDropMovesTheThingFromTheHolderToARecordInOneStep() {
		const holder = ["weapon:a", "bag:b"];
		const pending: PendingDrop[] = [];
		const record = startDrop(holder, pending, "weapon:a", 2, 1, 100);
		Assert.notEqual(undefined, record);
		Assert.equal(1, copies("weapon:a", holder, pending));
		Assert.false(holder.includes("weapon:a"));
	}

	@Test
	public aBadOrAbsentKeyDropsNothing() {
		const holder = ["weapon:a"];
		const pending: PendingDrop[] = [];
		Assert.equal(undefined, startDrop(holder, pending, "weapon:missing", 2, 1, 0));
		Assert.equal(undefined, startDrop(holder, pending, "pet:x", 2, 1, 0));
		Assert.equal(undefined, startDrop(holder, pending, "nonsense", 2, 1, 0));
		Assert.equal(1, holder.size());
		Assert.equal(0, pending.size());
	}

	@Test
	public theSameThingCannotDropTwice() {
		const holder = ["weapon:a", "weapon:a"];
		const pending: PendingDrop[] = [];
		Assert.notEqual(undefined, startDrop(holder, pending, "weapon:a", 2, 1, 0));
		Assert.equal(undefined, startDrop(holder, pending, "weapon:a", 2, 1, 1));
		Assert.equal(1, pending.size());
	}

	@Test
	public theListIsCapped() {
		const holder: string[] = [];
		const pending: PendingDrop[] = [];
		for (let i = 0; i < MAX_PENDING_DROPS + 5; i++) {
			holder.push(`weapon:w${i}`);
			startDrop(holder, pending, `weapon:w${i}`, 2, 1, i);
		}
		Assert.equal(MAX_PENDING_DROPS, pending.size());
	}

	@Test
	public onlyTheFirstPickerGetsTheThing() {
		const owner = ["weapon:a"];
		const pending: PendingDrop[] = [];
		const record = startDrop(owner, pending, "weapon:a", 2, 1, 0);
		Assert.notEqual(undefined, record);
		const id = record === undefined ? 0 : record.id;
		Assert.notEqual(undefined, claimDrop(pending, id, 3));
		Assert.equal(undefined, claimDrop(pending, id, 4));
		// A return while it is claimed gets nothing either.
		Assert.false(returnToOwner(pending, id, owner));
		const picker: string[] = [];
		const trophies: string[] = [];
		Assert.true(completeClaim(pending, id, picker, trophies));
		Assert.equal(1, copies("weapon:a", owner, pending, picker));
		Assert.equal("weapon:a", trophies[0]);
	}

	@Test
	public aCompletedClaimNeedsAClaimFirst() {
		const owner = ["weapon:a"];
		const pending: PendingDrop[] = [];
		const record = startDrop(owner, pending, "weapon:a", 2, 1, 0);
		const id = record === undefined ? 0 : record.id;
		Assert.false(completeClaim(pending, id, [], []));
		Assert.false(completeClaim(pending, 999, [], []));
		Assert.equal(1, pending.size());
	}

	@Test
	public anUnclaimedThingGoesBackExactlyOnce() {
		const owner = ["weapon:a"];
		const pending: PendingDrop[] = [];
		const record = startDrop(owner, pending, "weapon:a", 2, 1, 0);
		const id = record === undefined ? 0 : record.id;
		Assert.equal(0, expiredDrops(pending, 30, 60).size());
		Assert.equal(id, expiredDrops(pending, 60, 60)[0]);
		Assert.true(returnToOwner(pending, id, owner));
		Assert.false(returnToOwner(pending, id, owner));
		Assert.equal(1, copies("weapon:a", owner, pending));
	}

	@Test
	public loginSettlesRecordsWithoutCopying() {
		const owner = ["bag:keep"];
		const pending: PendingDrop[] = [];
		startDrop(owner, pending, "bag:keep", 2, 1, 0);
		owner.push("weapon:x");
		startDrop(owner, pending, "weapon:x", 2, 1, 0);
		// One was picked up before the crash, the other was not.
		claimDrop(pending, pending[0].id, 3);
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
	public brokenLootAmountsAddNothing() {
		const bag = newLootBag();
		for (const bad of [NAN, -50, math.huge, -math.huge, 0.4]) {
			const taken = addLoot(bag, { money: bad, essence: bad, ore: bad });
			Assert.true(isBagEmpty(taken));
		}
		Assert.true(isBagEmpty(bag));
	}
}

export = PvpDropTests;
