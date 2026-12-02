import { Assert, Test } from "@rbxts/lunit";
import { SECRETS, SecretPuzzle } from "shared/config/world/secrets";
import { claimSecret, hitWall, newSecretState, pressPart, resetSecret, slideMoves, slideStep } from "./secrets";

const NAN = 0 / 0;
const WALL: SecretPuzzle = { kind: "wall", health: 10, minPower: 3 };
const ORDER: SecretPuzzle = { kind: "sequence", parts: 3, order: [2, 0, 1] };

class SecretTests {
	@Test
	public everySecretInTheConfigCanBeSolved() {
		for (const secret of SECRETS) {
			const puzzle = secret.puzzle;
			if (puzzle.kind === "sequence") {
				const state = newSecretState(puzzle);
				puzzle.order.forEach((part) => pressPart(puzzle, state, part));
				Assert.true(state.solved);
			} else if (puzzle.kind === "slide") {
				const moves = slideMoves(puzzle);
				// Solvable, and not in a single swipe.
				Assert.true(moves !== undefined && moves >= 2);
			} else {
				Assert.true(puzzle.health > 0 && puzzle.minPower > 0);
			}
		}
	}

	@Test
	public wallsIgnoreWeakAndBrokenHits() {
		const state = newSecretState(WALL);
		Assert.false(hitWall(WALL, state, 2));
		Assert.false(hitWall(WALL, state, NAN));
		Assert.false(hitWall(WALL, state, math.huge));
		Assert.true(hitWall(WALL, state, 6));
		Assert.false(state.solved);
		Assert.true(hitWall(WALL, state, 6));
		Assert.true(state.solved);
		Assert.false(hitWall(WALL, state, 6));
	}

	@Test
	public aWrongPartStartsTheOrderOver() {
		const state = newSecretState(ORDER);
		Assert.equal("right", pressPart(ORDER, state, 2));
		Assert.equal("reset", pressPart(ORDER, state, 1));
		Assert.equal(0, state.progress);
		Assert.equal("ignored", pressPart(ORDER, state, 7));
		Assert.equal("ignored", pressPart(ORDER, state, 0.5));
		Assert.equal("ignored", pressPart(ORDER, state, NAN));
		pressPart(ORDER, state, 2);
		pressPart(ORDER, state, 0);
		Assert.equal("solved", pressPart(ORDER, state, 1));
		Assert.equal("ignored", pressPart(ORDER, state, 2));
	}

	@Test
	public slidingStopsOnlyAtRocksAndCanBeReset() {
		const puzzle: SecretPuzzle = { kind: "slide", map: ["S.G.#"] };
		const state = newSecretState(puzzle);
		Assert.true(slideStep(puzzle, state, "right"));
		Assert.equal(3, state.column);
		Assert.false(state.solved);
		Assert.false(slideStep(puzzle, state, "up"));
		resetSecret(puzzle, state);
		Assert.equal(0, state.column);
		Assert.equal(undefined, slideMoves(puzzle));
	}

	@Test
	public aSecretIsClaimedOnceAndOnlyWhenSolved() {
		const claimed: string[] = [];
		const state = newSecretState(WALL);
		Assert.false(claimSecret(claimed, "mines_cracked_wall", state));
		state.solved = true;
		Assert.false(claimSecret(claimed, "nope", state));
		Assert.true(claimSecret(claimed, "mines_cracked_wall", state));
		Assert.false(claimSecret(claimed, "mines_cracked_wall", state));
	}
}

export = SecretTests;
