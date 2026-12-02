import { Assert, Test } from "@rbxts/lunit";
import { EXPEDITIONS } from "shared/config/goals/expeditions";
import { SECRETS } from "shared/config/world/secrets";
import {
	activeExpedition,
	applyExpeditionEvent,
	findExpedition,
	isExpeditionDone,
	newExpeditionState,
	syncSolvedSteps,
} from "./expeditions";

/** The value a test knows is there; fails the test loudly if it is not. */
function must<T>(value: T | undefined): T {
	Assert.true(value !== undefined);
	return value as T;
}

class ExpeditionTests {
	@Test
	public everyWorldHasThreeChainsAndSolveStepsPointAtRealSecrets() {
		Assert.equal(21, EXPEDITIONS.size());
		for (const chain of EXPEDITIONS) {
			for (const step of chain.steps) {
				Assert.true(step.count > 0 && step.target !== undefined);
				if (step.event === "solve") {
					Assert.true(SECRETS.some((secret) => secret.id === step.target && secret.world === chain.world));
				}
			}
		}
	}

	@Test
	public stepsRunInOrderAndExtraProgressIsNotCarried() {
		const chain = must(findExpedition("mines_q1"));
		const state = newExpeditionState();
		Assert.false(applyExpeditionEvent(chain, state, "defeat", "pebble_crawler", 5));
		Assert.true(applyExpeditionEvent(chain, state, "mine", "stone", 1_000));
		Assert.equal(1, state.step);
		Assert.equal(0, state.count);
		Assert.false(applyExpeditionEvent(chain, state, "defeat", "shardling", 5));
		Assert.false(applyExpeditionEvent(chain, state, "defeat", "pebble_crawler", 0 / 0));
		applyExpeditionEvent(chain, state, "defeat", "pebble_crawler", 6);
		applyExpeditionEvent(chain, state, "reach", "mines_2");
		Assert.true(isExpeditionDone(chain, state));
		Assert.false(applyExpeditionEvent(chain, state, "reach", "mines_2"));
	}

	@Test
	public aSecretSolvedEarlyNeverBlocksTheChain() {
		const chain = must(findExpedition("mines_q2"));
		const state = newExpeditionState();
		Assert.false(syncSolvedSteps(chain, state, ["mines_cart_vault"]));
		applyExpeditionEvent(chain, state, "defeat", "lantern_wisp", 8);
		Assert.false(syncSolvedSteps(chain, state, []));
		Assert.true(syncSolvedSteps(chain, state, ["mines_cart_vault"]));
		Assert.equal(2, state.step);
		Assert.false(syncSolvedSteps(chain, state, ["mines_cart_vault"]));
	}

	@Test
	public theActiveChainIsTheFirstUnfinishedOne() {
		Assert.equal("mines_q1", activeExpedition("mines", [])?.id);
		Assert.equal("mines_q2", activeExpedition("mines", ["mines_q1"])?.id);
		Assert.equal(undefined, activeExpedition("mines", ["mines_q1", "mines_q2", "mines_q3"]));
		Assert.equal(undefined, activeExpedition("moon", []));
	}
}

export = ExpeditionTests;
