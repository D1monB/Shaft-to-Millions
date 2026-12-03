import { Assert, Test } from "@rbxts/lunit";
import { COMBAT_POSES, DASH_POSE, JOINT_NAMES, PICKAXE_POSE, PoseSpec } from "shared/config/animation/combat-poses";
import { WEAPON_CLASSES } from "shared/config/combat/weapons";
import { easeOut, samplePose, sampleShift } from "./poses";

const MAX_DEGREES = 200;

function allMoves(): Array<[string, PoseSpec]> {
	const moves: Array<[string, PoseSpec]> = [
		["dash", DASH_POSE],
		["pickaxe", PICKAXE_POSE],
	];
	for (const [classId, poses] of pairs(COMBAT_POSES)) {
		poses.attacks.forEach((spec, index) => moves.push([`${classId} attack ${index + 1}`, spec]));
		for (const [skillId, spec] of pairs(poses.skills)) {
			if (spec !== undefined) {
				moves.push([`${classId} ${skillId}`, spec]);
			}
		}
	}
	return moves;
}

class PosesTests {
	@Test
	public scytheMovesLoadCutAndHoldBeforeRecovery() {
		const scythe = COMBAT_POSES.scythe;
		assert(scythe !== undefined, "missing scythe poses");
		const moves = [...scythe.attacks];
		for (const skillId of WEAPON_CLASSES.scythe.skills) {
			const spec: PoseSpec | undefined = scythe.skills[skillId];
			assert(spec !== undefined, `missing scythe skill ${skillId}`);
			moves.push(spec);
		}

		for (const spec of moves) {
			const trailStart = spec.trailStart;
			assert(trailStart !== undefined, "missing scythe trail start");
			Assert.true(0 < trailStart && trailStart < spec.hitAt);
			const load = spec.keys.find((poseKey) => poseKey.t === trailStart);
			const impact = spec.keys.find((poseKey) => poseKey.t === spec.hitAt);
			const hold = spec.keys[spec.keys.size() - 2];
			assert(load !== undefined && impact !== undefined, "missing scythe load or impact key");
			Assert.true(load.joints.LeftKnee !== undefined && load.joints.RightKnee !== undefined);
			Assert.equal(0, sampleShift(spec, trailStart));
			Assert.true(spec.keys.some((poseKey) => poseKey.t > trailStart && poseKey.t < spec.hitAt));
			Assert.true(hold.t - spec.hitAt >= 0.06);
			Assert.equal(sampleShift(spec, spec.hitAt), sampleShift(spec, (spec.hitAt + hold.t) / 2));
			const impactPose = samplePose(spec, spec.hitAt);
			const heldPose = samplePose(spec, (spec.hitAt + hold.t) / 2);
			for (let index = 0; index < impactPose.size(); index++) {
				Assert.equal(impactPose[index].name, heldPose[index].name);
				for (const axis of [0, 1, 2] as const) {
					Assert.true(math.abs(impactPose[index].rotation[axis] - heldPose[index].rotation[axis]) < 1e-9);
				}
			}
		}
	}

	@Test
	public everyMoveIsWellFormed() {
		for (const [name, spec] of allMoves()) {
			Assert.true(spec.totalSeconds > 0 && spec.totalSeconds < 2, `${name}: total`);
			Assert.true(spec.hitAt > 0 && spec.hitAt < spec.totalSeconds, `${name}: hitAt inside the move`);
			let last = -1;
			for (const key of spec.keys) {
				Assert.true(key.t > last, `${name}: key times must grow`);
				Assert.true(key.t <= spec.totalSeconds, `${name}: key after the end`);
				last = key.t;
				for (const joint of JOINT_NAMES) {
					const rotation = key.joints[joint];
					if (rotation !== undefined) {
						for (const degrees of rotation) {
							Assert.true(
								degrees === degrees && math.abs(degrees) <= MAX_DEGREES,
								`${name}: ${joint} angle`,
							);
						}
					}
				}
			}
			// A move starts and ends in a pose the character can leave: the last key is the rest pose.
			Assert.equal(spec.totalSeconds, spec.keys[spec.keys.size() - 1].t);
			let restJoints = 0;
			for (const [,] of pairs(spec.keys[spec.keys.size() - 1].joints)) {
				restJoints++;
			}
			Assert.equal(0, restJoints);
		}
	}

	@Test
	public aClassComboHasOnePoseForEveryHit() {
		for (const [classId, poses] of pairs(COMBAT_POSES)) {
			Assert.equal(WEAPON_CLASSES[classId].combo.size(), poses.attacks.size());
		}
	}

	@Test
	public aMoveFitsItsSwingTime() {
		for (const [classId, poses] of pairs(COMBAT_POSES)) {
			for (const spec of poses.attacks) {
				Assert.true(spec.totalSeconds <= WEAPON_CLASSES[classId].swingSeconds + 0.01);
			}
		}
	}

	@Test
	public easingStartsAtZeroAndEndsAtOne() {
		for (const style of ["Quad", "Back", "Sine", "Linear"] as const) {
			Assert.true(math.abs(easeOut(style, 0)) < 1e-9);
			Assert.true(math.abs(easeOut(style, 1) - 1) < 1e-9);
			Assert.true(math.abs(easeOut(style, -3)) < 1e-9);
		}
	}

	@Test
	public samplingHoldsTheEndsAndBlendsBetweenKeys() {
		const spec: PoseSpec = {
			totalSeconds: 1,
			hitAt: 0.5,
			keys: [
				{ t: 0, ease: "Linear", joints: { Waist: [10, 0, 0] } },
				{ t: 1, ease: "Linear", joints: {} },
			],
		};
		Assert.equal(10, samplePose(spec, 0)[0].rotation[0]);
		Assert.true(math.abs(samplePose(spec, 0.5)[0].rotation[0] - 5) < 1e-9);
		Assert.equal(0, samplePose(spec, 1)[0].rotation[0]);
		// Outside the move the ends are held.
		Assert.equal(10, samplePose(spec, -5)[0].rotation[0]);
		Assert.equal(0, samplePose(spec, 99)[0].rotation[0]);
	}

	@Test
	public badTimesNeverThrowOrProduceNaN() {
		const spec = COMBAT_POSES.sword?.attacks[0];
		if (spec === undefined) {
			Assert.fail("no sword pose");
			return;
		}
		Assert.equal(0, samplePose(spec, 0 / 0).size());
		for (const time of [-1, math.huge, -math.huge]) {
			for (const joint of samplePose(spec, time)) {
				Assert.true(joint.rotation[0] === joint.rotation[0]);
			}
		}
		Assert.equal(0, samplePose({ totalSeconds: 1, hitAt: 0.5, keys: [] }, 0.3).size());
	}

	@Test
	public eachWeaponComboHasAPassBetweenWindupAndContact() {
		for (const [, poses] of pairs(COMBAT_POSES)) {
			for (const spec of poses.attacks) {
				Assert.true((spec.trailStart ?? -1) > 0);
				Assert.true((spec.trailStart ?? math.huge) < spec.hitAt);
			}
		}
	}

	@Test
	public everyMoveCarriesTheBodyForwardAtTheBlowAndEndsAtRest() {
		for (const [, poses] of pairs(COMBAT_POSES)) {
			poses.attacks.forEach((spec, index) => {
				Assert.equal(0, sampleShift(spec, 0));
				Assert.equal(0, sampleShift(spec, spec.totalSeconds));
				// Light hits may barely move, but a class's last beat always steps forward at the blow.
				if (index === poses.attacks.size() - 1) {
					Assert.true(sampleShift(spec, spec.hitAt) > 0.5);
				}
				Assert.true(sampleShift(spec, spec.hitAt) < 2.5);
			});
		}
	}

	@Test
	public badTimesGiveNoShift() {
		const spec = COMBAT_POSES.daggers?.attacks[3];
		if (spec === undefined) {
			Assert.fail("no dagger finisher");
			return;
		}
		Assert.equal(0, sampleShift(spec, 0 / 0));
		Assert.equal(0, sampleShift({ totalSeconds: 1, hitAt: 0.5, keys: [] }, 0.3));
		for (const time of [-1, math.huge, -math.huge]) {
			Assert.true(math.abs(sampleShift(spec, time)) < 2.5);
		}
	}
}

export = PosesTests;
