// The state of one player's puzzle. Pure: the server keeps one state per player, so two players never race for a
// secret, and each claims it once.
import { SECRETS, SecretDef, SecretPuzzle } from "shared/config/world/secrets";

export interface SecretState {
	solved: boolean;
	/** wall: health already knocked off. sequence: correct steps so far. */
	progress: number;
	/** slide: where the player stands. */
	row: number;
	column: number;
}

export type SlideDirection = "up" | "down" | "left" | "right";

export function findSecret(id: unknown): SecretDef | undefined {
	return SECRETS.find((secret) => secret.id === id);
}

function cellAt(map: ReadonlyArray<string>, row: number, column: number): string {
	const line = map[row];
	return line === undefined || column < 0 || column >= line.size() ? "#" : line.sub(column + 1, column + 1);
}

function startOf(map: ReadonlyArray<string>): { row: number; column: number } {
	for (let row = 0; row < map.size(); row++) {
		for (let column = 0; column < map[row].size(); column++) {
			if (cellAt(map, row, column) === "S") {
				return { row, column };
			}
		}
	}
	return { row: 0, column: 0 };
}

export function newSecretState(puzzle: SecretPuzzle): SecretState {
	const start = puzzle.kind === "slide" ? startOf(puzzle.map) : { row: 0, column: 0 };
	return { solved: false, progress: 0, row: start.row, column: start.column };
}

/** One pickaxe hit on a breakable wall. Too weak a pickaxe does nothing. */
export function hitWall(puzzle: SecretPuzzle, state: SecretState, power: number): boolean {
	if (puzzle.kind !== "wall" || state.solved || !(power >= puzzle.minPower) || power === math.huge) {
		return false;
	}
	state.progress = math.min(state.progress + power, puzzle.health);
	state.solved = state.progress >= puzzle.health;
	return true;
}

export type PressResult = "ignored" | "right" | "reset" | "solved";

/** Presses part number `part` (0-based). A wrong one starts the order over. */
export function pressPart(puzzle: SecretPuzzle, state: SecretState, part: number): PressResult {
	if (puzzle.kind !== "sequence" || state.solved || part % 1 !== 0 || !(part >= 0 && part < puzzle.parts)) {
		return "ignored";
	}
	if (puzzle.order[state.progress] !== part) {
		// Pressing the first right part again counts as a new start, not as a second mistake.
		state.progress = puzzle.order[0] === part ? 1 : 0;
		return "reset";
	}
	state.progress += 1;
	state.solved = state.progress >= puzzle.order.size();
	return state.solved ? "solved" : "right";
}

const STEPS: { readonly [K in SlideDirection]: readonly [number, number] } = {
	up: [-1, 0],
	down: [1, 0],
	left: [0, -1],
	right: [0, 1],
};

/** Slides until the next cell is a rock or the edge. Stopping ON the goal solves it; sliding across it does not. */
export function slideStep(puzzle: SecretPuzzle, state: SecretState, direction: SlideDirection): boolean {
	if (puzzle.kind !== "slide" || state.solved) {
		return false;
	}
	const [down, right] = STEPS[direction];
	let moved = false;
	while (cellAt(puzzle.map, state.row + down, state.column + right) !== "#") {
		state.row += down;
		state.column += right;
		moved = true;
	}
	state.solved = cellAt(puzzle.map, state.row, state.column) === "G";
	return moved;
}

/** Back to the start, for a slide puzzle that went wrong. */
export function resetSecret(puzzle: SecretPuzzle, state: SecretState): void {
	if (!state.solved) {
		const fresh = newSecretState(puzzle);
		state.progress = fresh.progress;
		state.row = fresh.row;
		state.column = fresh.column;
	}
}

/** Takes the reward of a solved secret once. `claimed` is the player's saved list. */
export function claimSecret(claimed: string[], id: string, state: SecretState): boolean {
	if (!state.solved || findSecret(id) === undefined || claimed.includes(id)) {
		return false;
	}
	claimed.push(id);
	return true;
}

/** The fewest moves that solve a slide map, or undefined if it cannot be solved. Used to check the level design. */
export function slideMoves(puzzle: SecretPuzzle): number | undefined {
	if (puzzle.kind !== "slide") {
		return undefined;
	}
	const directions: SlideDirection[] = ["up", "down", "left", "right"];
	let frontier = [newSecretState(puzzle)];
	const seen = new Set<string>();
	for (let moves = 1; frontier.size() > 0; moves++) {
		const reached: SecretState[] = [];
		for (const from of frontier) {
			for (const direction of directions) {
				const to = { ...from };
				if (!slideStep(puzzle, to, direction)) {
					continue;
				}
				if (to.solved) {
					return moves;
				}
				const key = `${to.row},${to.column}`;
				if (!seen.has(key)) {
					seen.add(key);
					reached.push(to);
				}
			}
		}
		frontier = reached;
	}
	return undefined;
}
