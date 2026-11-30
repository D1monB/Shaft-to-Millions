// Sends the onboarding funnel to Roblox analytics. Steps already reached when the player joined are not sent
// again: only what they reach now, in this session.
import { AnalyticsService, Players } from "@rbxts/services";
import { FUNNEL_STEPS, FunnelStats, isBrandNew, takeNewSteps } from "shared/features/analytics";
import { GUIDE_SPOTS, tutorialStatsOf } from "shared/features/progress";
import { getLoadedPlayers, getProfileData, onProfileLoaded } from "server/features/profile";

const CHECK_SECONDS = 5;
const seenSteps = new Map<Player, Set<number>>();

function statsOf(player: Player): FunnelStats | undefined {
	const data = getProfileData(player);
	if (data === undefined) {
		return undefined;
	}
	const hasPlot = player.GetAttribute(GUIDE_SPOTS.plot) !== undefined;
	return { ...tutorialStatsOf(data, hasPlot), deepestLayer: data.deepestLayer };
}

function stepNumber(name: string): number {
	return FUNNEL_STEPS.findIndex((step) => step.name === name) + 1;
}

function send(player: Player, steps: ReadonlyArray<number>): void {
	for (const step of steps) {
		// Analytics must never break the game.
		const [ok, err] = pcall(() =>
			AnalyticsService.LogOnboardingFunnelStepEvent(player, step, FUNNEL_STEPS[step - 1].name),
		);
		if (!ok) {
			warn(`[analytics] funnel step ${step} failed: ${err}`);
		}
	}
}

function startPlayer(player: Player): void {
	const stats = statsOf(player);
	if (stats === undefined) {
		return;
	}
	const seen = new Set<number>();
	const already = takeNewSteps(stats, seen);
	// A plot is claimed again every session; a player who already has machines claimed one before.
	if (stats.machines > 0) {
		seen.add(stepNumber("ClaimedPlot"));
	}
	seenSteps.set(player, seen);
	if (isBrandNew(stats)) {
		send(player, already);
	}
}

export function startAnalyticsService(): void {
	onProfileLoaded(startPlayer);
	Players.PlayerRemoving.Connect((player) => seenSteps.delete(player));
	task.spawn(() => {
		for (;;) {
			task.wait(CHECK_SECONDS);
			for (const player of getLoadedPlayers()) {
				const seen = seenSteps.get(player);
				const stats = statsOf(player);
				if (seen !== undefined && stats !== undefined) {
					send(player, takeNewSteps(stats, seen));
				}
			}
		}
	});
}
