import { Assert, Test } from "@rbxts/lunit";
import { laneCircles } from "./lane";
import { LANE_MAX_CIRCLES } from "./tuning";

const ORIGIN = { x: 0, z: 0 };
const NAN = 0 / 0;

class LaneTests {
	@Test
	public laneRunsFromTheShooterTowardTheTarget() {
		const lane = laneCircles(ORIGIN, { x: 10, z: 0 }, 12, 3);
		Assert.equal(1.5, lane.radius);
		Assert.equal(8, lane.points.size());
		Assert.equal(1.5, lane.points[0].x);
		Assert.equal(12, lane.points[7].x);
		for (const point of lane.points) {
			Assert.true(math.abs(point.z) < 0.0001);
		}
	}

	@Test
	public everyPointOfTheLaneIsCoveredByACircle() {
		const lane = laneCircles(ORIGIN, { x: 3, z: 4 }, 20, 4);
		for (let along = 0.5; along <= 20; along += 0.5) {
			const x = (along * 3) / 5;
			const z = (along * 4) / 5;
			const covered = lane.points.some((p) => math.sqrt((p.x - x) ** 2 + (p.z - z) ** 2) <= lane.radius);
			Assert.true(covered, `gap at ${along}`);
		}
	}

	@Test
	public hugeLengthIsCutShort() {
		Assert.equal(LANE_MAX_CIRCLES, laneCircles(ORIGIN, { x: 1, z: 0 }, 1_000_000, 2).points.size());
	}

	@Test
	public targetOnTheShooterStillGivesALane() {
		const lane = laneCircles(ORIGIN, ORIGIN, 6, 2);
		Assert.true(lane.points.size() > 0);
		Assert.equal(0, lane.points[0].x);
	}

	@Test
	public badNumbersGiveNoLane() {
		const bad = [NAN, math.huge, -math.huge, 0, -3];
		for (const value of bad) {
			Assert.equal(0, laneCircles(ORIGIN, { x: 1, z: 0 }, value, 3).points.size());
			Assert.equal(0, laneCircles(ORIGIN, { x: 1, z: 0 }, 6, value).points.size());
		}
		Assert.equal(0, laneCircles({ x: NAN, z: 0 }, { x: 1, z: 0 }, 6, 3).points.size());
		Assert.equal(0, laneCircles(ORIGIN, { x: 1, z: math.huge }, 6, 3).points.size());
	}
}

export = LaneTests;
