import { Assert, Test } from "@rbxts/lunit";
import { ENEMIES } from "shared/config/combat/enemies";
import type { BuffDef } from "shared/config/combat/enemies";
import { buffFactor, orbitSpot } from "./aura";

const BUFF: BuffDef = { radius: 14, damageBonus: 0.3, species: "skeleton" };
const ME = { x: 0, z: 0 };
const NAN = 0 / 0;

class AuraTests {
	@Test
	public aBufferInReachRaisesDamageOnce() {
		Assert.equal(1.3, buffFactor(BUFF, ME, [{ x: 10, z: 0 }]));
		Assert.equal(
			1.3,
			buffFactor(BUFF, ME, [
				{ x: 10, z: 0 },
				{ x: 0, z: 5 },
				{ x: 3, z: 3 },
			]),
		);
	}

	@Test
	public aFarBufferDoesNothing() {
		Assert.equal(1, buffFactor(BUFF, ME, [{ x: 15, z: 0 }]));
		Assert.equal(1, buffFactor(BUFF, ME, []));
	}

	@Test
	public badNumbersGiveNoBonus() {
		Assert.equal(1, buffFactor(BUFF, { x: NAN, z: 0 }, [{ x: 1, z: 0 }]));
		Assert.equal(1, buffFactor(BUFF, ME, [{ x: NAN, z: 0 }]));
		Assert.equal(1, buffFactor({ ...BUFF, radius: NAN }, ME, [{ x: 1, z: 0 }]));
		Assert.equal(1, buffFactor({ ...BUFF, radius: -3 }, ME, [{ x: 0, z: 0 }]));
		// A silly bonus is capped at +100 %.
		Assert.equal(2, buffFactor({ ...BUFF, damageBonus: 50 }, ME, [{ x: 1, z: 0 }]));
		Assert.equal(1, buffFactor({ ...BUFF, damageBonus: -2 }, ME, [{ x: 1, z: 0 }]));
	}

	@Test
	public everyBufferInTheConfigNamesWhoItBuffs() {
		let found = 0;
		for (const [id, def] of pairs(ENEMIES)) {
			if (def.traits?.includes("buffer") === true) {
				found++;
				Assert.true(def.buff !== undefined, `${id}: buffer without a buff`);
				Assert.true((def.buff?.damageBonus ?? 0) > 0 && (def.buff?.damageBonus ?? 0) <= 0.6, `${id}: bonus`);
			}
		}
		Assert.true(found > 0);
	}

	@Test
	public aFlyerCirclesAtAFixedDistance() {
		const center = { x: 5, z: -3 };
		for (let now = 0; now < 10; now += 0.7) {
			const spot = orbitSpot(center, 8, 1, now, 0.9);
			Assert.true(math.abs(math.sqrt((spot.x - center.x) ** 2 + (spot.z - center.z) ** 2) - 8) < 0.0001);
		}
		Assert.true(orbitSpot(center, 8, 0, 0, 1).x !== orbitSpot(center, 8, 0, 1, 1).x);
	}

	@Test
	public badOrbitInputStaysAtTheCenter() {
		const center = { x: 5, z: -3 };
		Assert.equal(5, orbitSpot(center, NAN, 0, 0, 1).x);
		Assert.equal(5, orbitSpot(center, 8, 0, math.huge, 1).x);
		Assert.equal(5, orbitSpot(center, -8, 0, 0, 1).x);
	}
}

export = AuraTests;
