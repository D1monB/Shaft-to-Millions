import { Assert, Test } from "@rbxts/lunit";
import { ProfileData, createDefaultProfileData } from "shared/features/profile";
import { PromoRecord } from "shared/features/promo";
import { RedeemPorts, redeemCode } from "./redeem";

const REWARD: PromoRecord = { money: 500, crystals: 7, maxUses: 10, uses: 1 };

class Harness {
	public data: ProfileData | undefined = createDefaultProfileData();
	public reward: PromoRecord | undefined = REWARD;
	public taken = 0;
	/** Runs while the store "answers". */
	public duringStore: () => void = () => {};

	public readonly ports: RedeemPorts = {
		getData: () => this.data,
		takeUse: () => {
			this.taken += 1;
			this.duringStore();
			return this.reward;
		},
	};
}

class RedeemTests {
	@Test
	public paysOnceAndRemembersTheCode() {
		const h = new Harness();
		Assert.equal("paid", redeemCode("ABC", h.ports).status);
		Assert.equal("already-used", redeemCode("ABC", h.ports).status);
		Assert.equal(500, h.data?.money);
		Assert.equal(7, h.data?.crystals);
		Assert.equal(1, h.taken);
	}

	@Test
	public rejoinWhileTheStoreAnswersIsNotPaidTwice() {
		const h = new Harness();
		const old = h.data;
		let second = "";
		h.duringStore = () => {
			// Leave, join again and redeem the same code before the first call returns.
			h.duringStore = () => {};
			h.data = createDefaultProfileData();
			second = redeemCode("ABC", h.ports).status;
		};
		Assert.equal("session-changed", redeemCode("ABC", h.ports).status);
		Assert.equal("paid", second);
		Assert.equal(500, h.data?.money);
		Assert.equal(0, old?.money);
	}

	@Test
	public codeUsedWhileTheStoreAnswersIsNotPaidAgain() {
		const h = new Harness();
		h.duringStore = () => {
			h.data?.redeemedCodes.push("ABC");
		};
		Assert.equal("already-used", redeemCode("ABC", h.ports).status);
		Assert.equal(0, h.data?.money);
	}

	@Test
	public leavingWhileTheStoreAnswersPaysNothing() {
		const h = new Harness();
		h.duringStore = () => {
			h.data = undefined;
		};
		Assert.equal("session-changed", redeemCode("ABC", h.ports).status);
	}

	@Test
	public unknownCodeAndUnloadedPlayerGetNothing() {
		const h = new Harness();
		h.reward = undefined;
		Assert.equal("invalid", redeemCode("ABC", h.ports).status);
		Assert.equal(0, h.data?.redeemedCodes.size());
		h.data = undefined;
		Assert.equal("not-loaded", redeemCode("ABC", h.ports).status);
	}
}

export = RedeemTests;
