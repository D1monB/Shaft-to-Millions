// Boss phases: a boss changes what it does as its health falls. Pure: the server gives the health share and the phase
// it is in, and gets the phase it must be in now. A phase never goes back, even if helpers heal the boss.
import type { PhaseDef } from "shared/config/combat/enemies";

/** The phase a health share belongs to: the last phase whose threshold the health has fallen to. */
export function phaseIndexAt(phases: ReadonlyArray<PhaseDef>, healthShare: number): number {
	if (healthShare !== healthShare) {
		return 0;
	}
	let found = 0;
	for (let i = 0; i < phases.size(); i++) {
		if (healthShare <= phases[i].fromHealthShare) {
			found = i;
		}
	}
	return found;
}

/** The phase after this moment: the current one, or a later one. Bad health (NaN) keeps the current phase. */
export function nextPhase(current: number, phases: ReadonlyArray<PhaseDef>, healthShare: number): number {
	if (healthShare !== healthShare || phases.size() === 0) {
		return math.clamp(current, 0, math.max(0, phases.size() - 1));
	}
	return math.clamp(math.max(current, phaseIndexAt(phases, healthShare)), 0, phases.size() - 1);
}
