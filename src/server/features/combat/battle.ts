// The fighting itself, shared by the arena and the guardian raids: spawning, hits both ways and enemy behaviour.
// A battle owns its fighters, enemies and place; its rules (waves, rewards) stay with whoever created it.
import { Workspace } from "@rbxts/services";
import {
	ENEMIES,
	EnemyId,
	MUTATIONS,
	BossPattern,
	MutationId,
	PhaseDef,
	SummonDef,
} from "shared/config/combat/enemies";
import { BEACON_REACH, THUNDER_REACH } from "shared/config/combat/relics";
import { SKILLS, WEAPON_CLASSES, AttackShape } from "shared/config/combat/weapons";
import {
	ARENA_TELEGRAPH_REMOTE,
	BURN_SECONDS,
	BURN_SHARE,
	CombatFx,
	FROST_SECONDS,
	FROST_SLOW,
	FxHit,
	CHARGE_SPEED,
	FIRE_SECONDS,
	FLYER_ORBIT_SPEED,
	FIRE_TICK_SECONDS,
	FIRE_TICK_SHARE,
	HEAL_CAP_PER_SECOND,
	ActionState,
	BlessingStacks,
	newActionState,
	newStyleState,
	STORM_POWER,
	STORM_RADIUS,
	Spot,
	addStyleHit,
	sustainStyle,
	bonusesOf,
	buffFactor,
	dashEnd,
	orbitSpot,
	laneCircles,
	TelegraphShape,
	nextPhase,
	shieldHit,
	splitHealths,
	elementLifesteal,
	bossAttack,
	breakStyle,
	equippedWeapon,
	isInvulnerable,
	masteryLevel,
	rollDamage,
	selectTargets,
	spawnOf,
	summonCount,
	summonHeal,
	temperOf,
	KNOCKBACK_SPEED,
	knockbackGoal,
	knockbackSeconds,
} from "shared/features/combat";
import type { ProfileData } from "shared/features/profile";
import { activeRelic, beaconReduction, secondWind, thunderDamage } from "shared/features/relics";
import { armorHit } from "server/features/armor";
import { teleportCharacter } from "server/features/movement";
import { getProfileData } from "server/features/profile";
import { equipPickaxe } from "server/features/upgrades";
import { fireClient, logAbuse } from "server/lib/remotes";
import type { ArenaPlace } from "./arena-place";
import { Enemy, Fighter, Run } from "./arena-types";
import { spawnEnemyActor } from "./enemy-actor";
import { holdWeapon, removeWeapon } from "./weapon-visual";

/** Higher than this above the floor no attack counts: nobody fights hovering out of the enemies' reach. */
const MAX_ATTACK_HEIGHT = 14;
/** A marked attack that could not land for this long (nobody left to hit) is forgotten. */
const STRIKE_EXPIRES_AFTER = 1;

const random = new Random();
export const roll = () => random.NextNumber();

export interface Battle {
	readonly fighters: Map<Player, Fighter>;
	readonly run: Run;
	/** Set by the owner when something the clients show has changed. */
	stateDirty: boolean;
	/** `UserId:run` of every second wind already spent, so leaving and coming back does not give a new one. */
	readonly secondWindUsed: Set<string>;
	place: () => ArenaPlace;
	inside: (position: Vector3) => boolean;
	enemySpeed: () => number;
	/** The enemy is already dead and out of the run: pay for it and end the wave if it was the last. */
	onDefeat: (enemy: Enemy) => void;
	/** The player asked to leave. */
	leave: (player: Player) => void;
}

const battles: Battle[] = [];
let fxEvent: UnreliableRemoteEvent | undefined;

export function registerBattle(battle: Battle): void {
	battles.push(battle);
}

export function useFxEvent(event: UnreliableRemoteEvent): void {
	fxEvent = event;
}

/** The battle this player is fighting in, if any. A player is never in two. */
export function battleOf(player: Player): Battle | undefined {
	return battles.find((battle) => battle.fighters.has(player));
}

export interface Body {
	readonly character: Model;
	readonly humanoid: Humanoid;
	readonly root: BasePart;
}

export function bodyOf(player: Player): Body | undefined {
	const character = player.Character;
	const humanoid = character?.FindFirstChildOfClass("Humanoid");
	const root = character?.FindFirstChild("HumanoidRootPart");
	if (character === undefined || humanoid === undefined || root === undefined || !root.IsA("BasePart")) {
		return undefined;
	}
	return humanoid.Health > 0 ? { character, humanoid, root } : undefined;
}

function showFx(battle: Battle, fx: CombatFx): void {
	for (const [player] of battle.fighters) {
		fxEvent?.FireClient(player, fx);
	}
}

// ---------------------------------------------------------------- coming and going

/** Cooldowns outlive a fight: leaving and coming back does not refresh skills or the dodge. */
const actionsOf = new Map<number, ActionState>();

export interface Entry {
	/** Only a position the movement check approved: otherwise leaving would be a free teleport for a cheater. */
	readonly returnTo: Vector3;
	readonly spot: Vector3;
	/** The first wave this player can be paid for. */
	readonly paidFromWave?: number;
	readonly offer?: Fighter["offer"];
	readonly onDied: () => void;
	readonly onRemoved: () => void;
}

/** Puts a player into the battle at full health with their weapon. False if they have no living character. */
export function enterFight(battle: Battle, player: Player, data: ProfileData, entry: Entry): boolean {
	const body = bodyOf(player);
	if (body === undefined || player.Parent === undefined || battleOf(player) !== undefined) {
		return false;
	}
	const actions = actionsOf.get(player.UserId) ?? newActionState();
	actionsOf.set(player.UserId, actions);
	const blessings: BlessingStacks = {};
	const fighter: Fighter = {
		actions,
		style: newStyleState(),
		blessings,
		offer: entry.offer ?? [],
		returnTo: entry.returnTo.add(new Vector3(0, 1, 0)),
		enteredAt: os.clock(),
		paidFromWave: entry.paidFromWave ?? battle.run.wave,
		hitsThisWave: 0,
		damageThisWave: 0,
		idleWaves: 0,
		healthBefore: body.humanoid.Health,
		healSecond: 0,
		healed: 0,
		// The relic that comes in is the one that stays: it cannot be swapped in a fight.
		relic: activeRelic(data.relics),
		strikes: 0,
		connections: [],
	};
	battle.fighters.set(player, fighter);
	fighter.connections.push(
		body.humanoid.Died.Connect(entry.onDied),
		player.CharacterRemoving.Connect(entry.onRemoved),
	);
	body.humanoid.UnequipTools();
	body.humanoid.Health = body.humanoid.MaxHealth;
	teleportCharacter(player, entry.spot);
	holdWeapon(body.character, equippedWeapon(data.combat));
	battle.stateDirty = true;
	return true;
}

export function forgetActions(player: Player): void {
	actionsOf.delete(player.UserId);
}

/** Takes a fighter out and gives the character back as it was. False if they were not in this battle. */
export function takeOutOfFight(battle: Battle, player: Player, sendBack: boolean): boolean {
	const fighter = battle.fighters.get(player);
	if (fighter === undefined) {
		return false;
	}
	battle.fighters.delete(player);
	for (const enemy of battle.run.enemies) {
		enemy.helpers.delete(player);
	}
	fighter.connections.forEach((connection) => connection.Disconnect());
	const character = player.Character;
	if (character !== undefined) {
		removeWeapon(character);
		equipPickaxe(player);
	}
	const body = bodyOf(player);
	if (body !== undefined) {
		// A fight starts everyone at full health; however they leave (fast travel too), they are never healthier
		// than when they came.
		body.humanoid.Health = math.min(body.humanoid.Health, fighter.healthBefore);
		if (sendBack) {
			teleportCharacter(player, fighter.returnTo);
		}
	}
	battle.stateDirty = true;
	return true;
}

/** Outside the floor this long counts as gone (a lag spike does not). */
const OUTSIDE_SECONDS = 3;
/** A fighter who just arrived is not thrown out while their device still reports the old spot. */
const ARRIVAL_GRACE = 4;

/** Keeps the pickaxe in the backpack. False once fast travel or anything else has taken the player away. */
export function keepInFight(battle: Battle, player: Player, fighter: Fighter, now: number): boolean {
	const body = bodyOf(player);
	if (body === undefined) {
		return true;
	}
	if (battle.inside(body.root.Position)) {
		fighter.outsideSince = undefined;
	} else if (now - fighter.enteredAt > ARRIVAL_GRACE) {
		fighter.outsideSince ??= now;
		if (now - fighter.outsideSince >= OUTSIDE_SECONDS) {
			return false;
		}
	}
	if (body.character.FindFirstChildOfClass("Tool") !== undefined) {
		body.humanoid.UnequipTools();
	}
	return true;
}

// ---------------------------------------------------------------- the wave

export function clearEnemies(battle: Battle): void {
	for (const enemy of battle.run.enemies) {
		enemy.dead = true;
		enemy.actor.destroy();
	}
	battle.run.enemies.clear();
}

export interface Spawn {
	readonly enemy: EnemyId;
	readonly mutation?: MutationId;
	readonly health: number;
	readonly damage: number;
	/** Called by a boss during the wave. */
	readonly summoned?: boolean;
	/** Where to appear instead of the ring around the middle (the pieces of a splitting mob). */
	readonly at?: Vector3;
	/** A boss that takes these attacks in turn instead of its own one. */
	readonly patterns?: ReadonlyArray<BossPattern>;
}

export function spawnEnemies(battle: Battle, spawns: ReadonlyArray<Spawn>): void {
	const run = battle.run;
	const { center, radius } = battle.place();
	spawns.forEach((spawn, index) => {
		// A ring around the middle: enemies come to the players, nobody has to run looking for them.
		const angle = (index / spawns.size()) * math.pi * 2 + roll();
		const away = math.min(radius - 6, 34);
		const height = ENEMIES[spawn.enemy].size * 0.4 + 0.5;
		const position = spawn.at ?? center.add(new Vector3(math.cos(angle) * away, height, math.sin(angle) * away));
		const actor = spawnEnemyActor(spawn.enemy, spawn.mutation, position);
		// Helpers do not raise the share of the wave a player needs for the reward.
		run.waveHealth += spawn.summoned === true ? 0 : spawn.health;
		run.enemies.add({
			kind: spawn.enemy,
			mutation: spawn.mutation,
			maxHealth: spawn.health,
			health: spawn.health,
			damage: spawn.damage,
			patterns: spawn.patterns,
			summoned: spawn.summoned,
			summonAt: os.clock() + (ENEMIES[spawn.enemy].summons?.everySeconds ?? 0) / 2,
			healedAt: os.clock(),
			actor,
			angle,
			dead: false,
			stunnedUntil: 0,
			slowedUntil: 0,
			// A moment to see the wave before the first attack.
			nextAttackAt: os.clock() + 1.5 + roll(),
			attacks: 0,
			shellHits: 0,
			phase: 0,
			helpers: new Map(),
		});
	});
	battle.stateDirty = true;
}

// ---------------------------------------------------------------- damage

/** Healing from lifesteal and the leech blessing, capped per second so it never makes a player unkillable. */
export function stealHealth(battle: Battle, player: Player, fighter: Fighter, amount: number): void {
	const body = bodyOf(player);
	// Their own last hit may have ended the wave and sent them home.
	if (body === undefined || amount <= 0 || battle.fighters.get(player) !== fighter) {
		return;
	}
	const second = math.floor(os.clock());
	if (fighter.healSecond !== second) {
		fighter.healSecond = second;
		fighter.healed = 0;
	}
	const allowed = math.min(amount, HEAL_CAP_PER_SECOND - fighter.healed);
	if (allowed > 0) {
		fighter.healed += allowed;
		body.humanoid.Health = math.min(body.humanoid.MaxHealth, body.humanoid.Health + allowed);
	}
}

/** The helpers leave with their boss: nobody has to hunt the last one, and they pay nothing. */
function dismissSummoned(battle: Battle): void {
	for (const enemy of battle.run.enemies) {
		if (enemy.summoned === true) {
			enemy.dead = true;
			battle.run.enemies.delete(enemy);
			enemy.actor.destroy();
		}
	}
}

/** Heals a summoning boss for its living helpers and calls new ones when their time comes. */
function tendSummons(battle: Battle, boss: Enemy, def: SummonDef, now: number): void {
	let alive = 0;
	for (const enemy of battle.run.enemies) {
		alive += enemy.summoned === true ? 1 : 0;
	}
	const healed = summonHeal(def, boss.health, boss.maxHealth, alive, now - boss.healedAt);
	boss.healedAt = now;
	if (healed !== boss.health) {
		boss.health = healed;
		boss.actor.showHealth(healed / boss.maxHealth);
		battle.stateDirty = true;
	}
	const count = summonCount(def, boss.summonAt, now, alive);
	if (now >= boss.summonAt) {
		boss.summonAt = now + def.everySeconds;
	}
	if (count > 0) {
		const usual = spawnOf(def.enemy, battle.run.wave, math.max(1, battle.fighters.size()));
		const helper = { ...usual, health: math.floor(usual.health * def.healthShare), summoned: true };
		const helpers: Spawn[] = [];
		for (let i = 0; i < count; i++) {
			helpers.push(helper);
		}
		spawnEnemies(battle, helpers);
	}
}

/** The pieces of a defeated splitting mob stand where it fell. Pieces never split again and pay nothing. */
function splitInto(battle: Battle, parent: Enemy): void {
	const split = ENEMIES[parent.kind].split;
	if (split === undefined || parent.summoned === true) {
		return;
	}
	const pieces = splitHealths(split, parent.maxHealth);
	const here = parent.actor.position();
	const { center, radius } = battle.place();
	const spawns: Spawn[] = pieces.map((health, index) => {
		const angle = (index / pieces.size()) * math.pi * 2 + roll();
		return {
			enemy: parent.kind,
			health,
			damage: parent.damage,
			summoned: true,
			at: new Vector3(
				math.clamp(here.X + math.cos(angle) * 3, center.X - radius + 2, center.X + radius - 2),
				here.Y + 0.5,
				math.clamp(here.Z + math.sin(angle) * 3, center.Z - radius + 2, center.Z + radius - 2),
			),
		};
	});
	spawnEnemies(battle, spawns);
}

/** Starts the next phase of a boss when its health has fallen far enough: its helpers join once. */
function enterPhase(battle: Battle, boss: Enemy, phases: ReadonlyArray<PhaseDef>): void {
	const now = nextPhase(boss.phase, phases, boss.health / boss.maxHealth);
	if (now <= boss.phase) {
		return;
	}
	const before = boss.phase;
	boss.phase = now;
	// The attack it was preparing belonged to the old phase.
	boss.strike = undefined;
	boss.nextAttackAt = math.max(boss.nextAttackAt, os.clock() + 1.5);
	const helpers: Spawn[] = [];
	// A big hit can skip a phase: its helpers still come, so the fight keeps the shape it was designed with.
	for (let index = before + 1; index <= now; index++) {
		for (const help of phases[index].summons ?? []) {
			const usual = spawnOf(help.enemy, battle.run.wave, math.max(1, battle.fighters.size()));
			for (let i = 0; i < help.count; i++) {
				helpers.push({
					...usual,
					health: math.max(1, math.floor(usual.health * help.healthShare)),
					summoned: true,
				});
			}
		}
	}
	if (helpers.size() > 0) {
		spawnEnemies(battle, helpers);
	}
	battle.stateDirty = true;
}

function hurtEnemy(battle: Battle, enemy: Enemy, amount: number): void {
	if (enemy.dead) {
		return;
	}
	enemy.health -= amount;
	if (enemy.health <= 0) {
		// Marked first: a second hit in the same frame must not pay again.
		enemy.dead = true;
		battle.run.enemies.delete(enemy);
		enemy.actor.destroy();
		battle.stateDirty = true;
		if (ENEMIES[enemy.kind].summons !== undefined || ENEMIES[enemy.kind].phases !== undefined) {
			dismissSummoned(battle);
		}
		splitInto(battle, enemy);
		battle.onDefeat(enemy);
	} else {
		enemy.actor.showHealth(enemy.health / enemy.maxHealth);
		if (ENEMIES[enemy.kind].boss) {
			battle.stateDirty = true;
		}
	}
}

export interface Strike {
	readonly look: CombatFx["look"];
	readonly shape: AttackShape;
	readonly power: number;
	readonly step: number;
	readonly stunSeconds: number;
	/** Studs an enemy is pushed away (0 = none). */
	readonly knockback: number;
	readonly lifesteal: number;
	/** True for a weapon skill: it breaks a shell at once. */
	readonly skill?: boolean;
}

/** The closest enemy within `reach` of a spot that is not already a target. */
function closestOther(battle: Battle, from: Vector3, reach: number, targets: Enemy[]): Enemy | undefined {
	let found: Enemy | undefined;
	let closest = reach;
	for (const enemy of battle.run.enemies) {
		const away = enemy.actor.position().sub(from).Magnitude;
		if (!targets.includes(enemy) && away <= closest) {
			closest = away;
			found = enemy;
		}
	}
	return found;
}

/** One attack or skill of a fighter that already passed its cooldown. */
export function strike(battle: Battle, player: Player, fighter: Fighter, move: Strike): void {
	const data = getProfileData(player);
	const body = bodyOf(player);
	if (data === undefined || body === undefined) {
		return;
	}
	// The character's position comes from the client; hits only count while it is really in the fight.
	if (!battle.inside(body.root.Position)) {
		logAbuse(player, "attack from outside the fight");
		return;
	}
	if (body.root.Position.Y - battle.place().center.Y > MAX_ATTACK_HEIGHT) {
		return;
	}
	const weapon = equippedWeapon(data.combat);
	const weaponClass = WEAPON_CLASSES[weapon.class];
	const bonuses = bonusesOf(fighter.blessings);
	const mastery = masteryLevel(data.combat.mastery[weapon.class] ?? 0);
	const origin = body.root.Position;
	const candidates: Array<{ target: Enemy; position: { x: number; z: number }; radius: number }> = [];
	for (const enemy of battle.run.enemies) {
		const at = enemy.actor.position();
		if (math.abs(at.Y - origin.Y) <= 14) {
			candidates.push({ target: enemy, position: { x: at.X, z: at.Z }, radius: enemy.actor.radius });
		}
	}
	const walking = body.humanoid.MoveDirection;
	const shape = { ...move.shape, reach: move.shape.reach * (1 + bonuses.reach) };
	const targets = selectTargets({ x: origin.X, z: origin.Z }, { x: walking.X, z: walking.Z }, candidates, shape);

	let aim: Vector3 | undefined;
	if (targets.size() > 0) {
		const toward = targets[0].actor.position().sub(origin);
		const flat = new Vector3(toward.X, 0, toward.Z);
		aim = flat.Magnitude > 0.1 ? flat.Unit : undefined;
	}

	const hits: FxHit[] = [];
	let dealt = 0;
	const now = os.clock();
	// The damage is counted here, so a jump from a relic is credited and capped like any other hit.
	const deal = (enemy: Enemy, amount: number, crit: boolean) => {
		hits.push({ position: enemy.actor.position(), damage: amount, crit, enemy: enemy.kind });
		const real = math.min(amount, enemy.health);
		dealt += real;
		fighter.damageThisWave += real;
		enemy.helpers.set(player, { classId: weapon.class, damage: (enemy.helpers.get(player)?.damage ?? 0) + real });
	};
	const apply = (enemy: Enemy, power: number) => {
		const damage = rollDamage(
			weapon,
			weaponClass,
			power,
			mastery,
			bonuses,
			roll(),
			temperOf(data.combat, weapon.id),
		);
		let amount = damage.amount;
		const shield = ENEMIES[enemy.kind].shield;
		if (shield !== undefined && enemy.facing !== undefined) {
			const at = enemy.actor.position();
			const guarded = shieldHit(
				shield,
				{ x: enemy.facing.X, z: enemy.facing.Z },
				{ x: at.X, z: at.Z },
				{ x: origin.X, z: origin.Z },
				enemy.shellHits,
				move.skill === true,
			);
			enemy.shellHits = guarded.hits;
			amount = math.max(1, math.floor(amount * guarded.factor));
		}
		deal(enemy, amount, damage.crit);
		if (weapon.element === "frost") {
			enemy.slowedUntil = now + FROST_SECONDS;
		} else if (weapon.element === "fire") {
			enemy.burn = {
				until: now + BURN_SECONDS,
				nextTick: enemy.burn?.nextTick ?? now + 0.5,
				perTick: (damage.amount * BURN_SHARE) / (BURN_SECONDS / 0.5),
				by: player,
			};
		}
		if (move.stunSeconds > 0 && !ENEMIES[enemy.kind].boss) {
			enemy.stunnedUntil = now + move.stunSeconds;
			// A stunned enemy loses the attack it was preparing.
			enemy.strike = undefined;
		}
		if (move.knockback > 0 && !ENEMIES[enemy.kind].boss) {
			// Pushed away from the fighter, inside the arena; the push also breaks the attack it was preparing.
			const at = enemy.actor.position();
			const { center, radius } = battle.place();
			const goal = knockbackGoal(
				{ x: origin.X, z: origin.Z },
				{ x: at.X, z: at.Z },
				move.knockback,
				{ x: center.X, z: center.Z },
				radius,
			);
			enemy.knock = {
				goal: new Vector3(goal.x, at.Y, goal.z),
				until: now + knockbackSeconds(move.knockback) + 0.05,
			};
			enemy.strike = undefined;
		}
		hurtEnemy(battle, enemy, damage.amount);
		return damage.amount;
	};

	if (targets.size() > 0) {
		fighter.hitsThisWave += 1;
		fighter.strikes += 1;
		if (targets.every((target) => target.summoned === true)) {
			sustainStyle(fighter.style, now);
		} else {
			addStyleHit(fighter.style, now);
		}
		// Found before any damage: defeating the first target must not change who a bolt jumps to.
		const from = targets[0].actor.position();
		const jump = weapon.element === "storm" ? closestOther(battle, from, STORM_RADIUS, targets) : undefined;
		const echo = closestOther(battle, from, THUNDER_REACH, jump === undefined ? targets : [...targets, jump]);
		const run = battle.run.id;
		let first = 0;
		for (const enemy of targets) {
			if (!enemy.dead) {
				const amount = apply(enemy, move.power);
				first = first === 0 ? amount : first;
			}
		}
		if (jump !== undefined && !jump.dead) {
			apply(jump, move.power * STORM_POWER);
		}
		// The relic's jump is plain damage: it neither burns, stuns nor echoes again.
		const echoDamage = thunderDamage(fighter.relic, fighter.strikes, first);
		if (echo !== undefined && !echo.dead && echoDamage > 0 && run === battle.run.id) {
			deal(echo, echoDamage, false);
			hurtEnemy(battle, echo, echoDamage);
		}
		stealHealth(battle, player, fighter, dealt * (move.lifesteal + elementLifesteal(weapon.element)));
		battle.stateDirty = true;
	}
	showFx(battle, {
		userId: player.UserId,
		look: move.look,
		step: move.step,
		reach: shape.reach,
		arc: shape.arcDegrees,
		weapon: weapon.id,
		aim,
		hits,
	});
}

export function skillStrike(
	player: Player,
	fighter: Fighter,
	slot: 0 | 1,
): { skill: Strike; cooldown: number } | undefined {
	const data = getProfileData(player);
	if (data === undefined) {
		return undefined;
	}
	const skill = SKILLS[WEAPON_CLASSES[equippedWeapon(data.combat).class].skills[slot]];
	return {
		skill: {
			look: skill.vfx,
			shape: skill.shape,
			power: skill.power,
			step: 1,
			stunSeconds: skill.stunSeconds,
			knockback: skill.knockback,
			lifesteal: skill.lifesteal,
			skill: true,
		},
		cooldown: skill.cooldownSeconds * (1 - bonusesOf(fighter.blessings).focus),
	};
}

// ---------------------------------------------------------------- enemies

function nearestFighter(battle: Battle, from: Vector3): { position: Vector3; away: number } | undefined {
	let best: { position: Vector3; away: number } | undefined;
	for (const [player] of battle.fighters) {
		const body = bodyOf(player);
		if (body === undefined || !battle.inside(body.root.Position)) {
			continue;
		}
		const away = body.root.Position.sub(from).Magnitude;
		if (best === undefined || away < best.away) {
			best = { position: body.root.Position, away };
		}
	}
	return best;
}

/** The beacons of allies close to this player (never their own). */
function beaconsNear(battle: Battle, player: Player, at: Vector3) {
	const nearby = [];
	for (const [other, fighter] of battle.fighters) {
		const body = other === player ? undefined : bodyOf(other);
		if (body !== undefined && body.root.Position.sub(at).Magnitude <= BEACON_REACH) {
			nearby.push(fighter.relic);
		}
	}
	return beaconReduction(nearby);
}

function hurtFighter(battle: Battle, player: Player, fighter: Fighter, humanoid: Humanoid, amount: number): void {
	if (amount >= humanoid.Health) {
		const used = `${player.UserId}:${battle.run.id}`;
		const share = secondWind(fighter.relic, battle.secondWindUsed.has(used));
		if (share !== undefined) {
			battle.secondWindUsed.add(used);
			// Before the damage: once health reaches zero the character is already gone.
			humanoid.Health = math.max(1, humanoid.MaxHealth * share);
			return;
		}
	}
	humanoid.TakeDamage(amount);
}

/** Damage from an enemy to a fighter after guard, armor and beacons. Used by blows and by fire. */
function woundFighter(battle: Battle, player: Player, fighter: Fighter, body: Body, raw: number): void {
	const guarded = raw * (1 - bonusesOf(fighter.blessings).guard);
	const amount = armorHit(player, guarded) * (1 - beaconsNear(battle, player, body.root.Position));
	hurtFighter(battle, player, fighter, body.humanoid, amount);
	breakStyle(fighter.style);
	battle.stateDirty = true;
}

interface Fire {
	readonly run: number;
	readonly points: Vector3[];
	readonly radius: number;
	readonly until: number;
	nextTick: number;
	/** Damage of one tick. */
	readonly damage: number;
}

/** Fire left by bombs, per battle. A new run (a reset) drops the old fires: they carry the run they belong to. */
const fires = new WeakMap<Battle, Fire[]>();

function startFire(battle: Battle, enemy: Enemy, points: Vector3[], radius: number, now: number): void {
	const list = fires.get(battle) ?? [];
	list.push({
		run: battle.run.id,
		points,
		radius,
		until: now + FIRE_SECONDS,
		nextTick: now + FIRE_TICK_SECONDS,
		damage: enemy.damage * FIRE_TICK_SHARE,
	});
	fires.set(battle, list);
	for (const [player] of battle.fighters) {
		fireClient(ARENA_TELEGRAPH_REMOTE, player, points, radius, FIRE_SECONDS, "fire");
	}
}

function stepFires(battle: Battle, now: number): void {
	const list = fires.get(battle);
	if (list === undefined) {
		return;
	}
	const alive: Fire[] = [];
	for (const fire of list) {
		if (fire.run !== battle.run.id || now > fire.until) {
			continue;
		}
		alive.push(fire);
		if (now < fire.nextTick) {
			continue;
		}
		fire.nextTick = now + FIRE_TICK_SECONDS;
		for (const [player, fighter] of battle.fighters) {
			const body = bodyOf(player);
			if (body === undefined || !battle.inside(body.root.Position) || isInvulnerable(fighter.actions, now)) {
				continue;
			}
			const at = body.root.Position;
			if (fire.points.some((point) => new Vector3(at.X - point.X, 0, at.Z - point.Z).Magnitude <= fire.radius)) {
				woundFighter(battle, player, fighter, body, fire.damage);
			}
		}
	}
	fires.set(battle, alive);
}

/** The damage factor an enemy gets from living buffers of its species near it (1 = none). */
function auraOf(battle: Battle, enemy: Enemy): number {
	const species = ENEMIES[enemy.kind].species;
	const at = enemy.actor.position();
	let factor = 1;
	for (const other of battle.run.enemies) {
		const buff = ENEMIES[other.kind].buff;
		if (buff !== undefined && other !== enemy && !other.dead && buff.species === species) {
			const here = other.actor.position();
			factor = math.max(factor, buffFactor(buff, { x: at.X, z: at.Z }, [{ x: here.X, z: here.Z }]));
		}
	}
	return factor;
}

function landStrike(battle: Battle, enemy: Enemy, pending: NonNullable<Enemy["strike"]>, now: number): void {
	for (const [player, fighter] of battle.fighters) {
		const body = bodyOf(player);
		// Only those who were shown the warning. Position is checked now: walking out or dodging both work.
		if (
			!pending.warned.has(player) ||
			body === undefined ||
			!battle.inside(body.root.Position) ||
			isInvulnerable(fighter.actions, now)
		) {
			continue;
		}
		const at = body.root.Position;
		const hit = pending.points.some(
			(point) => new Vector3(at.X - point.X, 0, at.Z - point.Z).Magnitude <= pending.radius,
		);
		if (hit) {
			woundFighter(battle, player, fighter, body, enemy.damage * pending.share * auraOf(battle, enemy));
		}
	}
}

function spotOf(at: Vector3): Spot {
	return { x: at.X, z: at.Z };
}

function fighterSpots(battle: Battle): Spot[] {
	const spots: Spot[] = [];
	for (const [player] of battle.fighters) {
		const body = bodyOf(player);
		if (body !== undefined) {
			spots.push(spotOf(body.root.Position));
		}
	}
	return spots;
}

function startStrike(battle: Battle, enemy: Enemy, victim: Vector3, now: number): void {
	const def = ENEMIES[enemy.kind];
	const { center, radius: placeRadius } = battle.place();
	const onFloor = (at: Vector3) => new Vector3(at.X, center.Y + 3, at.Z);
	const own = enemy.actor.position();
	const phase = def.phases?.[enemy.phase];
	const attackList = phase?.attacks ?? def.attacks;
	const pattern =
		enemy.patterns === undefined
			? (phase?.pattern ?? (phase?.attacks !== undefined ? undefined : def.pattern))
			: enemy.patterns[math.floor(enemy.attacks / 3) % enemy.patterns.size()];
	let points: Vector3[];
	let radius = def.attackRadius;
	let windup = def.windupSeconds;
	let share = 1;
	let dash: Vector3 | undefined;
	let shape: TelegraphShape = "circle";
	if (pattern !== undefined) {
		const attack = bossAttack(
			{
				pattern,
				attacks: enemy.attacks,
				healthShare: enemy.health / enemy.maxHealth,
				attackRadius: def.attackRadius,
				own: spotOf(own),
				victim: spotOf(victim),
				fighters: fighterSpots(battle),
				arena: { center: spotOf(center), radius: placeRadius },
			},
			roll,
		);
		points = attack.points.map((spot) => onFloor(new Vector3(spot.x, 0, spot.z)));
		radius = attack.radius;
		windup += attack.extraWindup;
	} else if (attackList !== undefined && attackList.size() > 0) {
		// A mob with its own attack list uses them in turn; a line is a lane of circles from the mob to the victim.
		const attack = attackList[enemy.attacks % attackList.size()];
		const lane =
			attack.shape === "line" ? laneCircles(spotOf(own), spotOf(victim), attack.reach, attack.width) : undefined;
		if (lane !== undefined && lane.points.size() > 0) {
			points = lane.points.map((spot) => onFloor(new Vector3(spot.x, 0, spot.z)));
			radius = lane.radius;
			shape = "lane";
			if (def.traits?.includes("charge") === true) {
				const finish = dashEnd(spotOf(own), spotOf(victim), attack.reach, {
					center: spotOf(center),
					radius: placeRadius,
				});
				dash = new Vector3(finish.x, own.Y, finish.z);
			}
		} else if (attack.shape === "line") {
			// A line that cannot be drawn (a bad position) is skipped, not turned into a circle as long as the line.
			enemy.nextAttackAt = now + 1;
			return;
		} else {
			// A ranged mob stands away from its victim, so even its circle is aimed at the victim.
			const aimed =
				attack.aim === "victim" ||
				(attack.aim === undefined && (def.behaviour === "spit" || def.traits?.includes("ranged") === true));
			points = [onFloor(aimed ? victim : own)];
			radius = attack.reach;
		}
		windup = attack.windupSeconds;
		share = attack.damageShare;
	} else {
		points = [onFloor(def.behaviour === "spit" ? victim : own)];
	}
	enemy.attacks += 1;
	const warned = new Set<Player>();
	enemy.strike = { at: now + windup, points, radius, share, dash, warned };
	enemy.nextAttackAt = now + windup + def.cooldownSeconds;
	// A lane is drawn as one box, so only its two ends travel; the hit check keeps every circle.
	const shownPoints = shape === "lane" ? [points[0], points[points.size() - 1]] : points;
	for (const [player] of battle.fighters) {
		warned.add(player);
		fireClient(ARENA_TELEGRAPH_REMOTE, player, shownPoints, radius, windup, shape);
	}
}

function stepEnemy(battle: Battle, enemy: Enemy, now: number): void {
	if (enemy.dead) {
		return;
	}
	const burn = enemy.burn;
	if (burn !== undefined && now >= burn.nextTick) {
		burn.nextTick = now + 0.5;
		if (now > burn.until) {
			enemy.burn = undefined;
		}
		// Fire counts as taking part too, or a fire weapon would earn less than its damage.
		const burner = battle.fighters.get(burn.by);
		if (burner !== undefined) {
			burner.damageThisWave += math.min(burn.perTick, enemy.health);
		}
		hurtEnemy(battle, enemy, burn.perTick);
		// The burn may have defeated it.
		if (!battle.run.enemies.has(enemy)) {
			return;
		}
	}
	const def = ENEMIES[enemy.kind];
	if (def.summons !== undefined) {
		tendSummons(battle, enemy, def.summons, now);
	}
	if (def.phases !== undefined) {
		enterPhase(battle, enemy, def.phases);
	}
	const own = enemy.actor.position();
	const victim = nearestFighter(battle, own);
	if (victim !== undefined) {
		const toward = new Vector3(victim.position.X - own.X, 0, victim.position.Z - own.Z);
		if (toward.Magnitude > 0.1) {
			enemy.facing = toward.Unit;
		}
	}
	if (enemy.strike !== undefined && now > enemy.strike.at + STRIKE_EXPIRES_AFTER) {
		enemy.strike = undefined;
	}
	// A skill's push carries the enemy for a moment; nothing else steers it meanwhile.
	if (enemy.knock !== undefined) {
		if (now < enemy.knock.until) {
			enemy.actor.move(enemy.knock.goal, KNOCKBACK_SPEED, victim?.position ?? enemy.knock.goal);
			return;
		}
		enemy.knock = undefined;
	}
	if (enemy.dash !== undefined) {
		const left = new Vector3(enemy.dash.goal.X - own.X, 0, enemy.dash.goal.Z - own.Z).Magnitude;
		if (now < enemy.dash.until && left > 1.5 && now >= enemy.stunnedUntil) {
			enemy.actor.move(enemy.dash.goal, CHARGE_SPEED, enemy.dash.goal);
			return;
		}
		enemy.dash = undefined;
	}
	if (victim === undefined || now < enemy.stunnedUntil) {
		enemy.actor.move(own, 0, victim?.position ?? own);
		return;
	}
	const pending = enemy.strike;
	if (pending !== undefined) {
		enemy.actor.move(own, 0, victim.position);
		if (now >= pending.at) {
			enemy.strike = undefined;
			landStrike(battle, enemy, pending, now);
			if (ENEMIES[enemy.kind].traits?.includes("bomber") === true) {
				startFire(battle, enemy, pending.points, pending.radius, now);
			}
			if (pending.dash !== undefined) {
				// The blow ends the warning; the run is the mob crossing the lane it just marked.
				const reach = new Vector3(pending.dash.X - own.X, 0, pending.dash.Z - own.Z).Magnitude;
				enemy.dash = { goal: pending.dash, until: now + reach / CHARGE_SPEED + 0.3 };
			}
		}
		return;
	}
	if (victim.away <= def.attackRange && now >= enemy.nextAttackAt) {
		startStrike(battle, enemy, victim.position, now);
		return;
	}
	const keep =
		def.behaviour === "spit" || def.traits?.includes("ranged") === true
			? def.attackRange * 0.6
			: enemy.actor.radius + 2;
	const flying = def.traits?.includes("flyer") === true;
	const around = flying
		? orbitSpot({ x: victim.position.X, z: victim.position.Z }, keep, enemy.angle, now, FLYER_ORBIT_SPEED)
		: undefined;
	const side = new Vector3(math.cos(enemy.angle) * keep, 0, math.sin(enemy.angle) * keep);
	const wanted =
		around !== undefined
			? new Vector3(around.x, own.Y, around.z)
			: new Vector3(victim.position.X, own.Y, victim.position.Z).add(side);
	const { center, radius } = battle.place();
	const goal = new Vector3(
		math.clamp(wanted.X, center.X - radius, center.X + radius),
		wanted.Y,
		math.clamp(wanted.Z, center.Z - radius, center.Z + radius),
	);
	const mutation = enemy.mutation === undefined ? 1 : MUTATIONS[enemy.mutation].speed;
	const slow = now < enemy.slowedUntil ? 1 - FROST_SLOW : 1;
	enemy.actor.move(goal, def.speed * mutation * slow * battle.enemySpeed(), victim.position);
}

export function stepEnemies(battle: Battle, now: number): void {
	const [fireOk, fireErr] = pcall(stepFires, battle, now);
	if (!fireOk) {
		warn(`[battle] fire step failed: ${fireErr}`);
	}
	const startedRun = battle.run.id;
	const active: Enemy[] = [];
	for (const enemy of battle.run.enemies) {
		active.push(enemy);
	}
	for (const enemy of active) {
		if (battle.run.id !== startedRun) {
			return;
		}
		// One broken enemy must not stop the others.
		const [ok, err] = pcall(stepEnemy, battle, enemy, now);
		if (!ok) {
			warn(`[battle] enemy step failed: ${err}`);
		}
	}
}

/** Server time, for countdowns the clients draw. */
export function serverNow(): number {
	return Workspace.GetServerTimeNow();
}
