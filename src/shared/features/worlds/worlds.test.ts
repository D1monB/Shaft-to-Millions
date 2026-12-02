import { Assert, Test } from "@rbxts/lunit";
import { PICKAXES } from "shared/config/gear/pickaxes";
import { WORLDS } from "shared/config/world/worlds";
import { WorldSnapshot, checkWorld, checkZone, nextWorldGoal, worldOfMaterial, zonesForOldLayer } from "./worlds";

const NAN = 0 / 0;

function snapshot(change: Partial<WorldSnapshot> = {}): WorldSnapshot {
	return { money: 0, totalEarned: 0, miningPower: 1, openedWorlds: [], openedZones: [], ...change };
}

class WorldTests {
	@Test
	public sevenWorldsOfThreeZonesWithUniqueIdsAndRisingGates() {
		Assert.equal(7, WORLDS.size());
		const seen = new Set<string>();
		let earned = -1;
		let power = 0;
		for (const world of WORLDS) {
			Assert.true(world.earnedGate > earned);
			earned = world.earnedGate;
			world.zones.forEach((zone, index) => {
				Assert.equal(`${world.id}_${index + 1}`, zone.id);
				Assert.true(zone.miningPower >= power);
				power = zone.miningPower;
			});
			for (const creature of [...world.enemies, world.miniBoss, world.boss]) {
				Assert.false(seen.has(creature.id));
				seen.add(creature.id);
			}
		}
	}

	@Test
	public noZoneAsksForAPickaxeTheGameDoesNotHave() {
		let strongest = 0;
		PICKAXES.forEach((pickaxe) => (strongest = math.max(strongest, pickaxe.power)));
		for (const world of WORLDS) {
			for (const zone of world.zones) {
				Assert.true(zone.miningPower <= strongest);
			}
		}
	}

	@Test
	public aWorldNeedsThePreviousOneEarningsAndMoney() {
		Assert.equal("open", checkWorld(snapshot(), "mines"));
		Assert.equal("earned", checkWorld(snapshot({ money: 1e12 }), "caverns"));
		Assert.equal("power", checkWorld(snapshot({ totalEarned: 12_000, money: 1e12 }), "caverns"));
		Assert.equal("money", checkWorld(snapshot({ totalEarned: 12_000, miningPower: 2 }), "caverns"));
		Assert.equal("ok", checkWorld(snapshot({ totalEarned: 12_000, money: 4_000, miningPower: 2 }), "caverns"));
		Assert.equal("previous", checkWorld(snapshot({ totalEarned: 1e12, money: 1e12 }), "depths"));
		Assert.equal("unknown", checkWorld(snapshot(), "moon"));
		Assert.equal("earned", checkWorld(snapshot({ totalEarned: NAN, money: 1e12 }), "caverns"));
	}

	@Test
	public zonesOpenInOrderByPowerThenMoney() {
		Assert.equal("open", checkZone(snapshot(), "mines_1"));
		Assert.equal("money", checkZone(snapshot(), "mines_2"));
		Assert.equal("previous", checkZone(snapshot({ money: 1e9, miningPower: 99 }), "mines_3"));
		const second = snapshot({ money: 1e9, openedZones: ["mines_2"] });
		Assert.equal("power", checkZone(second, "mines_3"));
		Assert.equal("money", checkZone(snapshot({ money: NAN }), "mines_2"));
		Assert.equal("previous", checkZone(snapshot(), "caverns_1"));
	}

	@Test
	public thereIsAlwaysOneNextGoalUntilEverythingIsOpen() {
		Assert.equal("mines_2", nextWorldGoal(snapshot({ money: 150 }))?.id);
		Assert.equal(0.5, nextWorldGoal(snapshot({ money: 150 }))?.progress);
		const mines = snapshot({ openedZones: ["mines_2", "mines_3"] });
		Assert.equal("caverns", nextWorldGoal(mines)?.id);
		const all = snapshot({
			openedWorlds: WORLDS.map((world) => world.id as string),
			openedZones: [...WORLDS.map((world) => world.zones[1].id), ...WORLDS.map((world) => world.zones[2].id)],
		});
		Assert.equal(undefined, nextWorldGoal(all));
	}

	@Test
	public oldPlayersKeepWhatTheyReached() {
		Assert.deepEqual(["mines_1", "mines_2"], zonesForOldLayer(1).zones);
		Assert.deepEqual(["mines", "caverns"], zonesForOldLayer(5).worlds);
		Assert.deepEqual(["mines_1", "mines_2"], zonesForOldLayer(NAN).zones);
		Assert.equal(5, zonesForOldLayer(99).zones.size());
		Assert.equal("caverns", worldOfMaterial("amethyst")?.id);
		Assert.equal(undefined, worldOfMaterial("cheese"));
	}
}

export = WorldTests;
