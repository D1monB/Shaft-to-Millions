import { Assert, Test } from "@rbxts/lunit";
import { WORLD_EVENTS } from "shared/config/goals/world-events";
import { WORLDS } from "shared/config/world/worlds";
import { worldEventBonuses, worldEventClock } from "./world-events";

/** The value a test knows is there; fails the test loudly if it is not. */
function must<T>(value: T | undefined): T {
	Assert.true(value !== undefined);
	return value as T;
}

class WorldEventTests {
	@Test
	public everyWorldHasAnEventThatComesBack() {
		for (const world of WORLDS) {
			const event = must(WORLD_EVENTS.find((candidate) => candidate.world === world.id));
			const start = event.offsetMinutes * 60 + event.everyMinutes * 60 * 1000;
			Assert.true(must(worldEventClock(world.id, start)).active);
			Assert.false(must(worldEventClock(world.id, start + event.durationMinutes * 60)).active);
			Assert.true(must(worldEventClock(world.id, start + event.everyMinutes * 60)).active);
		}
	}

	@Test
	public countdownsAndBonuses() {
		const clock = must(worldEventClock("mines", 1_800 * 10 + 60));
		Assert.equal(240, clock.seconds);
		Assert.equal(1_500, must(worldEventClock("mines", 1_800 * 10 + 300)).seconds);
		Assert.equal(1.5, worldEventBonuses("mines", 1_800 * 10).ore);
		Assert.equal(1, worldEventBonuses("mines", 1_800 * 10 + 400).ore);
	}

	@Test
	public brokenTimeAndUnknownWorldsAreSafe() {
		Assert.equal(undefined, worldEventClock("moon", 100));
		Assert.true(must(worldEventClock("core", 0 / 0)).seconds > 0);
		Assert.true(must(worldEventClock("core", math.huge)).seconds > 0);
		Assert.true(must(worldEventClock("core", 1)).seconds > 0);
	}
}

export = WorldEventTests;
