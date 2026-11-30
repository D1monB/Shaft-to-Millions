import { Assert, Test } from "@rbxts/lunit";
import { snapshotHasPurchase } from "./saved-snapshot";

class SavedSnapshotTests {
	@Test
	public staleSaveWithoutTheReceiptIsNotConfirmed() {
		Assert.false(snapshotHasPurchase({ purchaseIds: [] }, "p1"));
		Assert.false(snapshotHasPurchase({ purchaseIds: ["p0"] }, "p1"));
		Assert.true(snapshotHasPurchase({ purchaseIds: ["p0", "p1"] }, "p1"));
	}

	@Test
	public brokenSnapshotsCountAsNotSaved() {
		Assert.false(snapshotHasPurchase(undefined, "p1"));
		Assert.false(snapshotHasPurchase("p1", "p1"));
		Assert.false(snapshotHasPurchase({}, "p1"));
		Assert.false(snapshotHasPurchase({ purchaseIds: "p1" }, "p1"));
	}
}

export = SavedSnapshotTests;
