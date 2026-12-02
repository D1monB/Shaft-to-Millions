// Cooldowns, the attack combo and the style rank of one player. The server owns this state; times are os.clock().
import { ARENA, STYLE_RANKS, StyleRank } from "shared/config/combat/arena";
import { COOLDOWN_SLACK, DODGE_COOLDOWN_SECONDS, DODGE_INVULNERABLE_SECONDS } from "../tuning";

export interface ActionState {
	attackReadyAt: number;
	comboStep: number;
	comboExpiresAt: number;
	skillReadyAt: [number, number];
	dodgeReadyAt: number;
	invulnerableUntil: number;
}

export function newActionState(): ActionState {
	return {
		attackReadyAt: 0,
		comboStep: 0,
		comboExpiresAt: 0,
		skillReadyAt: [0, 0],
		dodgeReadyAt: 0,
		invulnerableUntil: 0,
	};
}

/**
 * When the next use is allowed after one at `now`. The slack lets a use arrive a little early, but the new cooldown is
 * counted from when it SHOULD have happened, so sending early again and again never makes actions faster over time.
 */
function nextReady(now: number, readyAt: number, cooldown: number): number {
	return math.max(now, readyAt) + cooldown;
}

function isReady(now: number, readyAt: number, cooldown: number): boolean {
	return now >= readyAt - cooldown * COOLDOWN_SLACK;
}

/** A normal attack: returns which hit of the combo it is (1-based), or undefined while on cooldown. */
export function tryAttack(
	state: ActionState,
	now: number,
	swingSeconds: number,
	comboLength: number,
): number | undefined {
	if (!isReady(now, state.attackReadyAt, swingSeconds)) {
		return undefined;
	}
	const step = now <= state.comboExpiresAt ? (state.comboStep % comboLength) + 1 : 1;
	state.comboStep = step;
	state.attackReadyAt = nextReady(now, state.attackReadyAt, swingSeconds);
	// The combo survives a short pause, such as stepping out of a red circle.
	state.comboExpiresAt = now + swingSeconds + 1.2;
	return step;
}

export function trySkill(state: ActionState, slot: 0 | 1, now: number, cooldownSeconds: number): boolean {
	if (!isReady(now, state.skillReadyAt[slot], cooldownSeconds)) {
		return false;
	}
	state.skillReadyAt[slot] = nextReady(now, state.skillReadyAt[slot], cooldownSeconds);
	return true;
}

export function tryDodge(state: ActionState, now: number): boolean {
	if (!isReady(now, state.dodgeReadyAt, DODGE_COOLDOWN_SECONDS)) {
		return false;
	}
	state.dodgeReadyAt = nextReady(now, state.dodgeReadyAt, DODGE_COOLDOWN_SECONDS);
	state.invulnerableUntil = now + DODGE_INVULNERABLE_SECONDS;
	return true;
}

export function isInvulnerable(state: ActionState, now: number): boolean {
	return now < state.invulnerableUntil;
}

export interface StyleState {
	hits: number;
	expiresAt: number;
	/** The most hits reached during this wave. */
	best: number;
}

export function newStyleState(): StyleState {
	return { hits: 0, expiresAt: 0, best: 0 };
}

/** One attack or skill that hit something. */
export function addStyleHit(style: StyleState, now: number): void {
	style.hits = now <= style.expiresAt ? style.hits + 1 : 1;
	style.expiresAt = now + ARENA.comboResetSeconds;
	style.best = math.max(style.best, style.hits);
}

/** A hit that keeps a living combo going without growing it: a boss's endless helpers must not build a rank. */
export function sustainStyle(style: StyleState, now: number): void {
	if (now <= style.expiresAt) {
		style.expiresAt = now + ARENA.comboResetSeconds;
	}
}

/** Getting hurt ends the combo. */
export function breakStyle(style: StyleState): void {
	style.hits = 0;
	style.expiresAt = 0;
}

export function styleRank(hits: number): { readonly rank: StyleRank; readonly money: number } {
	let found = STYLE_RANKS[0];
	for (const entry of STYLE_RANKS) {
		if (hits >= entry.hits) {
			found = entry;
		}
	}
	return found;
}
