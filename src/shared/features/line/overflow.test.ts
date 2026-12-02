import { Assert, Test } from "@rbxts/lunit";
import { LINE_BASE_SPEED, LINE_MACHINES, MACHINE_BUFFER, OVERFLOW_SILO_SHARE } from "shared/config/world/line";
import { LineState, advanceLine, advanceOffline, applyBuyLineMachine, hopperCapacity, newLineState } from "./line";

const VALUE = () => 10;
const NO_DOUBLE = () => 0.999;
/** Ore per second that arrives: more than any line can take, which is where the trap was. */
const PLENTY = 3;

/** A player in the game who tops the silo up every second, for ten minutes. */
function earnedWithPlentyOfOre(machines: number, sellOverflow: boolean): number {
	const line = newLineState();
	for (let i = 0; i < machines; i++) {
		applyBuyLineMachine(line);
	}
	let money = 0;
	for (let second = 0; second < 600; second++) {
		for (let n = 0; n < PLENTY && line.intake.size() < hopperCapacity(line); n++) {
			line.intake.push("copper");
		}
		money += advanceLine(line, LINE_BASE_SPEED, VALUE, NO_DOUBLE, undefined, sellOverflow).money;
	}
	return money;
}

function stocked(items: number): LineState {
	const line = newLineState();
	applyBuyLineMachine(line);
	for (let i = 0; i < items; i++) {
		line.intake.push("copper");
	}
	return line;
}

class OverflowTests {
	@Test
	public noOwnedLineEarnsLessThanTheBareBelt() {
		const bare = earnedWithPlentyOfOre(0, true);
		for (let machines = 1; machines <= LINE_MACHINES.size(); machines++) {
			const owned = earnedWithPlentyOfOre(machines, true);
			Assert.true(owned >= bare, `${machines} machines earned ${owned}, the bare belt ${bare}`);
		}
	}

	@Test
	public withoutOverflowTheFirstMachineWasATrap() {
		Assert.true(earnedWithPlentyOfOre(1, false) < earnedWithPlentyOfOre(0, false));
	}

	@Test
	public aSmallStockIsAllProcessed() {
		const line = stocked(MACHINE_BUFFER + 20);
		const result = advanceLine(line, 1, VALUE, NO_DOUBLE, undefined, true);
		Assert.equal(0, result.money);
		Assert.equal(20, line.intake.size());
		Assert.equal(MACHINE_BUFFER, line.machines[0].queue.size());
	}

	@Test
	public overflowStopsAtTheKeptShare() {
		const line = stocked(500);
		const keep = math.floor(hopperCapacity(line) * OVERFLOW_SILO_SHARE);
		for (let i = 0; i < 400; i++) {
			advanceLine(line, 1, VALUE, NO_DOUBLE, undefined, true);
		}
		Assert.true(line.intake.size() <= keep);
		// Nothing below the share was sold raw: what is left there only goes through the machine.
		const before = line.intake.size() + line.machines[0].queue.size();
		advanceLine(line, 0, VALUE, NO_DOUBLE, undefined, true);
		Assert.equal(before, line.intake.size() + line.machines[0].queue.size());
	}

	@Test
	public nothingIsCreatedOrLost() {
		const line = stocked(500);
		let sold = 0;
		for (let i = 0; i < 2000; i++) {
			sold += advanceLine(line, 1, VALUE, NO_DOUBLE, undefined, true).sold;
		}
		Assert.equal(500, sold + line.intake.size() + line.machines[0].queue.size());
	}

	@Test
	public offlineKeepsTheStockForTheMachines() {
		const line = stocked(500);
		const result = advanceOffline(line, 8 * 3600, VALUE, NO_DOUBLE);
		// Every item went through the machine, so each is worth more than raw ore.
		Assert.equal(500, result.sold);
		Assert.true(result.money > 500 * VALUE());
	}

	@Test
	public aStockUnderTheTopEarnsTheSameStayingOrLeaving() {
		// Leaving processes everything, so staying must not be worse, or quitting would beat playing.
		const staying = stocked(400);
		const leaving = stocked(400);
		let online = 0;
		for (let i = 0; i < 3000; i++) {
			online += advanceLine(staying, 1, VALUE, NO_DOUBLE, undefined, true).money;
		}
		Assert.equal(advanceOffline(leaving, 8 * 3600, VALUE, NO_DOUBLE).money, online);
	}

	@Test
	public onlyTheTopOfAFullSiloIsEverAtStake() {
		Assert.true(OVERFLOW_SILO_SHARE >= 0.85 && OVERFLOW_SILO_SHARE < 1);
	}

	@Test
	public brokenTimeSellsNothing() {
		const line = stocked(500);
		for (const bad of [0 / 0, -5, math.huge, -math.huge]) {
			Assert.equal(0, advanceLine(line, bad, VALUE, NO_DOUBLE, undefined, true).money);
		}
	}
}

export = OverflowTests;
