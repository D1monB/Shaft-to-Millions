import { Assert, Test } from "@rbxts/lunit";
import { BossAttack, Spot, bossAttack } from "./boss-attacks";
import { RING_AWAY, RING_CIRCLE_RADIUS } from "../tuning";

const BOSS = { x: 10, z: -4 };

function ringAttack(attacks = 1): BossAttack {
	return bossAttack(
		{
			pattern: "ring",
			attacks,
			healthShare: 1,
			attackRadius: 12,
			own: BOSS,
			victim: { x: 25, z: -4 },
			fighters: [{ x: 25, z: -4 }],
			arena: { center: { x: 0, z: 0 }, radius: 60 },
		},
		() => 0.5,
	);
}

function hit(attack: BossAttack, at: Spot): boolean {
	return attack.points.some((point) => math.sqrt((point.x - at.x) ** 2 + (point.z - at.z) ** 2) <= attack.radius);
}

function around(away: number, step: number): Spot {
	const angle = (step / 360) * math.pi * 2;
	return { x: BOSS.x + math.cos(angle) * away, z: BOSS.z + math.sin(angle) * away };
}

class RingAttackTests {
	@Test
	public theRingItselfHasNoGaps() {
		const attack = ringAttack();
		for (let degrees = 0; degrees < 360; degrees++) {
			Assert.true(hit(attack, around(RING_AWAY, degrees)), `angle ${degrees}`);
		}
	}

	@Test
	public nextToTheBossAndFarOutsideAreSafe() {
		const attack = ringAttack();
		for (let degrees = 0; degrees < 360; degrees += 3) {
			Assert.false(hit(attack, around(RING_AWAY - RING_CIRCLE_RADIUS - 0.5, degrees)));
			Assert.false(hit(attack, around(RING_AWAY + RING_CIRCLE_RADIUS + 0.5, degrees)));
		}
		Assert.false(hit(attack, BOSS));
	}

	@Test
	public onlyTheSecondAttackOfThreeIsTheRing() {
		Assert.equal(1, ringAttack(0).points.size());
		Assert.true(ringAttack(1).points.size() > 8);
		Assert.true(ringAttack(4).points.size() > 8);
	}
}

export = RingAttackTests;
