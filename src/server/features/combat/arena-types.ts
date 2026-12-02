// The live state of the arena run on this server. Nothing here is saved.
import type { BlessingId } from "shared/config/combat/arena";
import type { BossPattern, EnemyId, MutationId } from "shared/config/combat/enemies";
import type { WeaponClassId } from "shared/config/combat/weapons";
import type { ActionState, ArenaPhase, BlessingStacks, StyleState } from "shared/features/combat";
import type { ActiveRelic } from "shared/features/relics";
import type { EnemyActor } from "./enemy-actor";

export interface Fighter {
	readonly actions: ActionState;
	readonly style: StyleState;
	readonly blessings: BlessingStacks;
	offer: BlessingId[];
	/** Where the player was before entering, to put them back. */
	readonly returnTo: Vector3;
	readonly enteredAt: number;
	/** The first wave this player can be paid for (a late joiner starts with the next one). */
	readonly paidFromWave: number;
	hitsThisWave: number;
	damageThisWave: number;
	/** Waves in a row without taking part. */
	idleWaves: number;
	/** Since when the player has been outside the arena. */
	outsideSince?: number;
	/** Health when the player came in, given back as the most they leave with. */
	readonly healthBefore: number;
	/** Lifesteal healing in the current second, for the cap. */
	healSecond: number;
	healed: number;
	/** The relic that works in this fight, as it was on entry. */
	readonly relic?: ActiveRelic;
	/** Landed attacks in the whole fight, for relics that act on every N-th. */
	strikes: number;
	readonly connections: RBXScriptConnection[];
}

export interface Enemy {
	readonly kind: EnemyId;
	readonly mutation?: MutationId;
	readonly maxHealth: number;
	readonly damage: number;
	readonly actor: EnemyActor;
	/** Where around its victim this enemy likes to stand, so a pack surrounds instead of stacking. */
	readonly angle: number;
	health: number;
	dead: boolean;
	stunnedUntil: number;
	/** A push in progress (a skill's knockback): where it flies and until when. */
	/** The way it faces (toward its victim), flat: a shield guards this side. */
	facing?: Vector3;
	/** Hits its shield has blocked so far (a shell breaks after a few). */
	shellHits: number;
	/** The boss phase it is in (an index into its phases); it only grows. */
	phase: number;
	/** A charge in progress: where it runs and until when. */
	dash?: { readonly goal: Vector3; readonly until: number };
	knock?: { readonly goal: Vector3; readonly until: number };
	slowedUntil: number;
	nextAttackAt: number;
	attacks: number;
	/** Called by a boss: worth nothing when defeated, and gone when the boss falls. */
	readonly summoned?: boolean;
	/** When a summoning boss calls its next helpers. */
	summonAt: number;
	healedAt: number;
	/** A raid boss takes these attacks in turn. */
	readonly patterns?: ReadonlyArray<BossPattern>;
	/** A marked attack that has not landed yet. */
	strike?: {
		readonly at: number;
		readonly points: Vector3[];
		readonly radius: number;
		/** Times the mob's damage: attacks of a mob with its own attack list differ in strength. */
		readonly share: number;
		/** Where a charging mob ends up once the attack lands. */
		readonly dash?: Vector3;
		/** Who was shown the warning: nobody else can be hit by it. */
		readonly warned: Set<Player>;
	};
	burn?: { until: number; nextTick: number; readonly perTick: number; readonly by: Player };
	/** Who hurt it, how much, and the weapon class they used last: they share essence and mastery. */
	readonly helpers: Map<Player, { classId: WeaponClassId; damage: number }>;
}

export interface Run {
	/** Grows on every reset: delayed work of an old run sees another number and stops. */
	id: number;
	wave: number;
	phase: ArenaPhase;
	breakEndsAt: number;
	readonly enemies: Set<Enemy>;
	/** The whole health of this wave's enemies, to measure who took part. */
	waveHealth: number;
	/** Money share added to this wave by defeated mutated enemies. */
	mutationBonus: number;
}
