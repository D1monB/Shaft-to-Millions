import { Assert, Test } from "@rbxts/lunit";
import {
	BEACON_REDUCTION,
	MAX_RELIC_LEVEL,
	RELICS,
	RELIC_IDS,
	SECOND_WIND_HEALTH,
	THUNDER_EVERY,
} from "shared/config/combat/relics";
import {
	RelicState,
	activeRelic,
	applyBuyRelic,
	beaconReduction,
	chooseRelic,
	newRelicState,
	nextRelicPrice,
	relicLevel,
	repairRelics,
	secondWind,
	thunderDamage,
	tryBuyRelic,
} from "./relics";

function owning(id: string, level = 1): RelicState {
	return { levels: { [id]: level }, active: id };
}

class RelicTests {
	@Test
	public everyRelicHasARisingPriceForEachLevel() {
		for (const id of RELIC_IDS) {
			const prices = RELICS[id].prices;
			Assert.equal(MAX_RELIC_LEVEL, prices.size());
			for (let i = 1; i < prices.size(); i++) {
				Assert.true(prices[i] > prices[i - 1], id);
			}
		}
		Assert.equal(MAX_RELIC_LEVEL, SECOND_WIND_HEALTH.size());
		Assert.equal(MAX_RELIC_LEVEL, THUNDER_EVERY.size());
		Assert.equal(MAX_RELIC_LEVEL, BEACON_REDUCTION.size());
	}

	@Test
	public buyingGoesLevelByLevelAndStopsAtTheTop() {
		const state = newRelicState();
		let tokens = 10_000;
		for (let level = 1; level <= MAX_RELIC_LEVEL; level++) {
			const purchase = tryBuyRelic(state, tokens, "second_wind");
			Assert.true(purchase.ok);
			if (purchase.ok) {
				tokens = purchase.tokens;
				applyBuyRelic(state, purchase);
			}
			Assert.equal(level, relicLevel(state, "second_wind"));
		}
		Assert.undefined(nextRelicPrice(state, "second_wind"));
		Assert.false(tryBuyRelic(state, tokens, "second_wind").ok);
	}

	@Test
	public theSamePurchaseCannotBeAppliedTwice() {
		const state = newRelicState();
		const purchase = tryBuyRelic(state, 10_000, "thunder_echo");
		applyBuyRelic(state, purchase);
		applyBuyRelic(state, purchase);
		Assert.equal(1, relicLevel(state, "thunder_echo"));
	}

	@Test
	public badTokensAndUnknownIdsBuyNothing() {
		const state = newRelicState();
		for (const tokens of [0 / 0, -1, -math.huge, math.huge, 0]) {
			Assert.false(tryBuyRelic(state, tokens, "second_wind").ok, `tokens ${tokens}`);
		}
		for (const id of [undefined, 5, "", "SECOND_WIND", "nope", {}]) {
			Assert.false(tryBuyRelic(state, 10_000, id).ok);
		}
	}

	@Test
	public onlyAnOwnedRelicCanBeChosenAndNeverInAFight() {
		const state = owning("second_wind");
		Assert.false(chooseRelic(state, "party_beacon", false));
		state.levels.party_beacon = 1;
		Assert.false(chooseRelic(state, "party_beacon", true));
		Assert.equal("second_wind", activeRelic(state)?.id);
		Assert.true(chooseRelic(state, "party_beacon", false));
		Assert.equal("party_beacon", activeRelic(state)?.id);
		Assert.true(chooseRelic(state, undefined, false));
		Assert.undefined(activeRelic(state));
	}

	@Test
	public secondWindSavesOnceAndOnlyItself() {
		const relic = activeRelic(owning("second_wind", 2));
		Assert.equal(SECOND_WIND_HEALTH[1], secondWind(relic, false));
		Assert.undefined(secondWind(relic, true));
		Assert.undefined(secondWind(activeRelic(owning("thunder_echo")), false));
		Assert.undefined(secondWind(undefined, false));
	}

	@Test
	public thunderJumpsOnEveryNthHit() {
		const relic = activeRelic(owning("thunder_echo", 3));
		const every = THUNDER_EVERY[2];
		Assert.equal(0, thunderDamage(relic, every - 1, 100));
		Assert.equal(60, thunderDamage(relic, every, 100));
		Assert.equal(60, thunderDamage(relic, every * 4, 100));
		for (const bad of [0 / 0, -5, 0, math.huge]) {
			Assert.equal(0, thunderDamage(relic, every, bad));
		}
		Assert.equal(0, thunderDamage(relic, 0, 100));
	}

	@Test
	public beaconsDoNotAddUp() {
		const weak = activeRelic(owning("party_beacon", 1));
		const strong = activeRelic(owning("party_beacon", 3));
		Assert.equal(BEACON_REDUCTION[2], beaconReduction([weak, strong, strong, undefined]));
		Assert.equal(0, beaconReduction([activeRelic(owning("second_wind", 3))]));
		Assert.equal(0, beaconReduction([]));
	}

	@Test
	public brokenSavesAreRepaired() {
		for (const junk of [undefined, 5, "x", true]) {
			Assert.undefined(activeRelic(repairRelics(junk)));
		}
		const repaired = repairRelics({
			levels: { second_wind: 99, thunder_echo: 0 / 0, party_beacon: -2, future_relic: 2 },
			active: "thunder_echo",
		});
		Assert.equal(MAX_RELIC_LEVEL, relicLevel(repaired, "second_wind"));
		Assert.equal(0, relicLevel(repaired, "thunder_echo"));
		Assert.undefined(repaired.active);
		// A relic this server does not know stays in the save.
		Assert.equal(2, repaired.levels.future_relic);
	}
}

export = RelicTests;
