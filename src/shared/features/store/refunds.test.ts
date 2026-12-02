import { Assert, Test } from "@rbxts/lunit";
import { CRYSTAL_PORTION_SECONDS } from "shared/config/shop/boosters";
import { REFUND_CRYSTALS_PER_PORTION, REFUND_MONEY_PER_MINUTE, STORE_PRODUCTS } from "shared/config/shop/store";
import { packLayer } from "./store";

/** The least a Robux buys when spent on packs of this kind. */
function packRate(kind: "crystals" | "money"): number {
	let rate = math.huge;
	for (const product of STORE_PRODUCTS) {
		if (product.grant.kind === kind) {
			rate = math.min(rate, product.grant.amount / product.robuxPrice);
		}
	}
	return rate;
}

class RefundTests {
	@Test
	public aFullyRefundedBoostIsNeverBetterThanThePacks() {
		for (const product of STORE_PRODUCTS) {
			const grant = product.grant;
			if (grant.kind !== "boost") {
				continue;
			}
			const seconds = grant.seconds * grant.boosters.size();
			const crystals = (seconds / CRYSTAL_PORTION_SECONDS) * REFUND_CRYSTALS_PER_PORTION;
			const money = (seconds / 60) * REFUND_MONEY_PER_MINUTE;
			Assert.true(crystals / product.robuxPrice <= packRate("crystals"), product.id);
			Assert.true(money / product.robuxPrice <= packRate("money"), product.id);
		}
	}

	@Test
	public aRebirthDoesNotShrinkPacks() {
		Assert.equal(5, packLayer({ deepestLayer: 1, peakLayer: 5 }));
		Assert.equal(3, packLayer({ deepestLayer: 3, peakLayer: 0 }));
	}
}

export = RefundTests;
