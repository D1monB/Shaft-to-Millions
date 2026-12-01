/**
 * When the break before a wave ends once a blessing was chosen: as soon as nobody still has an offer open, after a
 * short beat; while someone is still choosing, the break runs as planned. It never lasts longer than planned.
 */
export function breakEndAfterPick(plannedEnd: number, now: number, offersLeft: boolean, beat: number): number {
	// A broken clock value must not stretch or cut the break: keep the plan.
	if (offersLeft || !(now >= 0) || !(beat >= 0) || now === math.huge || beat === math.huge) {
		return plannedEnd;
	}
	return math.min(plannedEnd, now + beat);
}
