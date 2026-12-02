import { Assert, Test } from "@rbxts/lunit";
import { ARENA } from "shared/config/combat/arena";
import { RAIDS, RAID_ROOMS, RAID_TIERS } from "shared/config/goals/raids";
import { newRaidSave } from "../save";
import { raidForTier, raidShares, recordTierWin, tierAt, tierUnlocked } from "./tiers";

const NAN = 0 / 0;

class RaidTierTests {
	@Test
	public eachTierIsHarderPaysMoreAndHasNoBossRoom() {
		for (let i = 0; i < RAID_TIERS.size(); i++) {
			const tier = RAID_TIERS[i];
			for (const room of RAID_ROOMS) {
				Assert.true((room.wave + tier.waveOffset) % ARENA.bossEveryWaves !== 0, `${tier.id} ${room.kind}`);
			}
			if (i > 0) {
				const before = RAID_TIERS[i - 1];
				Assert.true(tier.healthFactor > before.healthFactor);
				Assert.true(raidForTier(RAIDS[0], tier).tokens > raidForTier(RAIDS[0], before).tokens);
			}
		}
	}

	@Test
	public badTierNumbersAreRefused() {
		for (const bad of [-1, 0.5, 3, NAN, math.huge, "0", undefined]) {
			Assert.undefined(tierAt(bad));
		}
		Assert.false(tierUnlocked(3, 3));
		Assert.false(tierUnlocked(0, 1));
		Assert.true(tierUnlocked(0, 0));
	}

	@Test
	public aWinOpensOnlyTheNextTierAndKeepsTheBestTime() {
		const save = newRaidSave();
		Assert.false(recordTierWin(save, 2, 50));
		Assert.equal(0, save.cleared);
		Assert.true(recordTierWin(save, 0, 90.9));
		Assert.equal(1, save.cleared);
		Assert.equal(90, save.best.normal);
		Assert.false(recordTierWin(save, 0, 120));
		Assert.true(recordTierWin(save, 0, 60));
		Assert.equal(1, save.cleared);
		for (const bad of [NAN, 0, -5, math.huge]) {
			Assert.false(recordTierWin(save, 0, bad));
		}
		Assert.equal(60, save.best.normal);
	}

	@Test
	public sharesAreSortedAndBounded() {
		const damage = new Map<number, number>([
			[1, 100],
			[2, 5_000],
			[3, -4],
		]);
		const shares = raidShares(damage, 1_000);
		Assert.equal(2, shares[0].userId);
		Assert.equal(1, shares[0].share);
		Assert.equal(0.1, shares[1].share);
		Assert.equal(0, shares[2].share);
		Assert.equal(0, raidShares(damage, 0)[0].share);
	}
}

export = RaidTierTests;
