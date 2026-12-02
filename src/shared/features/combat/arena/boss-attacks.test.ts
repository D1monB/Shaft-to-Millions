import { Assert, Test } from "@rbxts/lunit";
import { ENEMIES } from "shared/config/combat/enemies";
import { BossAttackInput, Spot, bossAttack } from "./boss-attacks";
import { SAFE_FIELD_MAX_CIRCLES, SAFE_SPOT_ENRAGED_RADIUS, SAFE_SPOT_MAX_AWAY, SAFE_SPOT_RADIUS } from "../tuning";

const ARENA = { center: { x: 100, z: -50 }, radius: 60 };
/** Studs per second of a player without any speed bonus. */
const WALK = 16;

/** A repeatable stream of numbers. */
function stream(seed: number): () => number {
	let state = seed;
	return () => {
		state = (state * 37 + 11) % 101;
		return state / 101;
	};
}

function input(change: Partial<BossAttackInput> = {}): BossAttackInput {
	return {
		pattern: "safeField",
		attacks: 1,
		healthShare: 1,
		attackRadius: 12,
		own: { x: 100, z: -30 },
		victim: { x: 100, z: -50 },
		fighters: [{ x: 100, z: -50 }],
		arena: ARENA,
		...change,
	};
}

function apart(a: Spot, b: Spot): number {
	return math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2);
}

class BossAttackTests {
	@Test
	public theOldBossesStrikeAsBefore() {
		const base = input({ pattern: "slam", attacks: 0, fighters: [{ x: 1, z: 2 }] });
		const under = bossAttack(base, stream(1));
		Assert.equal(1, under.points.size());
		Assert.equal(base.own.x, under.points[0].x);
		const aimed = bossAttack({ ...base, attacks: 1 }, stream(1));
		Assert.equal(base.victim.z, aimed.points[0].z);
		const crowd = bossAttack({ ...base, attacks: 2 }, stream(1));
		Assert.equal(5, crowd.points.size());
		Assert.true(crowd.radius < base.attackRadius);
	}

	@Test
	public noCircleEverReachesTheSafePlace() {
		for (let seed = 1; seed <= 60; seed++) {
			const attack = bossAttack(input(), stream(seed));
			const safe = attack.safe;
			Assert.notUndefined(safe);
			if (safe === undefined) {
				continue;
			}
			for (const point of attack.points) {
				// Even a player standing anywhere inside the safe place is outside every circle.
				Assert.true(apart(point, safe) >= safe.radius + attack.radius - 1e-6, `seed ${seed}`);
			}
		}
	}

	@Test
	public theSafePlaceCanBeReachedInTime() {
		const def = ENEMIES.ember_colossus;
		for (let seed = 1; seed <= 60; seed++) {
			const attack = bossAttack(input(), stream(seed));
			const seconds = def.windupSeconds + attack.extraWindup;
			const run = apart(input().victim, attack.safe as Spot);
			Assert.true(run <= SAFE_SPOT_MAX_AWAY + 1e-6);
			Assert.true(run < WALK * seconds * 0.75, `seed ${seed}: ${run} studs in ${seconds} s`);
		}
	}

	@Test
	public theSafePlaceStaysOnTheFloorEvenAtTheEdge() {
		const corner = { x: ARENA.center.x + ARENA.radius, z: ARENA.center.z + ARENA.radius };
		for (let seed = 1; seed <= 60; seed++) {
			const safe = bossAttack(input({ victim: corner }), stream(seed)).safe;
			if (safe !== undefined) {
				Assert.true(safe.x + safe.radius <= ARENA.center.x + ARENA.radius + 1e-6);
				Assert.true(safe.z + safe.radius <= ARENA.center.z + ARENA.radius + 1e-6);
			}
		}
	}

	@Test
	public thePlayerWhoStandsStillIsHit() {
		let hit = 0;
		for (let seed = 1; seed <= 40; seed++) {
			const attack = bossAttack(input(), stream(seed));
			if (attack.points.some((point) => apart(point, input().victim) <= attack.radius)) {
				hit += 1;
			}
		}
		Assert.equal(40, hit);
	}

	@Test
	public standingStillFailsByAWallToo() {
		const walls = [ARENA.radius, -ARENA.radius];
		for (const dx of walls) {
			for (const dz of walls) {
				const victim = { x: ARENA.center.x + dx, z: ARENA.center.z + dz };
				for (let seed = 1; seed <= 20; seed++) {
					const attack = bossAttack(input({ victim }), stream(seed));
					Assert.true(
						attack.points.some((point) => apart(point, victim) <= attack.radius),
						`seed ${seed}`,
					);
				}
			}
		}
	}

	@Test
	public aWoundedColossusLeavesLessRoom() {
		Assert.equal(SAFE_SPOT_RADIUS, bossAttack(input(), stream(3)).safe?.radius);
		Assert.equal(SAFE_SPOT_ENRAGED_RADIUS, bossAttack(input({ healthShare: 0.3 }), stream(3)).safe?.radius);
	}

	@Test
	public theNumberOfCirclesIsBounded() {
		for (let seed = 1; seed <= 20; seed++) {
			const count = bossAttack(input(), stream(seed)).points.size();
			Assert.true(count > 0 && count <= SAFE_FIELD_MAX_CIRCLES, `${count}`);
		}
	}

	@Test
	public brokenRollsStillGiveARealAttack() {
		for (const bad of [0 / 0, -5, 7, math.huge]) {
			const attack = bossAttack(input(), () => bad);
			Assert.true(attack.points.size() > 0);
			for (const point of attack.points) {
				Assert.true(point.x === point.x && point.z === point.z);
			}
		}
	}
}

export = BossAttackTests;
