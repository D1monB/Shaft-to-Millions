// Progress through one expedition: steps in order, extra progress is not carried to the next step. Pure.
import { EXPEDITIONS, ExpeditionDef, ExpeditionEvent, ExpeditionStep } from "shared/config/goals/expeditions";

export interface ExpeditionState {
	/** 0-based step; equal to the number of steps when finished. */
	step: number;
	count: number;
}

export function findExpedition(id: unknown): ExpeditionDef | undefined {
	return EXPEDITIONS.find((expedition) => expedition.id === id);
}

export function newExpeditionState(): ExpeditionState {
	return { step: 0, count: 0 };
}

export function currentStep(def: ExpeditionDef, state: ExpeditionState): ExpeditionStep | undefined {
	return def.steps[state.step];
}

export function isExpeditionDone(def: ExpeditionDef, state: ExpeditionState): boolean {
	return state.step >= def.steps.size();
}

/** Counts something the server saw happen. True when the state changed. */
export function applyExpeditionEvent(
	def: ExpeditionDef,
	state: ExpeditionState,
	event: ExpeditionEvent,
	target: string,
	amount = 1,
): boolean {
	const step = currentStep(def, state);
	if (step === undefined || step.event !== event || step.target !== target || !(amount > 0)) {
		return false;
	}
	state.count = math.min(state.count + math.floor(math.min(amount, step.count)), step.count);
	if (state.count >= step.count) {
		state.step += 1;
		state.count = 0;
	}
	return true;
}

/**
 * Skips "solve" steps whose secret the player has already claimed: a secret is solved only once, so without this a
 * curious player would be stuck forever. Call after loading a save and after every change of the state.
 */
export function syncSolvedSteps(def: ExpeditionDef, state: ExpeditionState, claimed: ReadonlyArray<string>): boolean {
	let changed = false;
	let step = currentStep(def, state);
	while (step !== undefined && step.event === "solve" && claimed.includes(step.target)) {
		state.step += 1;
		state.count = 0;
		changed = true;
		step = currentStep(def, state);
	}
	return changed;
}

/** The chain a player should be on in a world: the first one not finished. */
export function activeExpedition(world: string, finished: ReadonlyArray<string>): ExpeditionDef | undefined {
	return EXPEDITIONS.find((expedition) => expedition.world === world && !finished.includes(expedition.id));
}
