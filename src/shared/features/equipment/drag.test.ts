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

	@Test
	public everyEdgeAndCornerIsInside() {
		const rect = { x: 10, y: 20, width: 30, height: 40 };
		Assert.true(isInside(rect, 10, 20));
		Assert.true(isInside(rect, 40, 20));
		Assert.true(isInside(rect, 40, 60));
		Assert.true(isInside(rect, 25, 20));
		Assert.true(isInside(rect, 25, 60));
		Assert.true(isInside(rect, 10, 40));
		Assert.true(isInside(rect, 40, 40));
		Assert.false(isInside(rect, 41, 40));
		Assert.false(isInside(rect, 25, 19));
	}

	@Test
	public aBrokenYOrBothBrokenCoordinatesAreNotInside() {
		const rect = { x: 10, y: 20, width: 30, height: 40 };
		Assert.false(isInside(rect, 25, 0 / 0));
		Assert.false(isInside(rect, 0 / 0, 0 / 0));
	}

	@Test
	public aRectWithAnyBrokenFieldHoldsNothing() {
		const rect = { x: 10, y: 20, width: 30, height: 40 };
		Assert.false(isInside({ ...rect, x: 0 / 0 }, 25, 40));
		Assert.false(isInside({ ...rect, y: 0 / 0 }, 25, 40));
		Assert.false(isInside({ ...rect, width: 0 / 0 }, 25, 40));
		Assert.false(isInside({ ...rect, height: 0 / 0 }, 25, 40));
	}

	@Test
	public infinitePointsAreOutsideAFiniteRect() {
		const rect = { x: 10, y: 20, width: 30, height: 40 };
		Assert.false(isInside(rect, math.huge, 40));
		Assert.false(isInside(rect, -math.huge, 40));
		Assert.false(isInside(rect, 25, math.huge));
		Assert.false(isInside(rect, 25, -math.huge));
	}

	@Test
	public anInfiniteSizeReachesOnlyForwardFromTheCorner() {
		const rect = { x: 10, y: 20, width: math.huge, height: math.huge };
		Assert.true(isInside(rect, 1000000, 1000000));
		Assert.true(isInside(rect, math.huge, math.huge));
		Assert.false(isInside(rect, 9, 40));
		Assert.false(isInside(rect, 25, 19));
	}

	@Test
	public aRectStretchedFromMinusInfinityHoldsNothing() {
		// -huge + huge is NaN, so the far edge cannot be compared with anything.
		const rect = { x: 10, y: 20, width: 30, height: 40 };
		Assert.false(isInside({ ...rect, x: -math.huge, width: math.huge }, 25, 40));
		Assert.false(isInside({ ...rect, y: -math.huge, height: math.huge }, 25, 40));
	}

	@Test
	public negativeCoordinatesWorkLikeAnyOther() {
		const rect = { x: -50, y: -60, width: 30, height: 40 };
		Assert.true(isInside(rect, -35, -40));
		Assert.true(isInside(rect, -50, -60));
		Assert.true(isInside(rect, -20, -20));
		Assert.false(isInside(rect, -51, -40));
		Assert.false(isInside(rect, -19, -40));
		Assert.false(isInside(rect, -35, -61));
		Assert.false(isInside(rect, -35, -19));
		Assert.false(isInside(rect, 35, 40));
	}

	@Test
	public aNegativeSizeHoldsNothing() {
		const rect = { x: 10, y: 20, width: 30, height: 40 };
		// Points between the corner and the "far" edge: the rect is not flipped.
		Assert.false(isInside({ ...rect, width: -30 }, 0, 40));
		Assert.false(isInside({ ...rect, width: -30 }, 10, 40));
		Assert.false(isInside({ ...rect, height: -40 }, 25, 0));
		Assert.false(isInside({ ...rect, height: -40 }, 25, 20));
	}

	@Test
	public aZeroSizeRectHoldsOnlyItsCorner() {
		const rect = { x: 10, y: 20, width: 0, height: 0 };
		Assert.true(isInside(rect, 10, 20));
		Assert.false(isInside(rect, 11, 20));
		Assert.false(isInside(rect, 10, 21));
	}

	@Test
	public aWornThingWithNoSlotFitsNoSlot() {
		const source: DragSource = { worn: true, removable: true, fromLoadout: true };
		Assert.equal(resolveDrop(source, { kind: "slot", slot: "helmet" }), "wrong-slot");
		Assert.equal(resolveDrop(source, { kind: "slot", slot: "pickaxeAura" }), "wrong-slot");
	}
}

export = DragTest;
