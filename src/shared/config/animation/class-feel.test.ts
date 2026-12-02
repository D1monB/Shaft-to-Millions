import { Assert, Test } from "@rbxts/lunit";
import { WEAPON_CLASSES, WEAPON_CLASS_IDS } from "../combat/weapons";
import { SOUNDS } from "../ui/sounds";
import { MAX_FLASH, MAX_FOV, MAX_HIT_STOP, MAX_SHAKE, MAX_SHAKE_SECONDS } from "./combat-fx";
import { CLASS_FEEL, swingBeatOf, swingFeel } from "./class-feel";

const NAN = 0 / 0;

class ClassFeelTests {
	@Test
	public theBeatFollowsTheComboOfTheClass() {
		// Three-hit combos: light, light, last.
		Assert.equal("light", swingBeatOf(1, 3));
		Assert.equal("light", swingBeatOf(2, 3));
		Assert.equal("last", swingBeatOf(3, 3));
		// The dagger combo has four hits: the cross (3rd) is a mid beat and only the 4th is heavy (the old bug made
		// the 3rd heavy too).
		Assert.equal("light", swingBeatOf(1, 4));
		Assert.equal("light", swingBeatOf(2, 4));
		Assert.equal("mid", swingBeatOf(3, 4));
		Assert.equal("last", swingBeatOf(4, 4));
	}

	@Test
	public everyRealComboHasOneHeavyHitAtTheEnd() {
		for (const classId of WEAPON_CLASS_IDS) {
			const size = WEAPON_CLASSES[classId].combo.size();
			let heavy = 0;
			for (let step = 1; step <= size; step++) {
				heavy += swingBeatOf(step, size) === "last" ? 1 : 0;
			}
			Assert.equal(1, heavy, classId);
			Assert.equal("last", swingBeatOf(size, size));
		}
	}

	@Test
	public badInputIsAlwaysALightHit() {
		for (const step of [NAN, 0, -1, 1.5, 0.2]) {
			Assert.equal("light", swingBeatOf(step, 3));
		}
		for (const size of [NAN, 0, -2, math.huge]) {
			Assert.equal("light", swingBeatOf(2, size));
		}
		// A step beyond the end of a finite combo is still the end.
		Assert.equal("last", swingBeatOf(99, 3));
	}

	@Test
	public everyClassFeelIsInsideTheLimits() {
		for (const classId of WEAPON_CLASS_IDS) {
			const def = CLASS_FEEL[classId];
			const beats = [def.beats.light, def.beats.last];
			if (def.beats.mid !== undefined) {
				beats.push(def.beats.mid);
			}
			for (const feel of beats) {
				Assert.true(feel.shake >= 0 && feel.shake <= MAX_SHAKE, `${classId}: shake`);
				Assert.true(feel.shakeSeconds >= 0 && feel.shakeSeconds <= MAX_SHAKE_SECONDS, `${classId}: shake time`);
				Assert.true(feel.hitStop >= 0 && feel.hitStop <= MAX_HIT_STOP, `${classId}: hit stop`);
				Assert.true(feel.fov >= 0 && feel.fov <= MAX_FOV, `${classId}: fov`);
				Assert.true(feel.flash >= 0 && feel.flash <= MAX_FLASH, `${classId}: flash`);
				Assert.true(SOUNDS[feel.castSound] !== undefined, `${classId}: unknown sound`);
			}
			Assert.true(def.hitStopShare > 0 && def.hitStopShare <= 0.5, `${classId}: hit stop share`);
		}
	}

	@Test
	public theFinisherIsHeavierThanALightHitForEveryClass() {
		for (const classId of WEAPON_CLASS_IDS) {
			const def = CLASS_FEEL[classId];
			Assert.true(def.beats.last.hitStop > def.beats.light.hitStop, `${classId}: pause`);
			Assert.true(def.beats.last.shake > def.beats.light.shake, `${classId}: shake`);
		}
	}

	@Test
	public onlyClassesWithALongComboHaveAMidBeat() {
		for (const classId of WEAPON_CLASS_IDS) {
			const hasMid = CLASS_FEEL[classId].beats.mid !== undefined;
			Assert.equal(WEAPON_CLASSES[classId].combo.size() >= 4, hasMid, classId);
		}
	}

	@Test
	public theClassesFeelDifferent() {
		const light = (id: "daggers" | "sword" | "spear" | "scythe") => CLASS_FEEL[id].beats.light;
		// The dagger tick is the lightest, the scythe is the heaviest even on a light hit.
		Assert.true(light("daggers").hitStop < light("sword").hitStop);
		Assert.true(light("scythe").hitStop > light("sword").hitStop);
		Assert.true(light("scythe").shake > light("sword").shake);
		Assert.equal(0, light("daggers").shake);
	}

	@Test
	public thePauseNeverEatsTheSwing() {
		// A dagger swing of 0.32 s with the finisher: the pause is at most a quarter of the swing.
		const dagger = swingFeel("daggers", "last", 0.32);
		Assert.true(dagger.hitStop <= 0.32 * CLASS_FEEL.daggers.hitStopShare + 0.0001);
		// A hasted swing is shorter, so the pause shrinks with it.
		Assert.true(swingFeel("daggers", "last", 0.16).hitStop < dagger.hitStop);
		// A slow swing is held back by the global limit.
		Assert.true(swingFeel("scythe", "last", 10).hitStop <= MAX_HIT_STOP);
	}

	@Test
	public everyClassDrawsItsOwnShapeOfSwing() {
		const shapes = new Set<string>();
		for (const id of WEAPON_CLASS_IDS) {
			shapes.add(CLASS_FEEL[id].draw);
		}
		// Four classes, four different silhouettes.
		Assert.equal(WEAPON_CLASS_IDS.size(), shapes.size());
		Assert.equal("claw", CLASS_FEEL.daggers.draw);
		Assert.equal("thrust", CLASS_FEEL.spear.draw);
	}

	@Test
	public badSwingTimeGivesNoPauseAndNothingBreaks() {
		for (const seconds of [NAN, 0, -1, math.huge]) {
			const feel = swingFeel("sword", "last", seconds);
			Assert.equal(0, feel.hitStop);
			Assert.true(feel.shake <= MAX_SHAKE && feel.fov <= MAX_FOV);
		}
		// A beat the class has no entry for falls back to the light one.
		Assert.equal(CLASS_FEEL.sword.beats.light.castSound, swingFeel("sword", "mid", 0.55).castSound);
	}
}

export = ClassFeelTests;
