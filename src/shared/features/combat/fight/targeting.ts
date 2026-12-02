// Who a swing hits. The server calls this with ITS positions; the client never names a target.
import type { AttackShape } from "shared/config/combat/weapons";

export interface Point {
	readonly x: number;
	readonly z: number;
}

export interface TargetCandidate<T extends defined> {
	readonly target: T;
	readonly position: Point;
	/** Half the width of the body: a big enemy is hit from further away. */
	readonly radius: number;
}

/** An enemy the player is walking toward counts as this many studs closer when the aim is chosen. */
const MOVE_AIM_BONUS = 5;

function distance(a: Point, b: Point): number {
	return math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2);
}

/** Unit vector from `from` to `to`; undefined when they are the same spot. */
function direction(from: Point, to: Point): Point | undefined {
	const length = distance(from, to);
	return length > 1e-4 ? { x: (to.x - from.x) / length, z: (to.z - from.z) / length } : undefined;
}

/**
 * Auto aim: the cone points at the nearest enemy in reach, preferring one the player is walking toward (a phone player
 * steers with the thumbstick, not with a cursor). Returns the targets inside the cone, the aimed one first, then by
 * distance, at most `shape.maxTargets`.
 */
export function selectTargets<T extends defined>(
	origin: Point,
	move: Point,
	candidates: ReadonlyArray<TargetCandidate<T>>,
	shape: AttackShape,
): T[] {
	const moveLength = math.sqrt(move.x * move.x + move.z * move.z);
	const inReach: Array<{ target: T; away: number; toward?: Point; score: number }> = [];
	for (const candidate of candidates) {
		const gap = distance(origin, candidate.position) - candidate.radius;
		// A NaN position fails this comparison, so it can never be a target. Checked before math.max, which in Luau
		// turns NaN into 0.
		if (!(gap <= shape.reach)) {
			continue;
		}
		const away = math.max(0, gap);
		const toward = direction(origin, candidate.position);
		let score = away;
		if (toward !== undefined && moveLength > 0.1) {
			const alignment = (toward.x * move.x + toward.z * move.z) / moveLength;
			score -= math.max(0, alignment) * MOVE_AIM_BONUS;
		}
		inReach.push({ target: candidate.target, away, toward, score });
	}
	if (inReach.size() === 0) {
		return [];
	}
	let aimed = inReach[0];
	for (const entry of inReach) {
		if (entry.score < aimed.score) {
			aimed = entry;
		}
	}
	const limit = math.cos(math.rad(math.min(shape.arcDegrees, 360) / 2)) - 1e-4;
	const aim = aimed.toward;
	const rest = inReach.filter((entry) => {
		if (entry === aimed) {
			return false;
		}
		// Standing inside an enemy (no direction) always counts.
		if (shape.arcDegrees >= 360 || aim === undefined || entry.toward === undefined) {
			return true;
		}
		return entry.toward.x * aim.x + entry.toward.z * aim.z >= limit;
	});
	rest.sort((a, b) => a.away < b.away);
	const picked: T[] = [aimed.target];
	for (const entry of rest) {
		if (picked.size() >= shape.maxTargets) {
			break;
		}
		picked.push(entry.target);
	}
	return picked;
}
