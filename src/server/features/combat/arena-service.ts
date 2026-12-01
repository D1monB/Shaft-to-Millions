// The arena run on the server: who is in it, waves, enemies, damage both ways and rewards (decision 074).
// The server owns every number; clients only get what they need to draw.
import { Players } from "@rbxts/services";
import { ARENA } from "shared/config/arena";
import { ENEMIES, MUTATIONS } from "shared/config/enemies";
import {
	ARENA_STATE_REMOTE,
	ARENA_TELEGRAPH_REMOTE,
	ActionState,
	ArenaView,
	COMBAT_FX_REMOTE,
	HELPER_DAMAGE_SHARE,
	OUTSIDE_VIEW,
	addBlessing,
	bonusesOf,
	buildWave,
	canProgress,
	recordAfter,
	tookPart,
	breakStyle,
	checkpointWave,
	equippedWeapon,
	masteryLevel,
	modifierAt,
	newActionState,
	newStyleState,
	offerBlessings,
	offersBlessing,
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
import { activeRelic } from "shared/features/relics";
import { formatMoney, formatPercent } from "shared/lib/format";
import { MAX_COUNTER } from "shared/lib/repair";
import { lastHonestPosition, teleportCharacter } from "server/features/movement";
import { grantArmorDrop } from "server/features/armor";
import { trackQuest } from "server/features/quests";
import { getProfileData, markDirty } from "server/features/profile";
import { notify } from "server/lib/notify";
import { declareClientEvent, declareUnreliableClientEvent, fireClient } from "server/lib/remotes";
import { arenaPlace, insideArena } from "./arena-place";
import { Enemy, Fighter, Run } from "./arena-types";
import {
	Battle,
	battleOf,
	bodyOf,
	clearEnemies,
	registerBattle,
	roll,
	serverNow,
	spawnEnemies,
	stealHealth,
	stepEnemies,
	useFxEvent,
} from "./battle";
import { holdWeapon, removeWeapon } from "./weapon-visual";

const TICK = 0.1;
const STATE_EVERY_SECONDS = 0.5;
/** Counted from the last entry or exit, so hopping out and in cannot be used to reset a fight. */
const ENTER_COOLDOWN = 8;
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
/** Today's arena rule, the same on every server. */
const today = () => modifierAt(os.time());

const arena: Battle = {
	fighters,
	run,
	stateDirty: false,
	secondWindUsed: new Set(),
	place: arenaPlace,
	inside: (position) => insideArena(position),
	enemySpeed: () => today().speed,
	onDefeat: (enemy) => payKill(enemy),
};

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
	arena.stateDirty = false;
	for (const [player, fighter] of fighters) {
		fireClient(ARENA_STATE_REMOTE, player, viewOf(fighter));
	}
}

function resetRun(): void {
	run.id += 1;
	clearEnemies(arena);
	arena.secondWindUsed.clear();
	run.phase = "break";
	run.mutationBonus = 0;
}

function startBreak(seconds: number): void {
	run.phase = "break";
	run.breakEndsAt = os.clock() + seconds;
	arena.stateDirty = true;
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
	const spawns = buildWave(run.wave, fighters.size(), roll, today().mutations);
	// A boss with a trick of its own says what it is, so the first defeat is not a puzzle.
	if (spawns.some((spawn) => ENEMIES[spawn.enemy].pattern === "safeField")) {
		for (const [player] of fighters) {
			notify(player, text("arena.safeHint"), "info");
		}
	}
	spawnEnemies(arena, spawns);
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

// ---------------------------------------------------------------- rewards for one enemy

function payKill(enemy: Enemy): void {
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
		stealHealth(arena, player, fighter, bonusesOf(fighter.blessings).leech);
	}
	if (run.enemies.size() === 0 && run.phase === "fight") {
		waveCleared();
	}
}

// ---------------------------------------------------------------- entering and leaving

/** The fighter in any battle: the arena or a raid. */
export function fighterOf(player: Player): Fighter | undefined {
	return battleOf(player)?.fighters.get(player);
}

/** Puts the equipped weapon in the hand again (after forging or switching between waves). */
export function refreshWeapon(player: Player): void {
	const data = getProfileData(player);
	const character = player.Character;
	if (fighterOf(player) !== undefined && data !== undefined && character !== undefined) {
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
	arena.stateDirty = true;
}

export function leaveArena(player: Player): void {
	removeFighter(player, true);
}

export function enterArena(player: Player): void {
	// Never in the arena and a raid at once.
	if (battleOf(player) !== undefined || entering.has(player) || bodyOf(player) === undefined) {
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
	if (data === undefined || body === undefined || player.Parent === undefined || battleOf(player) !== undefined) {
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
		// The relic that comes in is the one that stays: it cannot be swapped in a fight.
		relic: activeRelic(data.relics),
		strikes: 0,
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
	arena.stateDirty = true;
}

export function pickBlessing(player: Player, id: string): void {
	const fighter = fighters.get(player);
	const picked = fighter?.offer.find((candidate) => candidate === id);
	if (fighter === undefined || picked === undefined) {
		return;
	}
	addBlessing(fighter.blessings, picked);
	fighter.offer = [];
	arena.stateDirty = true;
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
	stepEnemies(arena, now);
}

export function startArenaService(): void {
	declareClientEvent(ARENA_STATE_REMOTE);
	declareClientEvent(ARENA_TELEGRAPH_REMOTE);
	useFxEvent(declareUnreliableClientEvent(COMBAT_FX_REMOTE));
	registerBattle(arena);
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
			const now = serverNow();
			if (arena.stateDirty || now >= nextState) {
				nextState = now + STATE_EVERY_SECONDS;
				const [sent, sendError] = pcall(sendStates);
				if (!sent) {
					warn(`[arena] state failed: ${sendError}`);
				}
			}
		}
	});
}
