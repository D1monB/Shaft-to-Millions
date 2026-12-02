// When a world event runs, from unix time alone: every server agrees without talking to each other. Pure.
import { WORLD_EVENTS, WorldEventDef } from "shared/config/goals/world-events";

export interface EventClock {
	readonly event: WorldEventDef;
	readonly active: boolean;
	/** Seconds until it ends (active) or until it starts (not active). */
	readonly seconds: number;
}

export function worldEventClock(world: string, unixSeconds: number): EventClock | undefined {
	const event = WORLD_EVENTS.find((candidate) => candidate.world === world);
	if (event === undefined) {
		return undefined;
	}
	const time = unixSeconds === unixSeconds && unixSeconds > 0 && unixSeconds < math.huge ? unixSeconds : 0;
	const period = event.everyMinutes * 60;
	const into = (time - event.offsetMinutes * 60) % period;
	// Luau's % keeps the sign of the divisor, so `into` is never negative.
	const duration = event.durationMinutes * 60;
	const active = into < duration;
	return { event, active, seconds: math.ceil(active ? duration - into : period - into) };
}

export function worldEventBonuses(world: string, unixSeconds: number): { mutations: number; ore: number } {
	const clock = worldEventClock(world, unixSeconds);
	return clock !== undefined && clock.active
		? { mutations: clock.event.mutations, ore: clock.event.ore }
		: { mutations: 1, ore: 1 };
}
