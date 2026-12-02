import { Assert, Test } from "@rbxts/lunit";
import { ENEMIES } from "shared/config/combat/enemies";
import { splitHealths } from "./split";
import { FIRE_SECONDS, FIRE_TICK_SECONDS, FIRE_TICK_SHARE, MAX_SPLIT_PIECES } from "../tuning";

const NAN = 0 / 0;

class SplitTests {
	@Test
	public aMobLeavesSmallerPieces() {
		const pieces = splitHealths({ count: 2, healthShare: 0.3 }, 100);
		Assert.deepEqual([30, 30], pieces);
	}

	@Test
	public aPieceHasAtLeastOneHealthAndTheCountIsCapped() {
		Assert.deepEqual([1, 1], splitHealths({ count: 2, healthShare: 0.001 }, 10));
		Assert.equal(MAX_SPLIT_PIECES, splitHealths({ count: 500, healthShare: 0.2 }, 100).size());
		// A share above 1 never makes pieces stronger than the parent.
		Assert.equal(100, splitHealths({ count: 1, healthShare: 9 }, 100)[0]);
	}

	@Test
	public badNumbersLeaveNothing() {
		const bad = [NAN, math.huge, -math.huge, 0, -5];
		for (const value of bad) {
			Assert.equal(0, splitHealths({ count: 2, healthShare: 0.3 }, value).size());
			Assert.equal(0, splitHealths({ count: value, healthShare: 0.3 }, 100).size());
			Assert.equal(0, splitHealths({ count: 2, healthShare: value }, 100).size());
		}
		Assert.equal(0, splitHealths({ count: 0.5, healthShare: 0.3 }, 100).size());
	}

	@Test
	public everySplitterInTheConfigIsSane() {
		for (const [id, def] of pairs(ENEMIES)) {
			if (def.split !== undefined) {
				const pieces = splitHealths(def.split, def.health);
				Assert.true(pieces.size() > 0, id);
				Assert.true(def.split.healthShare < 1, `${id}: pieces must be weaker than the parent`);
			}
		}
	}

	@Test
	public fireNumbersAreSane() {
		Assert.true(FIRE_SECONDS > 0 && FIRE_TICK_SECONDS > 0 && FIRE_TICK_SECONDS < FIRE_SECONDS);
		// Standing in the fire for its whole life must not cost more than about one bomb.
		Assert.true((FIRE_SECONDS / FIRE_TICK_SECONDS) * FIRE_TICK_SHARE <= 1);
	}
}

export = SplitTests;
