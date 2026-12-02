import { Assert, Test } from "@rbxts/lunit";
import { ARENA, BLESSINGS, BLESSING_IDS } from "shared/config/combat/arena";
import { ENEMIES } from "shared/config/combat/enemies";
import {
	REMOVED_WEAPON_IDS,
	SKILLS,
	STARTER_WEAPON,
	WEAPONS,
	WEAPON_CLASSES,
	WEAPON_CLASS_IDS,
} from "shared/config/combat/weapons";
import { addStyleHit, newActionState, newStyleState, styleRank, tryAttack, tryDodge, trySkill } from "./fight/actions";
import {
	ForgeWallet,
	checkForge,
	equipWeapon,
	equippedWeapon,
	forgeWeapon,
	newCombatData,
	nextWeapon,
} from "./weapons/armory";
import { repairCombat } from "./weapons/armory";
import {
	addBlessing,
	bonusesOf,
	elementLifesteal,
	masteryLevel,
	masteryToNext,
	offerBlessings,
	rollDamage,
} from "./fight/bonuses";
import { NATURE_LIFESTEAL } from "./tuning";
import { selectTargets } from "./fight/targeting";
import {
	buildWave,
	canProgress,
	checkpointWave,
	modifierAt,
	offersBlessing,
	tookPart,
	waveReward,
} from "./arena/waves";
import { checkTemper, temperCost, temperOf, temperWeapon } from "./weapons/armory";
import { ARENA_MODIFIERS } from "shared/config/combat/arena";
import { PlainTable } from "shared/lib/tables";

const HERE = { x: 0, z: 0 };
const STILL = { x: 0, z: 0 };
const NAN = 0 / 0;

function at(target: string, x: number, z: number) {
	return { target, position: { x, z }, radius: 1 };
}

function wallet(): ForgeWallet {
	const combat = newCombatData();
	combat.essence = 100;
	combat.bestWave = 1;
	return { money: 1_000, bag: { copper: 30 }, combat };
}

class CombatTests {
	@Test
	public configHoldsTogether() {
		const ids = new Set<string>();
		for (const weapon of WEAPONS) {
			Assert.false(ids.has(weapon.id));
			ids.add(weapon.id);
			Assert.true(weapon.damage > 0);
		}
		Assert.true(ids.has(STARTER_WEAPON));
		for (const classId of WEAPON_CLASS_IDS) {
			Assert.true(WEAPONS.some((weapon) => weapon.class === classId));
			for (const skillId of WEAPON_CLASSES[classId].skills) {
				Assert.true(SKILLS[skillId] !== undefined);
			}
		}
	}

	@Test
	public everyBossWarnsLongerThanADodge() {
		for (const [, enemy] of pairs(ENEMIES)) {
			Assert.true(enemy.windupSeconds > 0.6);
			Assert.true(enemy.speed < 16);
		}
	}

	@Test
	public aimsAtNearestAndKeepsTheCone() {
		const picked = selectTargets(HERE, STILL, [at("behind", 0, -8), at("front", 0, 4), at("side", 1, 6)], {
			reach: 10,
			arcDegrees: 90,
			maxTargets: 5,
		});
		Assert.deepEqual(["front", "side"], picked);
	}

	@Test
	public walkingTowardAnEnemyAimsAtIt() {
		const picked = selectTargets(HERE, { x: 0, z: -1 }, [at("front", 0, 4), at("behind", 0, -6)], {
			reach: 10,
			arcDegrees: 90,
			maxTargets: 1,
		});
		Assert.deepEqual(["behind"], picked);
	}

	@Test
	public ignoresFarAndBrokenTargets() {
		const shape = { reach: 10, arcDegrees: 360, maxTargets: 2 };
		Assert.equal(0, selectTargets(HERE, STILL, [at("far", 40, 0), at("nan", NAN, 0)], shape).size());
		Assert.equal(2, selectTargets(HERE, STILL, [at("a", 1, 0), at("b", 2, 0), at("c", 0, 3)], shape).size());
	}

	@Test
	public attacksRespectCooldownAndSpamNeverSpeedsThemUp() {
		const state = newActionState();
		let hits = 0;
		// A cheater sends 100 times a second for 10 seconds with a 1 s swing.
		for (let tick = 0; tick < 1_000; tick++) {
			if (tryAttack(state, 100 + tick / 100, 1, 3) !== undefined) {
				hits++;
			}
		}
		Assert.true(hits <= 11);
	}

	@Test
	public comboCountsAndResets() {
		const state = newActionState();
		Assert.equal(1, tryAttack(state, 10, 0.5, 3));
		Assert.equal(2, tryAttack(state, 10.5, 0.5, 3));
		Assert.equal(3, tryAttack(state, 11, 0.5, 3));
		Assert.equal(1, tryAttack(state, 11.5, 0.5, 3));
		Assert.equal(1, tryAttack(state, 20, 0.5, 3));
	}

	@Test
	public skillsAndDodgeHaveCooldowns() {
		const state = newActionState();
		Assert.true(trySkill(state, 0, 10, 8));
		Assert.false(trySkill(state, 0, 12, 8));
		Assert.true(trySkill(state, 1, 12, 8));
		Assert.true(tryDodge(state, 10));
		Assert.false(tryDodge(state, 11));
	}

	@Test
	public styleRankGrowsAndExpires() {
		const style = newStyleState();
		for (let i = 0; i < 14; i++) {
			addStyleHit(style, 10 + i);
		}
		Assert.equal("B", styleRank(style.hits).rank);
		addStyleHit(style, 100);
		Assert.equal(1, style.hits);
		Assert.equal(14, style.best);
	}

	@Test
	public blessingsOfferDifferentOnesAndStopAtTheCap() {
		const offer = offerBlessings({}, () => 0.99);
		Assert.equal(ARENA.blessingChoices, offer.size());
		Assert.false(offer[0] === offer[1]);
		const full: { [key: string]: number } = {};
		for (const id of BLESSING_IDS) {
			full[id] = BLESSINGS[id].maxStacks;
		}
		Assert.equal(0, offerBlessings(full, () => 0).size());
		addBlessing(full, "power");
		Assert.equal(BLESSINGS.power.maxStacks, full.power);
	}

	@Test
	public damageAddsMasteryAndBlessings() {
		const weapon = WEAPONS[0];
		const plain = rollDamage(weapon, WEAPON_CLASSES.sword, 1, 0, bonusesOf({}), 0.99);
		const strong = rollDamage(weapon, WEAPON_CLASSES.sword, 1, 10, bonusesOf({ power: 1 }), 0.99);
		Assert.equal(12, plain.amount);
		Assert.equal(18, strong.amount);
		Assert.true(rollDamage(weapon, WEAPON_CLASSES.sword, 1, 0, bonusesOf({}), 0).crit);
	}

	@Test
	public masteryLevels() {
		Assert.equal(0, masteryLevel(0));
		Assert.equal(1, masteryLevel(10));
		Assert.equal(10, masteryLevel(1_000_000));
		Assert.equal(0, masteryLevel(NAN));
		Assert.equal(undefined, masteryToNext(1_000_000));
	}

	@Test
	public wavesStaySmallEnoughAndBrokenInputIsSafe() {
		Assert.equal(3, buildWave(1, 1, () => 0.99).size());
		for (let wave = 1; wave <= 60; wave++) {
			Assert.true(buildWave(wave, 6, () => 0).size() <= ARENA.maxEnemies);
		}
		Assert.true(buildWave(NAN, 99, () => 0.99).size() > 0);
		Assert.equal("golem", buildWave(5, 1, () => 0.99)[0].enemy);
		Assert.equal("crystal_tyrant", buildWave(10, 1, () => 0.99)[0].enemy);
	}

	@Test
	public rewardGrowsThenCaps() {
		Assert.equal(18, waveReward(1, 1, 0, 0));
		Assert.equal(waveReward(ARENA.rewardCapWave, 1, 0, 0), waveReward(90, 1, 0, 0));
		Assert.equal(27, waveReward(1, 1.5, 0, 0));
	}

	@Test
	public checkpointAndBlessingWaves() {
		Assert.equal(1, checkpointWave(0));
		Assert.equal(1, checkpointWave(4));
		Assert.equal(6, checkpointWave(7));
		// The last wave is a boss: a run never starts on it, or its reward could be taken again and again.
		Assert.equal(96, checkpointWave(100));
		Assert.equal(96, checkpointWave(math.huge));
		Assert.equal(1, checkpointWave(NAN));
		Assert.true(offersBlessing(1));
		Assert.false(offersBlessing(2));
	}

	@Test
	public aStrongFriendCannotCarryANewAccount() {
		Assert.true(canProgress(1, 0));
		Assert.true(canProgress(5, 0));
		Assert.false(canProgress(6, 0));
		Assert.false(canProgress(30, 4));
		Assert.false(canProgress(NAN, 4));
	}

	@Test
	public takingPartNeedsHitsOrRealDamage() {
		Assert.true(tookPart(3, 0, 1_000));
		Assert.true(tookPart(1, 100, 1_000));
		Assert.false(tookPart(1, 99, 1_000));
		Assert.false(tookPart(0, 0, 0));
		Assert.false(tookPart(0, NAN, 1_000));
	}

	@Test
	public forgingPaysOnceAndOnlyWhenAffordable() {
		const data = wallet();
		Assert.equal("ok", forgeWeapon(data, "daggers_chisel"));
		Assert.equal(850, data.money);
		Assert.equal(15, data.bag.copper);
		Assert.equal(96, data.combat.essence);
		Assert.equal("daggers_chisel", data.combat.equipped);
		Assert.equal("owned", forgeWeapon(data, "daggers_chisel"));
		Assert.equal(850, data.money);
	}

	@Test
	public forgingRefusesWithoutChangingAnything() {
		const data = wallet();
		Assert.equal("wave", forgeWeapon(data, "daggers_shardwhisper"));
		Assert.equal("unknown", forgeWeapon(data, "nope"));
		Assert.equal("owned", checkForge(data, STARTER_WEAPON));
		data.money = 10;
		Assert.equal("money", forgeWeapon(data, "daggers_chisel"));
		data.money = 1_000;
		data.bag.copper = 1;
		Assert.equal("ore", forgeWeapon(data, "daggers_chisel"));
		Assert.equal(1_000, data.money);
		Assert.equal(100, data.combat.essence);
	}

	@Test
	public equipOnlyOwnedAndNextWeaponFollowsForgeOrder() {
		const combat = newCombatData();
		Assert.false(equipWeapon(combat, "sword_worldseam"));
		Assert.equal("daggers_chisel", nextWeapon(combat)?.id);
		combat.equipped = "from_the_future";
		Assert.equal(STARTER_WEAPON, equippedWeapon(combat).id);
	}

	@Test
	public temperingCostsMoreEachLevelAndStopsAtTheTop() {
		const data = wallet();
		data.money = 1_000_000;
		data.combat.essence = 1_000;
		let lastPrice = 0;
		for (let level = 1; level <= 5; level++) {
			const price = temperCost(data.combat, STARTER_WEAPON);
			Assert.true((price?.money ?? 0) > lastPrice);
			lastPrice = price?.money ?? 0;
			Assert.equal("ok", temperWeapon(data, STARTER_WEAPON));
			Assert.equal(level, temperOf(data.combat, STARTER_WEAPON));
		}
		Assert.equal("maxed", temperWeapon(data, STARTER_WEAPON));
		Assert.equal("unknown", temperWeapon(data, "sword_worldseam"));
		Assert.equal("unknown", temperWeapon(data, "nope"));
	}

	@Test
	public temperingRefusesWithoutPaying() {
		const data = wallet();
		data.combat.essence = 1;
		Assert.equal("essence", temperWeapon(data, STARTER_WEAPON));
		data.combat.essence = 100;
		data.money = 5;
		Assert.equal("money", checkTemper(data, STARTER_WEAPON));
		Assert.equal(100, data.combat.essence);
		Assert.equal(0, temperOf(data.combat, STARTER_WEAPON));
	}

	@Test
	public everyDayHasAnArenaRuleEvenForBrokenTime() {
		Assert.equal(ARENA_MODIFIERS[0].id, modifierAt(NAN).id);
		Assert.equal(ARENA_MODIFIERS[0].id, modifierAt(-5).id);
		Assert.false(modifierAt(86_400).id === modifierAt(2 * 86_400).id);
		Assert.equal(modifierAt(86_400).id, modifierAt(86_400 + 86_399).id);
	}

	@Test
	public repairFixesBrokenSavesAndKeepsUnknownWeapons() {
		const data: PlainTable = {
			combat: { weapons: [5, "x_new", "x_new"], equipped: 7, essence: NAN, bestWave: 999 },
		};
		const repairs: string[] = [];
		repairCombat(data, repairs);
		const combat = data.combat as PlainTable;
		Assert.deepEqual(["x_new", STARTER_WEAPON], combat.weapons as string[]);
		Assert.equal(STARTER_WEAPON, combat.equipped);
		Assert.equal(0, combat.essence);
		Assert.equal(ARENA.maxWave, combat.bestWave);
		const again: string[] = [];
		repairCombat(data, again);
		Assert.equal(0, again.size());
	}

	@Test
	public oldDesignSaveLosesRemovedWeaponsAndClassesButKeepsTheRest() {
		const data: PlainTable = {
			combat: {
				weapons: ["sword_rusty", "hammer_miner", "scythe_void", "x_new"],
				equipped: "hammer_miner",
				temper: { hammer_miner: 3, scythe_void: 2 },
				mastery: { hammer: 5, sword: 4, staff: 1 },
				essence: 50,
				bestWave: 3,
			},
		};
		const repairs: string[] = [];
		repairCombat(data, repairs);
		const combat = data.combat as PlainTable;
		Assert.deepEqual(["scythe_void", "x_new", STARTER_WEAPON], combat.weapons as string[]);
		Assert.equal(STARTER_WEAPON, combat.equipped);
		Assert.equal(undefined, (combat.temper as PlainTable).hammer_miner);
		Assert.equal(2, (combat.temper as PlainTable).scythe_void);
		Assert.equal(undefined, (combat.mastery as PlainTable).hammer);
		Assert.equal(undefined, (combat.mastery as PlainTable).staff);
		Assert.equal(4, (combat.mastery as PlainTable).sword);
		Assert.equal(50, combat.essence);
		const again: string[] = [];
		repairCombat(data, again);
		Assert.equal(0, again.size());
	}

	@Test
	public wavesAreMadeOfWorldMobsAndNeverRepeatOneBody() {
		const seen = new Set<string>();
		for (let wave = 1; wave <= 40; wave++) {
			for (const spawn of buildWave(wave, 1, () => 0.9)) {
				const def = ENEMIES[spawn.enemy];
				Assert.true(def.boss || def.world === "mines", `wave ${wave}: ${spawn.enemy}`);
				Assert.true(spawn.health > 0 && spawn.damage > 0);
				seen.add(spawn.enemy);
			}
		}
		Assert.true(seen.size() >= 10, `only ${seen.size()} kinds`);
		// Same input, same wave.
		Assert.deepEqual(
			buildWave(7, 2, () => 0.9).map((spawn) => spawn.enemy),
			buildWave(7, 2, () => 0.9).map((spawn) => spawn.enemy),
		);
	}

	@Test
	public onlyNatureHeals() {
		Assert.equal(NATURE_LIFESTEAL, elementLifesteal("nature"));
		Assert.true(NATURE_LIFESTEAL > 0 && NATURE_LIFESTEAL < 0.2);
		for (const element of ["none", "crystal", "fire", "frost", "storm"] as const) {
			Assert.equal(0, elementLifesteal(element));
		}
		// Bad input (a save or a config typo) heals nothing.
		Assert.equal(0, elementLifesteal("bogus" as never));
	}

	@Test
	public removedIdsAreNotCurrentWeapons() {
		for (const weapon of WEAPONS) {
			Assert.false(REMOVED_WEAPON_IDS.has(weapon.id), weapon.id);
		}
	}
}

export = CombatTests;
