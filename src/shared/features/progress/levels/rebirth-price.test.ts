import { Assert, Test } from "@rbxts/lunit";
import { MAX_REBIRTHS } from "shared/config/goals/retention";
import { MAX_COUNTER } from "shared/lib/repair";
import { boardLayer } from "shared/features/leaderboard";
import { canRespawnAt } from "shared/features/layers";
import { canRebirth, rebirthPrice } from "./rebirth";

class RebirthPriceTests {
	@Test
	public everyRebirthCanBePaidWithTheMoneyCap() {
		for (let count = 0; count < MAX_REBIRTHS; count++) {
			Assert.true(canRebirth(count, MAX_COUNTER), `rebirth ${count + 1}`);
		}
		Assert.undefined(rebirthPrice(MAX_REBIRTHS));
	}

	@Test
	public giftedLayersDoNotCountOnTheBoard() {
		Assert.equal(2, boardLayer(5, 2));
		Assert.equal(5, boardLayer(5, 0));
	}

	@Test
	public aClosedCampIsNoSpawn() {
		Assert.false(canRespawnAt(5, 1));
		Assert.true(canRespawnAt(2, 2));
		Assert.false(canRespawnAt(undefined, 5));
	}
}

export = RebirthPriceTests;
