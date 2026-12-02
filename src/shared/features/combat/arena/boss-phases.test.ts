import { Assert, Test } from "@rbxts/lunit";
import { ENEMIES, MIN_WARNING_SECONDS } from "shared/config/combat/enemies";
import type { PhaseDef } from "shared/config/combat/enemies";
import { nextPhase, phaseIndexAt } from "./boss-phases";

const PHASES: ReadonlyArray<PhaseDef> = [{ fromHealthShare: 1 }, { fromHealthShare: 0.6 }, { fromHealthShare: 0.25 }];
const NAN = 0 / 0;

class BossPhaseTests {
	@Test
	public phaseFollowsTheHealth() {
		Assert.equal(0, phaseIndexAt(PHASES, 1));
		Assert.equal(0, phaseIndexAt(PHASES, 0.61));
		Assert.equal(1, phaseIndexAt(PHASES, 0.6));
		Assert.equal(1, phaseIndexAt(PHASES, 0.26));
		Assert.equal(2, phaseIndexAt(PHASES, 0.25));
		Assert.equal(2, phaseIndexAt(PHASES, 0));
	}

	@Test
	public aPhaseNeverGoesBack() {
		// Helpers healed the boss above the threshold: it stays in the later phase.
		Assert.equal(2, nextPhase(2, PHASES, 0.9));
		Assert.equal(1, nextPhase(1, PHASES, 1));
		Assert.equal(2, nextPhase(0, PHASES, 0.1));
	}

	@Test
	public badInputKeepsThePhase() {
		Assert.equal(1, nextPhase(1, PHASES, NAN));
		Assert.equal(0, nextPhase(0, PHASES, NAN));
		Assert.equal(2, nextPhase(9, PHASES, 0.5));
		Assert.equal(0, nextPhase(-4, PHASES, 1));
		Assert.equal(0, nextPhase(3, [], 0.5));
		Assert.equal(2, phaseIndexAt(PHASES, -3));
		Assert.equal(0, phaseIndexAt(PHASES, math.huge));
	}

	@Test
	public everyBossWithPhasesHasValidOnes() {
		let bosses = 0;
		for (const [id, def] of pairs(ENEMIES)) {
			const phases = def.phases;
			if (phases === undefined) {
				continue;
			}
			bosses++;
			Assert.true(def.boss, `${id}: only bosses have phases`);
			Assert.true(phases.size() >= 2 && phases.size() <= 5, `${id}: phase count`);
			Assert.equal(1, phases[0].fromHealthShare, `${id}: first phase starts at full health`);
			for (let i = 1; i < phases.size(); i++) {
				Assert.true(phases[i].fromHealthShare < phases[i - 1].fromHealthShare, `${id}: thresholds fall`);
				Assert.true(phases[i].fromHealthShare > 0, `${id}: threshold above zero`);
			}
			for (const phase of phases) {
				Assert.true(
					phase.pattern !== undefined ||
						(phase.attacks?.size() ?? 0) > 0 ||
						def.attacks !== undefined ||
						def.pattern !== undefined,
					`${id}: a phase must attack`,
				);
				for (const attack of phase.attacks ?? []) {
					Assert.true(attack.windupSeconds >= MIN_WARNING_SECONDS, `${id}: warning too short`);
				}
				for (const help of phase.summons ?? []) {
					Assert.true(
						ENEMIES[help.enemy] !== undefined && help.count >= 1 && help.count <= 4,
						`${id}: summons`,
					);
					Assert.true(help.healthShare > 0 && help.healthShare <= 1, `${id}: helper health`);
				}
			}
		}
		Assert.true(bosses > 0);
	}
}

export = BossPhaseTests;
