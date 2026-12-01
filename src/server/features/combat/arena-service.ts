// The arena run on the server: who is in it, waves, enemies, damage both ways and rewards (decision 074).
// The server owns every number; clients only get what they need to draw.
import { Players, Workspace } from "@rbxts/services";
import { ARENA } from "shared/config/arena";
import { ENEMIES, MUTATIONS } from "shared/config/enemies";
import { SKILLS, WEAPON_CLASSES, AttackShape } from "shared/config/weapons";
import {
	ActionState,
	ARENA_STATE_REMOTE,
	ARENA_TELEGRAPH_REMOTE,
	ArenaView,
	BURN_SECONDS,
	BURN_SHARE,
	COMBAT_FX_REMOTE,
	CombatFx,
	FROST_SECONDS,
	FROST_SLOW,
	FxHit,
	HEAL_CAP_PER_SECOND,
	HELPER_DAMAGE_SHARE,
	OUTSIDE_VIEW,
	STORM_POWER,
	STORM_RADIUS,
	addBlessing,
	addStyleHit,
	bonusesOf,
	breakStyle,
	Spot,
	bossAttack,
	buildWave,
	canProgress,
	recordAfter,
	tookPart,
	checkpointWave,
	equippedWeapon,
	isInvulnerable,
	masteryLevel,
	modifierAt,
	temperOf,
	newActionState,
	newStyleState,
	offerBlessings,
	offersBlessing,
	rollDamage,
	selectTargets,
	styleRank,
	waveReward,
} from "shared/features/combat";
import { text } from "shared/features/i18n";
import {
	BOSS_CORE_BAG_BONUS,
	BOSS_CORE_LINE_SPEED,
	addXp,
	bossCores,
	coreKind,
	xpForEnemy,
} from "shared/features/progress";
import { formatMoney, formatPercent } from "shared/lib/format";
import { MAX_COUNTER } from "shared/lib/repair";
import { lastHonestPosition, teleportCharacter } from "server/features/movement";
import { armorHit, grantArmorDrop } from "server/features/armor";
import { trackQuest } from "server/features/quests";
import { getProfileData, markDirty } from "server/features/profile";
import { notify } from "server/lib/notify";
import { declareClientEvent, declareUnreliableClientEvent, fireClient, logAbuse } from "server/lib/remotes";
import { arenaPlace, insideArena } from "./arena-place";
import { Enemy, Fighter, Run } from "./arena-types";
import { spawnEnemyActor } from "./enemy-actor";
import { holdWeapon, removeWeapon } from "./weapon-visual";

const TICK = 0.1;
const STATE_EVERY_SECONDS = 0.5;
/** Counted from the last entry or exit, so hopping out and in cannot be used to reset a fight. */
const ENTER_COOLDOWN = 8;
/** Higher than this above the floor no attack counts: nobody fights hovering out of the enemies' reach. */
const MAX_ATTACK_HEIGHT = 14;
/** A fighter who just arrived is not thrown out while their device still reports the old spot. */
const ARRIVAL_GRACE = 4;

const random = new Random();
const fighters = new Map<Player, Fighter>();
const entering = new Set<Player>();
const lastEnterAt = new Map<Player, number>();
/** Cooldowns outlive a fight: leaving and coming back does not refresh skills or the dodge. */
const actionsOf = new Map<Player, ActionState>();
/** The run and wave a player walked out of: no way back into that same wave. */
const leftAt = new Map<Player, { run: number; wave: number }>();
/** This many waves in a row without taking part and the player is sent home, so nobody holds the arena idle. */
const MAX_IDLE_WAVES = 3;
const run: Run = {
	id: 0,
	wave: 1,
	phase: "break",
	breakEndsAt: 0,
	enemies: new Set(),
	waveHealth: 0,
	mutationBonus: 0,
};
let fxEvent: UnreliableRemoteEvent | undefined;
let stateDirty = false;

const roll = () => random.NextNumber();
/** Today's arena rule, the same on every server. */
const today = () => modifierAt(os.time());

interface Body {
	readonly character: Model;
	readonly humanoid: Humanoid;
	readonly root: BasePart;
}

function bodyOf(player: Player): Body | undefined {
	const character = player.Character;
	const humanoid = character?.FindFirstChildOfClass("Humanoid");
	const root = character?.FindFirstChild("HumanoidRootPart");
	if (character === undefined || humanoid === undefined || root === undefined || !root.IsA("BasePart")) {
		return undefined;
	}
	return humanoid.Health > 0 ? { character, humanoid, root } : undefined;
}

// ---------------------------------------------------------------- what the client sees

function viewOf(fighter: Fighter): ArenaView {
	let boss: ArenaView["boss"];
	for (const enemy of run.enemies) {
		if (ENEMIES[enemy.kind].boss) {
			boss = { id: enemy.kind, health: math.ceil(enemy.health), maxHealth: enemy.maxHealth };
		}
	}
	const now = os.clock();
	const combo = now <= fighter.style.expiresAt ? fighter.style.hits : 0;
	return {
		inside: true,
		phase: run.phase,
		wave: run.wave,
		modifier: today().id,
		enemiesLeft: run.enemies.size(),
		startsIn: run.phase === "break" ? math.max(0, math.ceil(run.breakEndsAt - now)) : 0,
		boss,
		offer: [...fighter.offer],
		blessings: { ...fighter.blessings },
		combo,
		rank: styleRank(combo).rank,
	};
}

function sendStates(): void {
	stateDirty = false;
	for (const [player, fighter] of fighters) {
		fireClient(ARENA_STATE_REMOTE, player, viewOf(fighter));
	}
}

function showFx(fx: CombatFx): void {
	for (const [player] of fighters) {
		fxEvent?.FireClient(player, fx);
	}
}

// ---------------------------------------------------------------- the run

function clearEnemies(): void {
	for (const enemy of run.enemies) {
		enemy.dead = true;
		enemy.actor.destroy();
	}
	run.enemies.clear();
}

function resetRun(): void {
	run.id += 1;
	clearEnemies();
	run.phase = "break";
	run.mutationBonus = 0;
}

function startBreak(seconds: number): void {
	run.phase = "break";
	run.breakEndsAt = os.clock() + seconds;
	stateDirty = true;
}

function startWave(): void {
	// An unpicked blessing is taken for the player, so nobody loses one by standing still.
	for (const [, fighter] of fighters) {
		if (fighter.offer.size() > 0) {
			addBlessing(fighter.blessings, fighter.offer[0]);
			fighter.offer = [];
		}
		fighter.hitsThisWave = 0;
		fighter.damageThisWave = 0;
		if (os.clock() > fighter.style.expiresAt) {
			breakStyle(fighter.style);
		}
		fighter.style.best = fighter.style.hits;
	}
	run.phase = "fight";
	run.mutationBonus = 0;
	run.waveHealth = 0;
	const { center, radius } = arenaPlace();
	const spawns = buildWave(run.wave, fighters.size(), roll, today().mutations);
	// A boss with a trick of its own says what it is, so the first defeat is not a puzzle.
	if (spawns.some((spawn) => ENEMIES[spawn.enemy].pattern === "safeField")) {
		for (const [player] of fighters) {
			notify(player, text("arena.safeHint"), "info");
		}
	}
	spawns.forEach((spawn, index) => {
		// A ring around the middle: enemies come to the players, nobody has to run looking for them.
		const angle = (index / spawns.size()) * math.pi * 2 + roll();
		const away = math.min(radius - 6, 34);
		const height = ENEMIES[spawn.enemy].size * 0.4 + 0.5;
		const position = center.add(new Vector3(math.cos(angle) * away, height, math.sin(angle) * away));
		const actor = spawnEnemyActor(spawn.enemy, spawn.mutation, position);
		run.waveHealth += spawn.health;
		run.enemies.add({
			kind: spawn.enemy,
			mutation: spawn.mutation,
			maxHealth: spawn.health,
			health: spawn.health,
			damage: spawn.damage,
			actor,
			angle,
			dead: false,
			stunnedUntil: 0,
			slowedUntil: 0,
			// A moment to see the wave before the first attack.
			nextAttackAt: os.clock() + 1.5 + roll(),
			attacks: 0,
			helpers: new Map(),
		});
	});
	stateDirty = true;
}

/** Tells the player what a boss wave has just added to their plot, once per core. */
function announceCores(player: Player, before: number, after: number): void {
	for (let core = before + 1; core <= after; core++) {
		const line = coreKind(core) === "line";
		const value = formatPercent(line ? BOSS_CORE_LINE_SPEED : BOSS_CORE_BAG_BONUS);
		notify(player, text(line ? "cores.litLine" : "cores.litBag", { n: core, value }), "success");
	}
}

function payWave(): void {
	for (const [player, fighter] of fighters) {
		const data = getProfileData(player);
		const body = bodyOf(player);
		if (data === undefined || body === undefined || !insideArena(body.root.Position)) {
			continue;
		}
		if (
			fighter.paidFromWave > run.wave ||
			!tookPart(fighter.hitsThisWave, fighter.damageThisWave, run.waveHealth)
		) {
			notify(player, text("arena.noReward"), "info");
			fighter.idleWaves += fighter.paidFromWave > run.wave ? 0 : 1;
			continue;
		}
		fighter.idleWaves = 0;
		if (!canProgress(run.wave, data.combat.bestWave)) {
			notify(player, text("arena.tooHigh"), "info");
			continue;
		}
		const rank = styleRank(fighter.style.best);
		const base = waveReward(run.wave, rank.money, bonusesOf(fighter.blessings).greed, run.mutationBonus);
		const money = math.floor(base * today().money);
		data.money = math.min(data.money + money, MAX_COUNTER);
		data.stats.totalEarned = math.min(data.stats.totalEarned + money, MAX_COUNTER);
		const coresBefore = bossCores(data.combat.bestWave);
		data.combat.bestWave = recordAfter(run.wave, data.combat.bestWave);
		announceCores(player, coresBefore, bossCores(data.combat.bestWave));
		markDirty(player);
		trackQuest(player, "arenaWaves", 1);
		trackQuest(player, "earnMoney", money);
		notify(
			player,
			text("arena.waveCleared", { wave: run.wave, money: formatMoney(money), rank: rank.rank }),
			"success",
		);
	}
}

function waveCleared(): void {
	payWave();
	const blessed = offersBlessing(run.wave);
	for (const [player, fighter] of fighters) {
		const body = bodyOf(player);
		if (body !== undefined) {
			const heal = body.humanoid.MaxHealth * ARENA.healBetweenWaves;
			body.humanoid.Health = math.min(body.humanoid.MaxHealth, body.humanoid.Health + heal);
		}
		if (blessed) {
			fighter.offer = offerBlessings(fighter.blessings, roll);
		}
	}
	run.wave = math.min(run.wave + 1, ARENA.maxWave);
	const idle: Player[] = [];
	for (const [player, fighter] of fighters) {
		if (fighter.idleWaves >= MAX_IDLE_WAVES) {
			idle.push(player);
		}
	}
	for (const player of idle) {
		notify(player, text("arena.idle"), "info");
		removeFighter(player, true);
	}
	if (fighters.size() === 0) {
		return;
	}
	startBreak(blessed ? ARENA.blessingBreakSeconds : ARENA.breakSeconds);
}

// ---------------------------------------------------------------- damage

/** Healing from lifesteal and the leech blessing, capped per second so it never makes a player unkillable. */
function stealHealth(player: Player, fighter: Fighter, amount: number): void {
	const body = bodyOf(player);
	// Their own last hit may have ended the wave and sent them home.
	if (body === undefined || amount <= 0 || fighters.get(player) !== fighter) {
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

function defeat(enemy: Enemy): void {
	// Marked first: a second hit in the same frame must not pay again.
	enemy.dead = true;
	run.enemies.delete(enemy);
	enemy.actor.destroy();
	const change = enemy.mutation === undefined ? undefined : MUTATIONS[enemy.mutation];
	run.mutationBonus += change?.moneyBonus ?? 0;
	const essence = math.floor(ENEMIES[enemy.kind].essence * (change?.essence ?? 1) * today().essence + 0.5);
	for (const [player, help] of enemy.helpers) {
		const data = getProfileData(player);
		const fighter = fighters.get(player);
		const body = bodyOf(player);
		if (data === undefined || fighter === undefined || body === undefined || !insideArena(body.root.Position)) {
			continue;
		}
		if (help.damage < enemy.maxHealth * HELPER_DAMAGE_SHARE || !canProgress(run.wave, data.combat.bestWave)) {
			continue;
		}
		const classId = help.classId;
		data.combat.essence = math.min(data.combat.essence + essence, MAX_COUNTER);
		const gained = addXp(data.xp, xpForEnemy(enemy.kind, enemy.mutation));
		data.xp = gained.xp;
		if (gained.reached !== undefined) {
			notify(player, text("progress.levelUp", { level: gained.reached }), "success");
		}
		const before = data.combat.mastery[classId] ?? 0;
		data.combat.mastery[classId] = math.min(before + 1, MAX_COUNTER);
		if (masteryLevel(before + 1) > masteryLevel(before)) {
			notify(player, text("combat.masteryUp", { level: masteryLevel(before + 1) }), "success");
		}
		grantArmorDrop(player, data, enemy.kind, enemy.mutation !== undefined, run.wave);
		markDirty(player);
		trackQuest(player, "slay", 1);
		stealHealth(player, fighter, bonusesOf(fighter.blessings).leech);
	}
	stateDirty = true;
	if (run.enemies.size() === 0 && run.phase === "fight") {
		waveCleared();
	}
}

function hurtEnemy(enemy: Enemy, amount: number): void {
	if (enemy.dead) {
		return;
	}
	enemy.health -= amount;
	if (enemy.health <= 0) {
		defeat(enemy);
	} else {
		enemy.actor.showHealth(enemy.health / enemy.maxHealth);
		if (ENEMIES[enemy.kind].boss) {
			stateDirty = true;
		}
	}
}

export interface Strike {
	readonly look: CombatFx["look"];
	readonly shape: AttackShape;
	readonly power: number;
	readonly step: number;
	readonly stunSeconds: number;
	readonly lifesteal: number;
}

/** One attack or skill of a fighter that already passed its cooldown. */
export function strike(player: Player, fighter: Fighter, move: Strike): void {
	const data = getProfileData(player);
	const body = bodyOf(player);
	if (data === undefined || body === undefined) {
		return;
	}
	// The character's position comes from the client; hits only count while it is really in the arena.
	if (!insideArena(body.root.Position)) {
		logAbuse(player, "attack from outside the arena");
		return;
	}
	if (body.root.Position.Y - arenaPlace().center.Y > MAX_ATTACK_HEIGHT) {
		return;
	}
	const weapon = equippedWeapon(data.combat);
	const weaponClass = WEAPON_CLASSES[weapon.class];
	const bonuses = bonusesOf(fighter.blessings);
	const mastery = masteryLevel(data.combat.mastery[weapon.class] ?? 0);
	const origin = body.root.Position;
	const candidates: Array<{ target: Enemy; position: { x: number; z: number }; radius: number }> = [];
	for (const enemy of run.enemies) {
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
		hits.push({ position: enemy.actor.position(), damage: damage.amount, crit: damage.crit });
		const real = math.min(damage.amount, enemy.health);
		dealt += real;
		fighter.damageThisWave += real;
		enemy.helpers.set(player, { classId: weapon.class, damage: (enemy.helpers.get(player)?.damage ?? 0) + real });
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
		hurtEnemy(enemy, damage.amount);
	};

	if (targets.size() > 0) {
		fighter.hitsThisWave += 1;
		addStyleHit(fighter.style, now);
		// Found before any damage: defeating the first target must not change who the bolt jumps to.
		let jump: Enemy | undefined;
		if (weapon.element === "storm") {
			const from = targets[0].actor.position();
			let closest = STORM_RADIUS;
			for (const enemy of run.enemies) {
				const away = enemy.actor.position().sub(from).Magnitude;
				if (!targets.includes(enemy) && away <= closest) {
					closest = away;
					jump = enemy;
				}
			}
		}
		for (const enemy of targets) {
			if (!enemy.dead) {
				apply(enemy, move.power);
			}
		}
		if (jump !== undefined && !jump.dead) {
			apply(jump, move.power * STORM_POWER);
		}
		stealHealth(player, fighter, dealt * move.lifesteal);
		stateDirty = true;
	}
	showFx({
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
			lifesteal: skill.lifesteal,
		},
		cooldown: skill.cooldownSeconds * (1 - bonusesOf(fighter.blessings).focus),
	};
}

// ---------------------------------------------------------------- enemies

function nearestFighter(from: Vector3): { player: Player; position: Vector3; away: number } | undefined {
	let best: { player: Player; position: Vector3; away: number } | undefined;
	for (const [player] of fighters) {
		const body = bodyOf(player);
		if (body === undefined || !insideArena(body.root.Position)) {
			continue;
		}
		const away = body.root.Position.sub(from).Magnitude;
		if (best === undefined || away < best.away) {
			best = { player, position: body.root.Position, away };
		}
	}
	return best;
}

function landStrike(enemy: Enemy, points: Vector3[], radius: number, now: number): void {
	for (const [player, fighter] of fighters) {
		const body = bodyOf(player);
		// Checked now, not when the circle appeared: walking out or dodging both work.
		if (body === undefined || !insideArena(body.root.Position) || isInvulnerable(fighter.actions, now)) {
			continue;
		}
		const at = body.root.Position;
		const hit = points.some((point) => new Vector3(at.X - point.X, 0, at.Z - point.Z).Magnitude <= radius);
		if (hit) {
			body.humanoid.TakeDamage(armorHit(player, enemy.damage * (1 - bonusesOf(fighter.blessings).guard)));
			breakStyle(fighter.style);
			stateDirty = true;
		}
	}
}

function startStrike(enemy: Enemy, victim: Vector3, now: number): void {
	const def = ENEMIES[enemy.kind];
	const floor = arenaPlace().center.Y;
	const onFloor = (at: Vector3) => new Vector3(at.X, floor + 3, at.Z);
	const own = enemy.actor.position();
	let points: Vector3[];
	let radius = def.attackRadius;
	let windup = def.windupSeconds;
	if (def.pattern !== undefined) {
		const attack = bossAttack(
			{
				pattern: def.pattern,
				attacks: enemy.attacks,
				healthShare: enemy.health / enemy.maxHealth,
				attackRadius: def.attackRadius,
				own: spotOf(own),
				victim: spotOf(victim),
				fighters: fighterSpots(),
				arena: { center: spotOf(arenaPlace().center), radius: arenaPlace().radius },
			},
			roll,
		);
		points = attack.points.map((spot) => onFloor(new Vector3(spot.x, 0, spot.z)));
		radius = attack.radius;
		windup += attack.extraWindup;
	} else {
		points = [onFloor(def.behaviour === "spit" ? victim : own)];
	}
	enemy.attacks += 1;
	enemy.strike = { at: now + windup, points, radius };
	enemy.nextAttackAt = now + windup + def.cooldownSeconds;
	for (const [player] of fighters) {
		fireClient(ARENA_TELEGRAPH_REMOTE, player, points, radius, windup);
	}
}

function spotOf(at: Vector3): Spot {
	return { x: at.X, z: at.Z };
}

function fighterSpots(): Spot[] {
	const spots: Spot[] = [];
	for (const [player] of fighters) {
		const body = bodyOf(player);
		if (body !== undefined) {
			spots.push(spotOf(body.root.Position));
		}
	}
	return spots;
}

function stepEnemy(enemy: Enemy, now: number): void {
	if (enemy.dead) {
		return;
	}
	const burn = enemy.burn;
	if (burn !== undefined && now >= burn.nextTick) {
		burn.nextTick = now + 0.5;
		if (now > burn.until) {
			enemy.burn = undefined;
		}
		hurtEnemy(enemy, burn.perTick);
		// The burn may have defeated it.
		if (!run.enemies.has(enemy)) {
			return;
		}
	}
	const def = ENEMIES[enemy.kind];
	const own = enemy.actor.position();
	const victim = nearestFighter(own);
	if (victim === undefined || now < enemy.stunnedUntil) {
		enemy.actor.move(own, 0, victim?.position ?? own);
		return;
	}
	const pending = enemy.strike;
	if (pending !== undefined) {
		enemy.actor.move(own, 0, victim.position);
		if (now >= pending.at) {
			enemy.strike = undefined;
			landStrike(enemy, pending.points, pending.radius, now);
		}
		return;
	}
	if (victim.away <= def.attackRange && now >= enemy.nextAttackAt) {
		startStrike(enemy, victim.position, now);
		return;
	}
	const keep = def.behaviour === "spit" ? def.attackRange * 0.6 : enemy.actor.radius + 2;
	const side = new Vector3(math.cos(enemy.angle) * keep, 0, math.sin(enemy.angle) * keep);
	const wanted = new Vector3(victim.position.X, own.Y, victim.position.Z).add(side);
	const { center, radius } = arenaPlace();
	const goal = new Vector3(
		math.clamp(wanted.X, center.X - radius, center.X + radius),
		wanted.Y,
		math.clamp(wanted.Z, center.Z - radius, center.Z + radius),
	);
	const mutation = enemy.mutation === undefined ? 1 : MUTATIONS[enemy.mutation].speed;
	const slow = now < enemy.slowedUntil ? 1 - FROST_SLOW : 1;
	enemy.actor.move(goal, def.speed * mutation * slow * today().speed, victim.position);
}

// ---------------------------------------------------------------- entering and leaving

export function fighterOf(player: Player): Fighter | undefined {
	return fighters.get(player);
}

export function arenaPhase(): Run["phase"] {
	return run.phase;
}

/** Puts the equipped weapon in the hand again (after forging or switching between waves). */
export function refreshWeapon(player: Player): void {
	const data = getProfileData(player);
	const character = player.Character;
	if (fighters.has(player) && data !== undefined && character !== undefined) {
		holdWeapon(character, equippedWeapon(data.combat));
	}
}

function removeFighter(player: Player, sendBack: boolean): void {
	const fighter = fighters.get(player);
	if (fighter === undefined) {
		return;
	}
	fighters.delete(player);
	lastEnterAt.set(player, os.clock());
	leftAt.set(player, { run: run.id, wave: run.wave });
	for (const enemy of run.enemies) {
		enemy.helpers.delete(player);
	}
	fighter.connections.forEach((connection) => connection.Disconnect());
	const character = player.Character;
	if (character !== undefined) {
		removeWeapon(character);
	}
	const body = bodyOf(player);
	if (body !== undefined) {
		// The arena starts everyone at full health; however they leave (fast travel too), they are never healthier
		// than when they came.
		body.humanoid.Health = math.min(body.humanoid.Health, fighter.healthBefore);
		if (sendBack) {
			teleportCharacter(player, fighter.returnTo);
		}
	}
	if (player.Parent !== undefined) {
		fireClient(ARENA_STATE_REMOTE, player, OUTSIDE_VIEW);
	}
	if (fighters.size() === 0) {
		resetRun();
	}
	stateDirty = true;
}

export function leaveArena(player: Player): void {
	removeFighter(player, true);
}

export function enterArena(player: Player): void {
	if (fighters.has(player) || entering.has(player) || bodyOf(player) === undefined) {
		return;
	}
	if (getProfileData(player) === undefined || os.clock() - (lastEnterAt.get(player) ?? -math.huge) < ENTER_COOLDOWN) {
		return;
	}
	if (fighters.size() + entering.size() >= ARENA.maxPlayers) {
		notify(player, text("arena.full"), "info");
		return;
	}
	const left = leftAt.get(player);
	if (run.phase === "fight" && left !== undefined && left.run === run.id && left.wave === run.wave) {
		notify(player, text("arena.notNow"), "info");
		return;
	}
	lastEnterAt.set(player, os.clock());
	entering.add(player);
	const { center } = arenaPlace();
	const spot = center.add(new Vector3(random.NextNumber(-8, 8), 4, random.NextNumber(-8, 8)));
	// This yields: everything is checked again afterwards.
	pcall(() => player.RequestStreamAroundAsync(spot, 3));
	entering.delete(player);
	const data = getProfileData(player);
	const body = bodyOf(player);
	// Only a position the movement check approved: otherwise Leave would be a free teleport for a cheater.
	const returnTo = lastHonestPosition(player);
	if (data === undefined || body === undefined || player.Parent === undefined) {
		return;
	}
	if (returnTo === undefined) {
		lastEnterAt.delete(player);
		notify(player, text("arena.notNow"), "info");
		return;
	}
	const actions = actionsOf.get(player) ?? newActionState();
	actionsOf.set(player, actions);
	const first = fighters.size() === 0;
	if (first) {
		resetRun();
		run.wave = checkpointWave(data.combat.bestWave);
	}
	const fighter: Fighter = {
		actions,
		style: newStyleState(),
		blessings: {},
		// A run from a checkpoint skips the early blessings, so one is offered at once.
		offer: run.wave > 1 ? offerBlessings({}, roll) : [],
		returnTo: returnTo.add(new Vector3(0, 1, 0)),
		enteredAt: os.clock(),
		paidFromWave: !first && run.phase === "fight" ? run.wave + 1 : run.wave,
		hitsThisWave: 0,
		damageThisWave: 0,
		idleWaves: 0,
		healthBefore: body.humanoid.Health,
		healSecond: 0,
		healed: 0,
		connections: [],
	};
	fighters.set(player, fighter);
	fighter.connections.push(
		body.humanoid.Died.Connect(() => {
			notify(player, text("arena.died", { wave: run.wave }), "info");
			removeFighter(player, false);
		}),
		player.CharacterRemoving.Connect(() => removeFighter(player, false)),
	);
	body.humanoid.UnequipTools();
	body.humanoid.Health = body.humanoid.MaxHealth;
	teleportCharacter(player, spot);
	holdWeapon(body.character, equippedWeapon(data.combat));
	if (first) {
		startBreak(ARENA.breakSeconds);
	}
	stateDirty = true;
}

export function pickBlessing(player: Player, id: string): void {
	const fighter = fighters.get(player);
	const picked = fighter?.offer.find((candidate) => candidate === id);
	if (fighter === undefined || picked === undefined) {
		return;
	}
	addBlessing(fighter.blessings, picked);
	fighter.offer = [];
	stateDirty = true;
}

/** Outside the arena this long counts as gone (a lag spike does not). */
const OUTSIDE_SECONDS = 3;

function hasLeft(fighter: Fighter, position: Vector3, now: number): boolean {
	if (insideArena(position)) {
		fighter.outsideSince = undefined;
		return false;
	}
	fighter.outsideSince ??= now;
	return now - fighter.outsideSince >= OUTSIDE_SECONDS;
}

function tick(): void {
	if (fighters.size() === 0) {
		return;
	}
	const now = os.clock();
	for (const [player, fighter] of fighters) {
		const body = bodyOf(player);
		// Fast travel or anything else that took the player away ends their part in the run.
		if (
			body !== undefined &&
			now - fighter.enteredAt > ARRIVAL_GRACE &&
			hasLeft(fighter, body.root.Position, now)
		) {
			removeFighter(player, false);
		} else if (body !== undefined) {
			// The pickaxe stays in the backpack while fighting.
			const tool = body.character.FindFirstChildOfClass("Tool");
			if (tool !== undefined) {
				body.humanoid.UnequipTools();
			}
		}
	}
	if (fighters.size() === 0) {
		return;
	}
	if (run.phase === "break") {
		if (now >= run.breakEndsAt) {
			startWave();
		}
		return;
	}
	const startedRun = run.id;
	const active: Enemy[] = [];
	for (const enemy of run.enemies) {
		active.push(enemy);
	}
	for (const enemy of active) {
		if (run.id !== startedRun) {
			return;
		}
		// One broken enemy must not stop the others.
		const [ok, err] = pcall(stepEnemy, enemy, now);
		if (!ok) {
			warn(`[arena] enemy step failed: ${err}`);
		}
	}
}

export function startArenaService(): void {
	declareClientEvent(ARENA_STATE_REMOTE);
	declareClientEvent(ARENA_TELEGRAPH_REMOTE);
	fxEvent = declareUnreliableClientEvent(COMBAT_FX_REMOTE);
	Players.PlayerRemoving.Connect((player) => {
		removeFighter(player, false);
		entering.delete(player);
		lastEnterAt.delete(player);
		actionsOf.delete(player);
		leftAt.delete(player);
	});
	task.spawn(() => {
		let nextState = 0;
		for (;;) {
			task.wait(TICK);
			const [ok, err] = pcall(tick);
			if (!ok) {
				warn(`[arena] tick failed: ${err}`);
			}
			// Changes go out at most ten times a second; the countdown refreshes twice a second.
			const now = Workspace.GetServerTimeNow();
			if (stateDirty || now >= nextState) {
				nextState = now + STATE_EVERY_SECONDS;
				const [sent, sendError] = pcall(sendStates);
				if (!sent) {
					warn(`[arena] state failed: ${sendError}`);
				}
			}
		}
	});
}
