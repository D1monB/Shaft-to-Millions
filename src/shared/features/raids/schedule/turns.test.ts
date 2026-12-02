import { Assert, Test } from "@rbxts/lunit";
import { RAID_RULES } from "shared/config/goals/raids";
import { floorHolder, newFloorTurns, takeFloor, waitForFloor } from "./turns";

const all = () => true;

class FloorTurnTests {
	@Test
	public anEmptyLineLetsAnyoneStart() {
		Assert.undefined(floorHolder(newFloorTurns(), 0, all));
	}

	@Test
	public theFloorIsHeldInRefusalOrderAndPassesOn() {
		const turns = newFloorTurns();
		waitForFloor(turns, 3);
		waitForFloor(turns, 3);
		waitForFloor(turns, 7);
		Assert.equal(3, floorHolder(turns, 10, all));
		waitForFloor(turns, 3);
		Assert.equal(3, floorHolder(turns, 10 + RAID_RULES.claimSeconds - 1, all));
		Assert.equal(7, floorHolder(turns, 10 + RAID_RULES.claimSeconds, all));
		Assert.undefined(floorHolder(turns, 10 + 2 * RAID_RULES.claimSeconds, all));
	}

	@Test
	public goneAndStartedPartiesDoNotHoldTheFloor() {
		const turns = newFloorTurns();
		waitForFloor(turns, 1);
		waitForFloor(turns, 2);
		Assert.equal(
			2,
			floorHolder(turns, 0, (party) => party !== 1),
		);
		takeFloor(turns, 2);
		Assert.undefined(floorHolder(turns, 1, all));
		waitForFloor(turns, 5);
		takeFloor(turns, 5);
		Assert.undefined(floorHolder(turns, 2, all));
	}
}

export = FloorTurnTests;
