import { Assert, Test } from "@rbxts/lunit";
import { ENEMIES, EnemyId } from "shared/config/combat/enemies";
import { ORE_IDS, ORES } from "shared/config/world/ores";
import { MAX_COUNTER } from "shared/lib/repair";
import { FIRST_LEVEL_XP, LEVEL_XP_STEP, MAX_PLAYER_LEVEL } from "../tuning";
import { addXp, levelOfXp, xpForEnemy, xpForOre } from "./xp";

const NOT_NUMBER = 0 / 0;

class PlayerXpTest {
	@Test
	public startsAtLevelOne() {
		const state = levelOfXp(0);
		Assert.equal(state.level, 1);
		Assert.equal(state.into, 0);
		Assert.equal(state.need, FIRST_LEVEL_XP);
	}

	@Test
	public reachesTheNextLevelExactlyAtItsPrice() {
		Assert.equal(levelOfXp(FIRST_LEVEL_XP - 1).level, 1);
		const second = levelOfXp(FIRST_LEVEL_XP);
		Assert.equal(second.level, 2);
		Assert.equal(second.into, 0);
		Assert.equal(second.need, FIRST_LEVEL_XP + LEVEL_XP_STEP);
	}

	@Test
	public stopsAtTheHighestLevel() {
		const top = levelOfXp(MAX_COUNTER);
		Assert.equal(top.level, MAX_PLAYER_LEVEL);
		Assert.equal(top.need, undefined);
	}

	@Test
	public treatsBrokenTotalsAsZero() {
		for (const bad of [-5, NOT_NUMBER, math.huge, -math.huge]) {
			Assert.equal(levelOfXp(bad).level, 1);
			Assert.equal(levelOfXp(bad).into, 0);
		}
	}

	@Test
	public reportsALevelOnlyWhenOneIsReached() {
		Assert.equal(addXp(0, 1).reached, undefined);
		Assert.equal(addXp(FIRST_LEVEL_XP - 1, 1).reached, 2);
	}

	@Test
	public neverLosesExperienceToABadGain() {
		for (const bad of [-100, NOT_NUMBER, math.huge]) {
			Assert.equal(addXp(250, bad).xp, 250);
		}
		Assert.equal(addXp(MAX_COUNTER, 10).xp, MAX_COUNTER);
	}

	@Test
	public everyEnemyIsWorthFarMoreThanAPieceOfAnyOre() {
		let bestOre = 0;
		for (const id of ORE_IDS) {
			bestOre = math.max(bestOre, ORES[id].xp);
		}
		for (const [kind] of pairs(ENEMIES)) {
			Assert.true(ENEMIES[kind as EnemyId].xp > bestOre);
		}
	}

	@Test
	public paysForOreAndEnemies() {
		Assert.equal(xpForOre("copper", 5), 5 * ORES.copper.xp);
		Assert.equal(xpForOre("copper", -3), 0);
		Assert.equal(xpForEnemy("crawler"), ENEMIES.crawler.xp);
		Assert.true(xpForEnemy("crawler", "golden") > ENEMIES.crawler.xp);
	}
}

export = PlayerXpTest;
