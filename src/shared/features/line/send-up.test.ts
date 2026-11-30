import { Assert, Test } from "@rbxts/lunit";
import { hopperCapacity, moveBagToBelt, newLineState } from "./line";

const ORDER = ["copper", "iron"];

class SendUpTests {
	@Test
	public movesTheWholeBagWhenItFits() {
		const line = newLineState();
		const bag: { [ore: string]: number | undefined } = { copper: 3, iron: 2 };
		Assert.equal(5, moveBagToBelt(line, bag, ORDER));
		Assert.equal(5, line.intake.size());
		Assert.undefined(bag.copper);
		Assert.undefined(bag.iron);
	}

	@Test
	public keepsWhatDoesNotFitAndNeverCreatesOre() {
		const line = newLineState();
		const capacity = hopperCapacity(line);
		const bag: { [ore: string]: number | undefined } = { copper: capacity + 7 };
		Assert.equal(capacity, moveBagToBelt(line, bag, ORDER));
		Assert.equal(7, bag.copper);
		Assert.equal(0, moveBagToBelt(line, bag, ORDER));
		Assert.equal(7, bag.copper);
		Assert.equal(capacity, line.intake.size());
	}

	@Test
	public brokenCountsMoveNothing() {
		const line = newLineState();
		const bag: { [ore: string]: number | undefined } = { copper: 0 / 0, iron: -5, gold: 3 };
		Assert.equal(0, moveBagToBelt(line, bag, ORDER));
		Assert.equal(0, line.intake.size());
	}
}

export = SendUpTests;
