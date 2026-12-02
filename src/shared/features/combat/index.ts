// combat feature (shared): weapons, hits, cooldowns, arena waves, blessings, mastery and forging (decision 074).
// Pure logic, unit tested. The server feature applies it; the client only shows effects.
// Public API of this feature. Other code imports only from this file.
export { HELD_WEAPON_NAME, WEAPON_GRIP_NAME, WEAPON_TRAIL_NAME } from "./network";
export { selectTargets } from "./fight/targeting";
export type { Point, TargetCandidate } from "./fight/targeting";
export {
	addStyleHit,
	sustainStyle,
	breakStyle,
	isInvulnerable,
	newActionState,
	newStyleState,
	styleRank,
	tryAttack,
	tryDodge,
	trySkill,
} from "./fight/actions";
export type { ActionState, StyleState } from "./fight/actions";
export { breakEndAfterPick } from "./fight/break-end";
export { easeOut, samplePose, sampleShift } from "./animation/poses";
export { capPlaybackSpeed, runBlend } from "./animation/run-blend";
export { KNOCKBACK_SPEED, MAX_KNOCKBACK_STUDS, knockbackGoal, knockbackSeconds } from "./fight/knockback";
export {
	addBlessing,
	bonusesOf,
	elementLifesteal,
	masteryLevel,
	masteryToNext,
	offerBlessings,
	rollDamage,
} from "./fight/bonuses";
export type { BlessingStacks, Bonuses, DamageRoll } from "./fight/bonuses";
export { bossAttack } from "./arena/boss-attacks";
export { laneBox, laneCircles } from "./mobs/lane";
export { dashEnd, shieldHit } from "./mobs/shield";
export { splitHealths } from "./mobs/split";
export { nextPhase, phaseIndexAt } from "./arena/boss-phases";
export { buffFactor, orbitSpot } from "./mobs/aura";
export type { Lane, LaneBox } from "./mobs/lane";
export type { ArenaSquare, BossAttack, BossAttackInput, Spot } from "./arena/boss-attacks";
export {
	buildWave,
	nextBossAfter,
	spawnOf,
	canProgress,
	recordAfter,
	checkpointWave,
	isBossWave,
	modifierAt,
	offersBlessing,
	tookPart,
	waveReward,
} from "./arena/waves";
export type { EnemySpawn } from "./arena/waves";
export {
	checkForge,
	equipWeapon,
	equippedWeapon,
	findWeapon,
	plainHitDamage,
	forgeWeapon,
	newCombatData,
	nextWeapon,
	repairCombat,
	checkTemper,
	temperCost,
	temperOf,
	temperWeapon,
} from "./weapons/armory";
export type { CombatData, ForgeCheck, ForgeWallet, TemperCheck } from "./weapons/armory";
export {
	ARENA_BLESSING_REMOTE,
	ARENA_ENTER_REMOTE,
	ARENA_LEAVE_REMOTE,
	ARENA_STATE_REMOTE,
	ARENA_TELEGRAPH_REMOTE,
	ATTACK_REMOTE,
	COMBAT_FX_REMOTE,
	DODGE_REMOTE,
	EQUIP_WEAPON_REMOTE,
	FORGE_WEAPON_REMOTE,
	OUTSIDE_VIEW,
	SKILL_REMOTE,
	TEMPER_WEAPON_REMOTE,
} from "./network";
export type { ArenaPhase, ArenaView, CombatFx, FxHit, TelegraphShape } from "./network";
export {
	BURN_SECONDS,
	BURN_SHARE,
	CRYSTAL_CRIT_BONUS,
	DODGE_COOLDOWN_SECONDS,
	DODGE_STUDS,
	FROST_SECONDS,
	FROST_SLOW,
	CHARGE_SPEED,
	FIRE_SECONDS,
	FLYER_HOVER,
	FLYER_ORBIT_SPEED,
	FIRE_TICK_SECONDS,
	FIRE_TICK_SHARE,
	HEAL_CAP_PER_SECOND,
	HELPER_DAMAGE_SHARE,
	MASTERY_DAMAGE_PER_LEVEL,
	STORM_POWER,
	STORM_RADIUS,
} from "./tuning";
export { summonCount, summonHeal } from "./arena/summons";
