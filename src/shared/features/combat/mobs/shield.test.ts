import { Assert, Test } from "@rbxts/lunit";
import type { ShieldDef } from "shared/config/combat/enemies";
import { dashEnd, shieldHit } from "./shield";

const FRONT: ShieldDef = { arcDegrees: 120, reduction: 0.75 };
const SHELL: ShieldDef = { arcDegrees: 360, reduction: 0.5, breakHits: 3 };
const ME = { x: 0, z: 0 };
const FACING_X = { x: 1, z: 0 };
const NAN = 0 / 0;

class ShieldTests {
	@Test
	public frontalShieldBlocksOnlyFromTheFront() {
		Assert.equal(0.25, shieldHit(FRONT, FACING_X, ME, { x: 10, z: 0 }, 0, false).factor);
		Assert.equal(0.25, shieldHit(FRONT, FACING_X, ME, { x: 10, z: 8 }, 0, false).factor);
		Assert.equal(1, shieldHit(FRONT, FACING_X, ME, { x: 0, z: 10 }, 0, false).factor);
		Assert.equal(1, shieldHit(FRONT, FACING_X, ME, { x: -10, z: 0 }, 0, false).factor);
	}

	@Test
	public shellBlocksFromAnywhereThenBreaks() {
		let hits = 0;
		for (let i = 0; i < 3; i++) {
			const result = shieldHit(SHELL, FACING_X, ME, { x: -5, z: 3 }, hits, false);
			Assert.equal(0.5, result.factor);
			hits = result.hits;
		}
		Assert.equal(3, hits);
		Assert.equal(1, shieldHit(SHELL, FACING_X, ME, { x: 5, z: 0 }, hits, false).factor);
	}

	@Test
	public aSkillBreaksTheShellAtOnce() {
		const result = shieldHit(SHELL, FACING_X, ME, { x: 5, z: 0 }, 0, true);
		Assert.equal(0.5, result.factor);
		Assert.equal(3, result.hits);
		Assert.equal(1, shieldHit(SHELL, FACING_X, ME, { x: 5, z: 0 }, result.hits, false).factor);
	}

	@Test
	public badNumbersNeverGiveAFreeBlock() {
		Assert.equal(1, shieldHit(FRONT, FACING_X, ME, { x: NAN, z: 0 }, 0, false).factor);
		Assert.equal(1, shieldHit(FRONT, { x: NAN, z: 0 }, ME, { x: 5, z: 0 }, 0, false).factor);
		Assert.equal(1, shieldHit(FRONT, { x: 0, z: 0 }, ME, { x: 5, z: 0 }, 0, false).factor);
		Assert.equal(1, shieldHit(FRONT, FACING_X, ME, ME, 0, false).factor);
		// A silly reduction is capped, so a hit always does something.
		Assert.true(shieldHit({ arcDegrees: 360, reduction: 5 }, FACING_X, ME, { x: 5, z: 0 }, 0, false).factor > 0);
	}

	@Test
	public dashStaysInsideTheArena() {
		const arena = { center: ME, radius: 20 };
		const finish = dashEnd(ME, { x: 10, z: 0 }, 15, arena);
		Assert.equal(15, finish.x);
		Assert.equal(0, finish.z);
		Assert.equal(20, dashEnd(ME, { x: 10, z: 0 }, 500, arena).x);
		Assert.equal(0, dashEnd(ME, ME, 10, arena).x);
		Assert.equal(0, dashEnd(ME, { x: NAN, z: 1 }, 10, arena).x);
		Assert.equal(0, dashEnd(ME, { x: 10, z: 0 }, math.huge, arena).x);
	}
}

export = ShieldTests;
