import { Assert, Test } from "@rbxts/lunit";
import { PLAYTIME_GIFTS } from "shared/config/shop/gifts";
import { addPlaytime, claimGift, giftMoney, newGiftState, nextGift, repairGifts, rollGiftDay } from "./gifts";
import { PlainTable } from "shared/lib/tables";

const NAN = 0 / 0;

class GiftTests {
	@Test
	public giftsComeInOrderOnlyAfterTheirTime() {
		const state = newGiftState();
		rollGiftDay(state, 86_400 * 100);
		Assert.equal(undefined, claimGift(state, 1));
		addPlaytime(state, 180);
		Assert.equal(200, claimGift(state, 1)?.money);
		Assert.equal(undefined, claimGift(state, 1));
		Assert.equal(2, nextGift(state)?.number);
	}

	@Test
	public rejoiningOrAClockGoingBackGivesNothingAgain() {
		const state = newGiftState();
		rollGiftDay(state, 86_400 * 100);
		addPlaytime(state, 180);
		claimGift(state, 1);
		rollGiftDay(state, 86_400 * 100 + 50);
		rollGiftDay(state, 86_400 * 99);
		rollGiftDay(state, NAN);
		Assert.equal(1, state.claimed);
		rollGiftDay(state, 86_400 * 101);
		Assert.equal(0, state.claimed);
		Assert.equal(0, state.seconds);
	}

	@Test
	public allGiftsRunOutAndBadInputIsIgnored() {
		const state = newGiftState();
		addPlaytime(state, NAN);
		addPlaytime(state, -100);
		Assert.equal(0, state.seconds);
		addPlaytime(state, 1_000_000);
		for (let i = 0; i < PLAYTIME_GIFTS.size(); i++) {
			Assert.true(claimGift(state, 1) !== undefined);
		}
		Assert.equal(undefined, claimGift(state, 1));
		Assert.equal(undefined, nextGift(state));
		Assert.equal(200, giftMoney(PLAYTIME_GIFTS[0], NAN));
		Assert.equal(800, giftMoney(PLAYTIME_GIFTS[0], 2));
	}

	@Test
	public repairFixesBrokenSaves() {
		const data: PlainTable = { gifts: { day: -1, seconds: NAN, claimed: 99 } };
		const repairs: string[] = [];
		repairGifts(data, repairs);
		const gifts = data.gifts as PlainTable;
		Assert.equal(0, gifts.day);
		Assert.equal(0, gifts.seconds);
		Assert.equal(PLAYTIME_GIFTS.size(), gifts.claimed);
	}
}

export = GiftTests;
