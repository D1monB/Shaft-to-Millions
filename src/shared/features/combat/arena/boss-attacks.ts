// Where a boss strikes. Pure: the server gives positions and a roll, and gets back the circles to mark on the floor.
// Each arena boss teaches one thing (docs/briefs/raids-and-arena.md): the golem and the crystal tyrant to step out of a
// circle, the ember colossus to find the one safe place.
import type { BossPattern } from "shared/config/combat/enemies";
import {
	RING_AWAY,
	RING_CIRCLES,
	RING_CIRCLE_RADIUS,
	RING_EXTRA_WINDUP,
	SAFE_FIELD_CIRCLE_RADIUS,
	SAFE_FIELD_EXTRA_WINDUP,
	SAFE_FIELD_MAX_CIRCLES,
	SAFE_FIELD_RADIUS,
	SAFE_SPOT_ENRAGED_RADIUS,
	SAFE_SPOT_MAX_AWAY,
	SAFE_SPOT_MIN_AWAY,
	SAFE_SPOT_RADIUS,
} from "../tuning";

/** A place on the arena floor. */
export interface Spot {
	readonly x: number;
	readonly z: number;
}

export interface ArenaSquare {
	readonly center: Spot;
	/** Half the side of the square the fight happens in. */
	readonly radius: number;
}

export interface BossAttackInput {
	readonly pattern: BossPattern;
	/** Attacks this boss has already made. */
	readonly attacks: number;
	/** Health left, 0..1. */
	readonly healthShare: number;
	readonly attackRadius: number;
	readonly own: Spot;
	/** The fighter the boss is after. */
	readonly victim: Spot;
	readonly fighters: ReadonlyArray<Spot>;
	readonly arena: ArenaSquare;
}

export interface BossAttack {
	readonly points: Spot[];
	readonly radius: number;
	/** Added to the boss's normal warning time: an attack that asks for running gives time to run. */
	readonly extraWindup: number;
	/** Set for a safe-field attack: the place no circle reaches. */
	readonly safe?: Spot & { readonly radius: number };
}

/** Circles scattered around the victim in the crowd attack, and how far at most along each axis. */
const SCATTERED = 4;
const SCATTER = 20;
const SMALL_SHARE = 0.55;
/** Below this share of health the colossus leaves less room. */
const ENRAGED_BELOW = 0.5;

function unit(value: number): number {
	return value === value ? math.clamp(value, 0, 0.999999) : 0;
}

function plain(at: Spot, extra: number, radius: number): BossAttack {
	return { points: [at], radius, extraWindup: extra };
}

/** A circle under every fighter and a few around the victim. */
function crowd(input: BossAttackInput, roll: () => number): BossAttack {
	const points: Spot[] = [...input.fighters];
	for (let i = 0; i < SCATTERED; i++) {
		points.push({
			x: input.victim.x + (unit(roll()) * 2 - 1) * SCATTER,
			z: input.victim.z + (unit(roll()) * 2 - 1) * SCATTER,
		});
	}
	return { points, radius: input.attackRadius * SMALL_SHARE, extraWindup: 0 };
}

function inside(arena: ArenaSquare, at: Spot, margin: number): Spot {
	const reach = math.max(0, arena.radius - margin);
	return {
		x: math.clamp(at.x, arena.center.x - reach, arena.center.x + reach),
		z: math.clamp(at.z, arena.center.z - reach, arena.center.z + reach),
	};
}

function apart(a: Spot, b: Spot): number {
	return math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2);
}

/** The place `away` studs from `from` in the direction of `target`; along X when they are the same place. */
function towards(from: Spot, target: Spot, away: number): Spot {
	const length = apart(from, target);
	if (length < 1e-6) {
		return { x: from.x + away, z: from.z };
	}
	return { x: from.x + ((target.x - from.x) / length) * away, z: from.z + ((target.z - from.z) / length) * away };
}

/** Circles all around the victim except one safe place within running distance. */
function safeField(input: BossAttackInput, roll: () => number): BossAttack {
	const safeRadius = input.healthShare < ENRAGED_BELOW ? SAFE_SPOT_ENRAGED_RADIUS : SAFE_SPOT_RADIUS;
	const angle = unit(roll()) * math.pi * 2;
	const away = SAFE_SPOT_MIN_AWAY + unit(roll()) * (SAFE_SPOT_MAX_AWAY - SAFE_SPOT_MIN_AWAY);
	// Kept on the floor: a safe place outside the arena would not be safe to reach.
	let safe = inside(
		input.arena,
		{ x: input.victim.x + math.cos(angle) * away, z: input.victim.z + math.sin(angle) * away },
		safeRadius,
	);
	// By a wall the floor pushes it back toward the victim: then it goes toward the middle, where there is room.
	if (apart(safe, input.victim) < SAFE_SPOT_MIN_AWAY) {
		safe = inside(input.arena, towards(input.victim, input.arena.center, away), safeRadius);
	}
	// A hexagonal grid this tight leaves no holes between neighbouring circles.
	const step = SAFE_FIELD_CIRCLE_RADIUS * 1.7;
	const rowStep = step * 0.866;
	const rows = math.ceil(SAFE_FIELD_RADIUS / rowStep);
	const columns = math.ceil(SAFE_FIELD_RADIUS / step) + 1;
	const found: Spot[] = [];
	for (let row = -rows; row <= rows; row++) {
		const shift = row % 2 === 0 ? 0 : step / 2;
		for (let column = -columns; column <= columns; column++) {
			const point = { x: input.victim.x + column * step + shift, z: input.victim.z + row * rowStep };
			if (
				apart(point, input.victim) <= SAFE_FIELD_RADIUS &&
				apart(point, safe) >= safeRadius + SAFE_FIELD_CIRCLE_RADIUS
			) {
				found.push(point);
			}
		}
	}
	// The nearest circles matter most; the limit keeps the message and the effects small on a phone.
	found.sort((a, b) => apart(a, input.victim) < apart(b, input.victim));
	const points: Spot[] = [];
	for (let i = 0; i < math.min(found.size(), SAFE_FIELD_MAX_CIRCLES); i++) {
		points.push(found[i]);
	}
	return {
		points,
		radius: SAFE_FIELD_CIRCLE_RADIUS,
		extraWindup: SAFE_FIELD_EXTRA_WINDUP,
		safe: { ...safe, radius: safeRadius },
	};
}

/** A ring of circles around the boss: safe right next to it, or well outside. */
function ring(input: BossAttackInput): BossAttack {
	const points: Spot[] = [];
	for (let i = 0; i < RING_CIRCLES; i++) {
		const angle = (i / RING_CIRCLES) * math.pi * 2;
		points.push({
			x: input.own.x + math.cos(angle) * RING_AWAY,
			z: input.own.z + math.sin(angle) * RING_AWAY,
		});
	}
	return { points, radius: RING_CIRCLE_RADIUS, extraWindup: RING_EXTRA_WINDUP };
}

/** Every pattern goes through three attacks: under the boss, one aimed, and its own special third. */
export function bossAttack(input: BossAttackInput, roll: () => number): BossAttack {
	const turn = input.attacks % 3;
	if (input.pattern === "safeField") {
		if (turn === 1) {
			return safeField(input, roll);
		}
		return turn === 2 ? crowd(input, roll) : plain(input.own, 0, input.attackRadius);
	}
	if (turn === 2) {
		return crowd(input, roll);
	}
	if (input.pattern === "ring" && turn === 1) {
		return ring(input);
	}
	return plain(turn === 1 ? input.victim : input.own, 0, input.attackRadius);
}
