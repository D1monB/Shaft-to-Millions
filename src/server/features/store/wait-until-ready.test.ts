import { Assert, Test } from "@rbxts/lunit";
import { WaitPorts, waitUntilReady } from "./receipt";

class Clock {
	public time = 0;
	public present = true;
	public readonly ports: WaitPorts = {
		isPresent: () => this.present,
		now: () => this.time,
		sleep: () => {
			this.time += 1;
		},
	};
}

class WaitUntilReadyTests {
	@Test
	public waitsForALoadingPlayer() {
		const clock = new Clock();
		Assert.true(waitUntilReady(() => clock.time >= 3, clock.ports, 30));
		Assert.equal(3, clock.time);
	}

	@Test
	public givesUpAfterTheTimeoutOrWhenThePlayerLeaves() {
		const clock = new Clock();
		Assert.false(waitUntilReady(() => false, clock.ports, 5));
		Assert.equal(5, clock.time);
		clock.present = false;
		Assert.false(waitUntilReady(() => false, clock.ports, 5));
		Assert.equal(5, clock.time);
	}
}

export = WaitUntilReadyTests;
