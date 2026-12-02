import { Assert, Test } from "@rbxts/lunit";
import { KIT_MAX_RISK, newKit, newKitState, ownedPart, parseRiskKey, repairKit, repairKits, riskKey, setRisk } from ".";
import type { Owned } from ".";

const NAN = 0 / 0;

function pvpKit() {
	const kit = newKit();
	kit.weapon = "sword_pickiron";
	kit.pickaxe = "pickaxe_iron";
	kit.bag = "bag_big";
	kit.shoes = "shoes_fast";
	kit.armor = ["a1", "a2"];
	kit.items = ["p1"];
	return kit;
}

class KitTests {
	@Test
	public aNewKitIsEmptyForEveryPlace() {
		const state = newKitState();
		for (const place of ["mine", "arena", "pvp"] as const) {
			Assert.equal(0, state[place].armor.size() + state[place].items.size() + state[place].risk.size());
			Assert.equal(undefined, state[place].weapon);
		}
	}

	@Test
	public anOldSaveWithoutKitsGetsEmptyOnes() {
		const state = repairKits(undefined);
		Assert.equal(0, state.pvp.risk.size());
		Assert.equal(0, repairKits("junk").mine.armor.size());
		Assert.equal(0, repairKits(5).arena.items.size());
	}

	@Test
	public repairKeepsAValidKitAndDropsBrokenParts() {
		const kit = repairKit(
			{
				weapon: "sword_pickiron",
				pickaxe: 5,
				bag: "",
				shoes: "x".rep(100),
				armor: ["a1", "a1", 7, "a2", undefined, "", NAN],
				items: ["p1", {}, "p2"],
				risk: [],
			},
			"pvp",
		);
		Assert.equal("sword_pickiron", kit.weapon);
		Assert.equal(undefined, kit.pickaxe);
		Assert.equal(undefined, kit.bag);
		Assert.equal(undefined, kit.shoes);
		Assert.deepEqual(["a1", "a2"], kit.armor);
		Assert.deepEqual(["p1", "p2"], kit.items);
	}

	@Test
	public repairCapsTheListsAndTheRisk() {
		const many: string[] = [];
		for (let i = 0; i < 500; i++) {
			many.push(`a${i}`);
		}
		const kit = repairKit({ weapon: "w", armor: many, items: many, risk: many.map((id) => `armor:${id}`) }, "pvp");
		Assert.true(kit.armor.size() <= 12 && kit.items.size() <= 12);
		Assert.equal(KIT_MAX_RISK, kit.risk.size());
	}

	@Test
	public onlyThePvpKitCanCarryARisk() {
		const raw = { weapon: "sword_pickiron", risk: ["weapon:sword_pickiron"] };
		Assert.equal(1, repairKit(raw, "pvp").risk.size());
		Assert.equal(0, repairKit(raw, "mine").risk.size());
		Assert.equal(0, repairKit(raw, "arena").risk.size());
	}

	@Test
	public aRiskMustNameSomethingInTheKit() {
		const kit = repairKit(
			{ weapon: "sword_pickiron", risk: ["weapon:other", "weapon:sword_pickiron", "armor:a9"] },
			"pvp",
		);
		Assert.deepEqual(["weapon:sword_pickiron"], kit.risk);
	}

	@Test
	public riskKeysParseAndRefuseGarbage() {
		Assert.equal("weapon", parseRiskKey("weapon:sword_x")?.kind);
		Assert.equal("sword_x", parseRiskKey("weapon:sword_x")?.id);
		Assert.equal("a12", parseRiskKey(riskKey("armor", "a12"))?.id);
		for (const bad of [
			"",
			"weapon",
			"weapon:",
			":x",
			"pet:p1",
			"aura:a1",
			"weapon:" + "x".rep(100),
			5,
			undefined,
			{},
		]) {
			Assert.equal(undefined, parseRiskKey(bad));
		}
	}

	@Test
	public setRiskObeysTheRules() {
		const kit = pvpKit();
		Assert.equal("ok", setRisk(kit, "pvp", "weapon:sword_pickiron", true));
		Assert.equal("ok", setRisk(kit, "pvp", "weapon:sword_pickiron", true));
		Assert.equal(1, kit.risk.size());
		Assert.equal("ok", setRisk(kit, "pvp", "armor:a1", true));
		Assert.equal("ok", setRisk(kit, "pvp", "bag:bag_big", true));
		Assert.equal("too-many", setRisk(kit, "pvp", "shoes:shoes_fast", true));
		Assert.equal(KIT_MAX_RISK, kit.risk.size());
		Assert.equal("ok", setRisk(kit, "pvp", "armor:a1", false));
		Assert.equal("ok", setRisk(kit, "pvp", "shoes:shoes_fast", true));
		Assert.equal("not-in-kit", setRisk(kit, "pvp", "pickaxe:other", true));
		Assert.equal("not-in-kit", setRisk(kit, "pvp", "armor:a99", true));
		Assert.equal("not-pvp", setRisk(kit, "mine", "weapon:sword_pickiron", true));
		Assert.equal("bad-key", setRisk(kit, "pvp", "pet:p1", true));
		Assert.equal("bad-key", setRisk(kit, "pvp", 5, true));
	}

	@Test
	public petsAndAurasCanNeverBeAtRisk() {
		const kit = pvpKit();
		Assert.equal("bad-key", setRisk(kit, "pvp", "item:p1", true));
		Assert.equal("bad-key", setRisk(kit, "pvp", "pet:p1", true));
		Assert.equal(0, repairKit({ items: ["p1"], risk: ["item:p1", "pet:p1"] }, "pvp").risk.size());
	}

	@Test
	public ownedPartDropsWhatThePlayerNoLongerHas() {
		const kit = pvpKit();
		setRisk(kit, "pvp", "weapon:sword_pickiron", true);
		setRisk(kit, "pvp", "armor:a2", true);
		const owned: Owned = {
			weapons: new Set(["sword_pickiron"]),
			gear: new Set(["pickaxe_iron"]),
			armorUids: new Set(["a1"]),
			itemUids: new Set<string>(),
		};
		const cut = ownedPart(kit, owned);
		Assert.equal("sword_pickiron", cut.weapon);
		Assert.equal("pickaxe_iron", cut.pickaxe);
		Assert.equal(undefined, cut.bag);
		Assert.equal(undefined, cut.shoes);
		Assert.deepEqual(["a1"], cut.armor);
		Assert.equal(0, cut.items.size());
		// The sold armor piece is no longer at risk; the weapon still is.
		Assert.deepEqual(["weapon:sword_pickiron"], cut.risk);
		// The input kit is not changed.
		Assert.equal(2, kit.armor.size());
	}
}

export = KitTests;
