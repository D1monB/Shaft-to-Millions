import { AURA_DETAIL } from "./tuning";

export type AuraDetail = "full" | "simple" | "off";

/** How much of one player's aura this client draws (docs/MOBILE_PERFORMANCE.md). */
export function auraDetail(distance: number, own: boolean, lessEffects: boolean): AuraDetail {
	if (lessEffects) {
		return own ? "simple" : "off";
	}
	// NaN fails both comparisons and so draws nothing.
	if (distance <= AURA_DETAIL.fullWithin) {
		return "full";
	}
	return distance <= AURA_DETAIL.simpleWithin ? "simple" : "off";
}
