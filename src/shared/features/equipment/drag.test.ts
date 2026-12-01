import { Assert, Test } from "@rbxts/lunit";
import { DragSource, isInside, resolveDrop } from "./drag";

const SPARE_HELMET: DragSource = { slot: "helmet", worn: false, removable: true, fromLoadout: false };
const WORN_HELMET: DragSource = { slot: "helmet", worn: true, removable: true, fromLoadout: true };
const WORN_BAG: DragSource = { slot: "bag", worn: true, removable: false, fromLoadout: true };

class DragTest {
	@Test
	public aSpareThingGoesOnlyIntoItsOwnSlot() {
		Assert.equal(resolveDrop(SPARE_HELMET, { kind: "slot", slot: "helmet" }), "equip");
		Assert.equal(resolveDrop(SPARE_HELMET, { kind: "slot", slot: "legs" }), "wrong-slot");
		Assert.equal(
			resolveDrop({ worn: false, removable: false, fromLoadout: false }, { kind: "slot", slot: "bag" }),
			"wrong-slot",
		);
	}

	@Test
	public draggingBackTakesOffOnlyWhatCanComeOff() {
		Assert.equal(resolveDrop(WORN_HELMET, { kind: "backpack" }), "unequip");
		Assert.equal(resolveDrop(WORN_BAG, { kind: "backpack" }), "cannot-remove");
	}

	@Test
	public everythingElseDoesNothing() {
		Assert.equal(resolveDrop(WORN_HELMET, { kind: "slot", slot: "helmet" }), "nothing");
		Assert.equal(resolveDrop(WORN_HELMET, { kind: "none" }), "nothing");
		Assert.equal(resolveDrop(SPARE_HELMET, { kind: "backpack" }), "nothing");
		// A worn square of the backpack moved inside the backpack stays on.
		Assert.equal(
			resolveDrop({ slot: "helmet", worn: true, removable: true, fromLoadout: false }, { kind: "backpack" }),
			"nothing",
		);
	}

	@Test
	public pointsOutsideAndBrokenPointsAreNotInside() {
		const rect = { x: 10, y: 20, width: 30, height: 40 };
		Assert.true(isInside(rect, 10, 60));
		Assert.false(isInside(rect, 9, 30));
		Assert.false(isInside(rect, 20, 61));
		Assert.false(isInside(rect, 0 / 0, 30));
	}
}

export = DragTest;
