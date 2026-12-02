import type { RaidRoomKind } from "shared/config/goals/raids";
// Remote names and the shapes of what the server tells the client about a fight.
import type { ArenaModifierId, BlessingId, StyleRank } from "shared/config/combat/arena";
import type { EnemyId } from "shared/config/combat/enemies";
import type { SkillVfx } from "shared/config/combat/weapons";

/** The weapon model and its joint inside a character; the client turns the joint to animate a swing. */
export const HELD_WEAPON_NAME = "ArenaWeapon";
/** The ribbons behind a held weapon: a client with fewer effects switches them off. */
export const WEAPON_TRAIL_NAME = "WeaponTrail";
export const WEAPON_GRIP_NAME = "ArenaWeaponGrip";

/** Client -> server: intents only. */
export const ATTACK_REMOTE = "CombatAttack";
export const SKILL_REMOTE = "CombatSkill";
export const DODGE_REMOTE = "CombatDodge";
export const FORGE_WEAPON_REMOTE = "CombatForge";
export const EQUIP_WEAPON_REMOTE = "CombatEquip";
export const TEMPER_WEAPON_REMOTE = "CombatTemper";
export const ARENA_ENTER_REMOTE = "ArenaEnter";
export const ARENA_LEAVE_REMOTE = "ArenaLeave";
export const ARENA_BLESSING_REMOTE = "ArenaBlessing";

/** Server -> client. */
export const ARENA_STATE_REMOTE = "ArenaState";
/**
 * Where a hit will land and in how long: positions (Vector3[]), radius, seconds, and how to draw it (TelegraphShape).
 * "circle" is the default; "lane" sends only the first and last circle of a shot, drawn as one box; "fire" is ground
 * that burns and hurts for the whole time.
 */
export const ARENA_TELEGRAPH_REMOTE = "ArenaTelegraph";
/** Visual only (unreliable): CombatFx. */
export const COMBAT_FX_REMOTE = "CombatFx";

export type ArenaPhase = "break" | "fight";

export interface ArenaView {
	readonly inside: boolean;
	readonly phase: ArenaPhase;
	readonly wave: number;
	readonly modifier: ArenaModifierId;
	readonly enemiesLeft: number;
	/** Seconds until the next wave, during a break. */
	readonly startsIn: number;
	readonly boss?: { readonly id: EnemyId; readonly health: number; readonly maxHealth: number };
	/** Blessings waiting to be picked. Empty = nothing to pick. */
	readonly offer: ReadonlyArray<BlessingId>;
	readonly blessings: { readonly [key: string]: number | undefined };
	readonly combo: number;
	readonly rank: StyleRank;
	/** Set in a guardian raid: the room (none = the boss) and the seconds left for it. */
	readonly raid?: { readonly room?: RaidRoomKind; readonly endsIn: number };
}

export const OUTSIDE_VIEW: ArenaView = {
	inside: false,
	phase: "break",
	wave: 0,
	modifier: "calm",
	enemiesLeft: 0,
	startsIn: 0,
	offer: [],
	blessings: {},
	combo: 0,
	rank: "D",
};

export interface FxHit {
	readonly position: Vector3;
	readonly damage: number;
	readonly crit: boolean;
	/** The enemy kind that was hit, for its own hit effect (optional: older senders leave it out). */
	readonly enemy?: string;
}

/** One attack to draw. */
export interface CombatFx {
	readonly userId: number;
	/** "swing": a normal attack; otherwise the skill's look. */
	readonly look: SkillVfx | "swing";
	/** 1-based hit of the combo; the last one is drawn bigger. */
	readonly step: number;
	readonly reach: number;
	readonly arc: number;
	readonly weapon: string;
	/** Where the attacker aims (flat direction), if anything was in reach. */
	readonly aim?: Vector3;
	readonly hits: ReadonlyArray<FxHit>;
}

export type TelegraphShape = "circle" | "lane" | "fire";
