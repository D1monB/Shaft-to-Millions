import { Assert, Test } from "@rbxts/lunit";
import { QUEUE_RULES, QueueTicket, joinQueue, leaveQueue, matchQueue } from "./queue";

const NAN = 0 / 0;

function ticket(id: string, members: number[], joinedAt = 0): QueueTicket {
	return { id, members, joinedAt };
}

function queueOf(...tickets: QueueTicket[]): QueueTicket[] {
	let queue: QueueTicket[] = [];
	for (const one of tickets) {
		queue = joinQueue(queue, one);
	}
	return queue;
}

class RaidQueueTests {
	@Test
	public brokenTicketsChangeNothing() {
		const bad = [
			ticket("", [1]),
			ticket("a", []),
			ticket("a", [1, 2, 3, 4, 5]),
			ticket("a", [1, 1]),
			ticket("a", [NAN]),
			ticket("a", [1.5]),
			ticket("a", [math.huge]),
			ticket("a", [1], NAN),
			ticket("a", [1], math.huge),
		];
		for (const one of bad) {
			Assert.equal(0, joinQueue([], one).size());
		}
	}

	@Test
	public nobodyWaitsTwice() {
		const queue = queueOf(ticket("a", [1, 2]), ticket("b", [3]), ticket("c", [2, 4]), ticket("b", [3]));
		Assert.equal(2, queue.size());
		Assert.equal(1, leaveQueue(queue, "b").size());
		Assert.equal(2, leaveQueue(queue, "nope").size());
	}

	@Test
	public aFullGroupStartsAtOnceWithoutSplittingParties() {
		const step = matchQueue(queueOf(ticket("a", [1, 2, 3], 0), ticket("b", [4, 5], 1), ticket("c", [6], 2)), 3);
		Assert.equal(2, step.matched.size());
		Assert.equal("a", step.matched[0].id);
		Assert.equal("c", step.matched[1].id);
		Assert.equal("b", step.waiting[0].id);
	}

	@Test
	public aBlockedFirstPartyDoesNotHoldUpTheOthers() {
		const step = matchQueue(queueOf(ticket("a", [1, 2, 3], 0), ticket("b", [4, 5], 1), ticket("c", [6, 7], 2)), 3);
		Assert.equal(2, step.matched.size());
		Assert.equal("b", step.matched[0].id);
		Assert.equal("a", step.waiting[0].id);
	}

	@Test
	public aSmallGroupWaitsAndThenStarts() {
		const queue = queueOf(ticket("a", [1], 10), ticket("b", [2], 20));
		Assert.equal(0, matchQueue(queue, 10 + QUEUE_RULES.waitSeconds - 1).matched.size());
		Assert.equal(2, matchQueue(queue, 10 + QUEUE_RULES.waitSeconds).matched.size());
	}

	@Test
	public staleTicketsAreDroppedAndABrokenClockKeepsEverything() {
		const queue = queueOf(ticket("a", [1], 0));
		const late = matchQueue(queue, QUEUE_RULES.expireSeconds);
		Assert.equal(0, late.matched.size() + late.waiting.size());
		Assert.equal(1, matchQueue(queue, NAN).waiting.size());
		Assert.equal(0, matchQueue([], 5).matched.size());
	}
}

export = RaidQueueTests;
