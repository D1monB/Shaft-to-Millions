import { Assert, Test } from "@rbxts/lunit";
import { newArmorState } from "shared/features/armor";
import { newCombatData } from "shared/features/combat";
import { newEquipped } from "shared/features/equipment";
import { createStarterGear } from "shared/features/upgrades";
import { KitSubject, applyKit, captureKit, ownedOf, saveKit } from "./apply";
import { newKit, setRisk } from "./kits";

function subject(): KitSubject {
	const gear = createStarterGear();
	gear.owned.push("pickaxe_copper", "pickaxe_iron", "bag_leather");
	const armor = newArmorState();
	armor.items.push(
		{ uid: "a1", id: "miner_helmet", rarity: "common" },
		{ uid: "a2", id: "iron_chest", rarity: "common" },
	);
	armor.items.push({ uid: "a3", id: "miner_helmet", rarity: "rare" });
	const combat = newCombatData();
	combat.weapons.push("daggers_chisel");
	return {
		gear,
		combat,
		armor,
		inventory: [
			{ uid: "i1", item: "pet_mole" },
			{ uid: "i2", item: "aura_breeze" },
		],
		equipped: newEquipped(),
	};
}

class KitApplyTests {
	@Test
	public captureNamesWhatIsWornNow() {
		const player = subject();
		player.armor.equipped.helmet = "a1";
		player.equipped.speedAura = "i2";
		player.equipped.pets.push("i1");
		const kit = captureKit(player);
		Assert.equal(player.combat.equipped, kit.weapon);
		Assert.equal(player.gear.equipped.pickaxe, kit.pickaxe);
		Assert.deepEqual(["a1"], kit.armor);
		Assert.true(kit.items.includes("i1") && kit.items.includes("i2"));
		Assert.equal(0, kit.risk.size());
	}

	@Test
	public savingKeepsARiskOnlyWhileTheThingIsStillInTheKit() {
		const player = subject();
		player.armor.equipped.helmet = "a1";
		const old = newKit();
		old.weapon = player.combat.equipped;
		old.armor = ["a1"];
		setRisk(old, "pvp", "armor:a1", true);
		setRisk(old, "pvp", `weapon:${player.combat.equipped}`, true);
		player.armor.equipped.helmet = "a3";
		const saved = saveKit(player, "pvp", old);
		Assert.deepEqual([`weapon:${player.combat.equipped}`], saved.risk);
		// A new kit never invents a risk by itself.
		Assert.equal(0, saveKit(player, "pvp", newKit()).risk.size());
		// Only the PvP kit may keep one.
		Assert.equal(0, saveKit(player, "mine", old).risk.size());
	}

	@Test
	public applyPutsTheKitOnAndNothingIsCreated() {
		const player = subject();
		const owned = ownedOf(player);
		const kit = newKit();
		kit.weapon = "daggers_chisel";
		kit.pickaxe = "pickaxe_iron";
		kit.armor = ["a2", "a1"];
		kit.items = ["i1", "i2"];
		const report = applyKit(player, kit);
		Assert.equal("daggers_chisel", player.combat.equipped);
		Assert.equal("pickaxe_iron", player.gear.equipped.pickaxe);
		Assert.equal("a1", player.armor.equipped.helmet);
		Assert.equal("a2", player.armor.equipped.chest);
		Assert.equal("i2", player.equipped.speedAura);
		Assert.deepEqual(["i1"], player.equipped.pets);
		Assert.equal(0, report.missing);
		// Owning is unchanged: nothing gained, nothing lost.
		Assert.equal(owned.weapons.size(), ownedOf(player).weapons.size());
		Assert.equal(3, player.armor.items.size());
		Assert.equal(2, player.inventory.size());
		Assert.equal(6, player.gear.owned.size());
	}

	@Test
	public anEmptyKitChangesNothing() {
		const player = subject();
		player.armor.equipped.helmet = "a1";
		player.equipped.pets.push("i1");
		const report = applyKit(player, newKit());
		Assert.equal(0, report.changed);
		Assert.equal("a1", player.armor.equipped.helmet);
		Assert.deepEqual(["i1"], player.equipped.pets);
	}

	@Test
	public thingsThePlayerNoLongerOwnsAreSkipped() {
		const player = subject();
		const kit = newKit();
		kit.weapon = "sword_nope";
		kit.pickaxe = "pickaxe_iron";
		kit.bag = "bag_sack";
		kit.armor = ["a1", "a77"];
		kit.items = ["i9"];
		const report = applyKit(player, kit);
		Assert.equal("pickaxe_iron", player.gear.equipped.pickaxe);
		Assert.equal("a1", player.armor.equipped.helmet);
		Assert.equal(3, report.missing);
		Assert.equal(0, player.equipped.pets.size());
	}

	@Test
	public armorOutsideTheKitIsTakenOff() {
		const player = subject();
		player.armor.equipped.helmet = "a3";
		player.armor.equipped.chest = "a2";
		const kit = newKit();
		kit.armor = ["a1"];
		applyKit(player, kit);
		Assert.equal("a1", player.armor.equipped.helmet);
		Assert.equal(undefined, player.armor.equipped.chest);
	}

	@Test
	public applyingTwiceChangesNothingTheSecondTime() {
		const player = subject();
		const kit = newKit();
		kit.weapon = "daggers_chisel";
		kit.pickaxe = "pickaxe_copper";
		kit.armor = ["a1"];
		applyKit(player, kit);
		const again = applyKit(player, kit);
		Assert.equal(0, again.missing);
		Assert.equal("daggers_chisel", player.combat.equipped);
		Assert.equal("a1", player.armor.equipped.helmet);
		Assert.equal(0, again.changed);
	}
}

export = KitApplyTests;
