import { Assert, Test } from "@rbxts/lunit";
import { ARMOR_SLOTS } from "shared/config/gear/armor";
import { armorSellValue, findArmorPiece, newArmorState, receiveArmor, sellArmor } from "./armor";
import { buyFromMarket, isOfferSold, marketRotationAt, marketSecondsLeft, marketStock } from "./market";
import { ARMOR_LIMIT, MARKET_OFFERS, MARKET_SECONDS } from "./tuning";

const NOW = 1_000_000;
const RICH = { money: 1_000_000_000, bestWave: 100 };

class ArmorMarketTest {
	@Test
	public theSameTimeAlwaysGivesTheSameStock() {
		const first = marketStock(NOW);
		const again = marketStock(NOW);
		Assert.equal(first.size(), MARKET_OFFERS);
		first.forEach((offer, index) => {
			Assert.equal(offer.id, again[index].id);
			Assert.equal(offer.rarity, again[index].rarity);
			Assert.equal(offer.price, again[index].price);
		});
	}

	@Test
	public stocksDifferAndOfferEverySlotButNeverALegendary() {
		const seen = new Set<string>();
		for (let rotation = NOW; rotation < NOW + 200; rotation++) {
			const stock = marketStock(rotation);
			let key = "";
			const slots = new Set<string>();
			for (const offer of stock) {
				key += `${offer.id}:${offer.rarity};`;
				Assert.true(offer.rarity !== "legendary");
				slots.add(findArmorPiece(offer.id)?.slot ?? "");
				// Buying to sell back must always lose money.
				Assert.true(offer.price > armorSellValue(offer));
			}
			Assert.equal(slots.size(), ARMOR_SLOTS.size());
			seen.add(key);
		}
		Assert.true(seen.size() > 150);
	}

	@Test
	public theStockTurnsOverOnTime() {
		Assert.equal(marketRotationAt(MARKET_SECONDS - 1), 0);
		Assert.equal(marketRotationAt(MARKET_SECONDS), 1);
		Assert.equal(marketSecondsLeft(MARKET_SECONDS), MARKET_SECONDS);
		Assert.equal(marketSecondsLeft(MARKET_SECONDS * 2 - 5), 5);
		for (const bad of [0 / 0, -10, math.huge]) {
			Assert.equal(marketRotationAt(bad), 0);
		}
	}

	@Test
	public anOfferIsSoldOncePerStock() {
		const state = newArmorState();
		const result = buyFromMarket(state, RICH, NOW, NOW, 0);
		Assert.true(result.ok);
		Assert.true(isOfferSold(state, NOW, 0));
		const again = buyFromMarket(state, RICH, NOW, NOW, 0);
		Assert.true(!again.ok && again.reason === "sold");
		Assert.equal(state.items.size(), 1);
		// Selling the piece does not put the offer back.
		sellArmor(state, "a1");
		Assert.false(buyFromMarket(state, RICH, NOW, NOW, 0).ok);
		// A new stock starts clean.
		Assert.true(buyFromMarket(state, RICH, NOW + 1, NOW + 1, 0).ok);
		Assert.equal(state.marketBought.size(), 1);
	}

	@Test
	public anOlderStockNeverOpensAgain() {
		const state = newArmorState();
		Assert.true(buyFromMarket(state, RICH, NOW + 1, NOW + 1, 0).ok);
		const back = buyFromMarket(state, RICH, NOW, NOW, 1);
		Assert.true(!back.ok && back.reason === "stale");
		Assert.equal(state.marketBought.size(), 1);
	}

	@Test
	public refusalsChangeNothing() {
		const state = newArmorState();
		const reason = (money: number, bestWave: number, seen: number, index: number) => {
			const result = buyFromMarket(state, { money, bestWave }, seen, NOW, index);
			return result.ok ? "ok" : result.reason;
		};
		Assert.equal(reason(RICH.money, 100, NOW - 1, 0), "stale");
		for (const bad of [-1, MARKET_OFFERS, 0.5, 0 / 0, math.huge]) {
			Assert.equal(reason(RICH.money, 100, NOW, bad), "unknown");
		}
		Assert.equal(reason(0, 100, NOW, 0), "not-enough-money");
		Assert.equal(reason(0 / 0, 100, NOW, 0), "not-enough-money");
		Assert.equal(state.items.size(), 0);
		Assert.equal(state.marketBought.size(), 0);
	}

	@Test
	public betterSetsNeedAnArenaRecord() {
		let checked = false;
		for (let rotation = NOW; rotation < NOW + 50 && !checked; rotation++) {
			marketStock(rotation).forEach((offer, index) => {
				if (offer.needWave > 0 && !checked) {
					checked = true;
					const state = newArmorState();
					const buyer = { money: RICH.money, bestWave: offer.needWave - 1 };
					const result = buyFromMarket(state, buyer, rotation, rotation, index);
					Assert.true(!result.ok && result.reason === "locked");
				}
			});
		}
		Assert.true(checked);
	}

	@Test
	public aFullBackpackRefusesThePurchase() {
		const state = newArmorState();
		for (let i = 0; i < ARMOR_LIMIT; i++) {
			receiveArmor(state, { id: "miner_helmet", rarity: "common" });
		}
		const result = buyFromMarket(state, RICH, NOW, NOW, 0);
		Assert.true(!result.ok && result.reason === "full");
		Assert.equal(state.marketBought.size(), 0);
	}
}

export = ArmorMarketTest;
