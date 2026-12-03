// Guardian raids on this server (docs/archive/briefs/raids-r1.md): parties, one raid at a time on its own floor, tokens.
// The server decides the roster, the difficulty and the pay; clients only send intent.
import { HttpService, Players } from "@rbxts/services";
import { ARENA } from "shared/config/combat/arena";
import { RAIDS, RAID_RULES, RAID_TIERS } from "shared/config/goals/raids";
import { ARENA_STATE_REMOTE, ArenaView, OUTSIDE_VIEW, buildWave, spawnOf, styleRank } from "shared/features/combat";
import { Text, text } from "shared/features/i18n";
import {
	PartyBook,
	RAID_RESULT_REMOTE,
	RaidResult,
	raidForTier,
	raidShares,
	recordTierWin,
	setPartyTier,
	tierUnlocked,
	RAID_STATE_REMOTE,
	RaidLobbyView,
	RaidRun,
	acceptInvite,
	countWin,
	createParty,
	declineInvite,
	findParty,
	floorHolder,
	newFloorTurns,
	takeFloor,
	waitForFloor,
	forgetPlayer,
	foughtGuardian,
	restLeft,
	invitePlayer,
	invitesOf,
	kickMember,
	leaveParty,
	newPartyBook,
	newRaidRun,
	payRaid,
	raidBossHealth,
	stepRaid,
} from "shared/features/raids";
import { weekOf } from "shared/features/events";
import { MAX_COUNTER } from "shared/lib/repair";
import {
	Battle,
	Fighter,
	arenaPlatform,
	bodyOf,
	battleOf,
	clearEnemies,
	enterFight,
	keepInFight,
	registerBattle,
	roll,
	serverNow,
	spawnEnemies,
	stepEnemies,
	takeOutOfFight,
} from "server/features/combat";
import { lastHonestPosition } from "server/features/movement";
import { getProfileData, markDirty } from "server/features/profile";
import { notify } from "server/lib/notify";
import { declareClientEvent, fireClient } from "server/lib/remotes";

const TICK = 0.1;
const STATE_EVERY_SECONDS = 0.5;
/** R1 has one raid. The arena wave whose boss (and its strength) closes it. */
const RAID = RAIDS[0];
const BOSS_WAVE = ARENA.bossEveryWaves * 3;

const floor = arenaPlatform("RaidPlaceholder", new Vector3(-3_000, 600, 3_000), Color3.fromRGB(255, 120, 70));

const book: PartyBook = newPartyBook();
const fighters = new Map<Player, Fighter>();

interface ActiveRaid {
	readonly party: number;
	readonly run: RaidRun;
	/** User ids of the party at the start: they all rest afterwards. */
	readonly roster: ReadonlyArray<number>;
	/** Fixed at the start. */
	readonly tier: number;
	/** The guardian's full health, once it has appeared. */
	bossHealth: number;
	/** UserId -> damage to the guardian, for the summary. */
	readonly bossDamage: Map<number, number>;
	startedAt: number;
	/** Everyone who was moved in; they may be paid even after falling. */
	readonly entered: Set<Player>;
	/** Fighters who fell during the boss fight after taking part in it. */
	readonly earned: Set<Player>;
}

/** A player gets at most one invite notice in this time, from anyone: many inviters cannot flood one target. */
const INVITE_NOTICE_SECONDS = 60;
/** UserId of the invited player -> when they were last told. Forgotten when they leave. */
const invitedAt = new Map<number, number>();
/** UserId -> when this player may take part in a new start. It survives new parties and rejoining. */
const restUntil = new Map<number, number>();

const turns = newFloorTurns();

let raid: ActiveRaid | undefined;
/** Which phase and room have been set up on the floor. */
let prepared = "";
let lobbyDirty = false;

const battle: Battle = {
	fighters,
	run: { id: 0, wave: 1, phase: "fight", breakEndsAt: 0, enemies: new Set(), waveHealth: 0, mutationBonus: 0 },
	stateDirty: false,
	secondWindUsed: new Set(),
	place: () => floor.place(),
	inside: (position) => floor.inside(position),
	enemySpeed: () => 1,
	// Raids pay tokens at the end only, so a kill gives nothing to farm. The tick sees an empty room.
	onDefeat: () => {},
	leave: (player) => removeRaider(player, true, false),
};

function tookPartInBoss(fighter: Fighter): boolean {
	return foughtGuardian(fighter.damageThisWave, battle.run.waveHealth);
}

/** `fell` keeps what they earned: only walking away gives it up. */
function removeRaider(player: Player, sendBack: boolean, fell: boolean): void {
	const fighter = fighters.get(player);
	if (fighter === undefined) {
		return;
	}
	if (raid !== undefined) {
		if (raid.run.phase === "boss") {
			raid.bossDamage.set(player.UserId, fighter.damageThisWave);
		}
		if (fell && raid.run.phase === "boss" && tookPartInBoss(fighter)) {
			raid.earned.add(player);
		} else if (!fell) {
			raid.entered.delete(player);
		}
	}
	takeOutOfFight(battle, player, sendBack);
	if (player.Parent !== undefined) {
		fireClient(ARENA_STATE_REMOTE, player, OUTSIDE_VIEW);
	}
}

// ---------------------------------------------------------------- the run

function memberPlayers(partyId: number): Player[] {
	const found: Player[] = [];
	for (const userId of book.parties.get(partyId)?.members ?? []) {
		const player = Players.GetPlayerByUserId(userId);
		if (player !== undefined) {
			found.push(player);
		}
	}
	return found;
}

/** Moves the party in at the end of the lobby. Nothing here yields. */
function moveIn(current: ActiveRaid): void {
	current.startedAt = os.clock();
	battle.run.id += 1;
	battle.secondWindUsed.clear();
	const { center } = floor.place();
	for (const player of memberPlayers(current.party)) {
		const data = getProfileData(player);
		const returnTo = lastHonestPosition(player);
		const spot = center.add(new Vector3(roll() * 16 - 8, 4, roll() * 16 - 8));
		if (
			data === undefined ||
			returnTo === undefined ||
			battleOf(player) !== undefined ||
			!enterFight(battle, player, data, {
				spot,
				returnTo,
				onDied: () => removeRaider(player, false, true),
				onRemoved: () => removeRaider(player, false, true),
			})
		) {
			notify(player, text("raid.skipped"), "info");
			continue;
		}
		current.entered.add(player);
	}
}

function startStage(current: ActiveRaid): void {
	const run = current.run;
	clearEnemies(battle);
	battle.run.waveHealth = 0;
	for (const [player, fighter] of fighters) {
		fighter.hitsThisWave = 0;
		fighter.damageThisWave = 0;
		const body = bodyOf(player);
		if (body !== undefined) {
			const heal = body.humanoid.MaxHealth * ARENA.healBetweenWaves;
			body.humanoid.Health = math.min(body.humanoid.MaxHealth, body.humanoid.Health + heal);
		}
	}
	const players = math.max(1, fighters.size());
	const tier = RAID_TIERS[current.tier];
	if (run.phase === "room") {
		battle.run.wave = run.rooms[run.room].wave + tier.waveOffset;
		spawnEnemies(battle, buildWave(battle.run.wave, players, roll));
	} else {
		battle.run.wave = BOSS_WAVE + tier.waveOffset;
		// Always the same guardian: only its strength and its tricks follow the tier.
		const boss = spawnOf("ember_colossus", battle.run.wave, players);
		const health = math.floor(raidBossHealth(RAID, players) * tier.healthFactor);
		current.bossHealth = health;
		spawnEnemies(battle, [{ ...boss, health, patterns: tier.patterns }]);
		for (const [player] of fighters) {
			notify(player, text(tier.patterns.includes("ring") ? "raid.ringHint" : "arena.safeHint"), "info");
		}
	}
}

function payMessage(tokens: number, won: boolean): Text {
	return tokens > 0 ? text(won ? "raid.won" : "raid.lost", { tokens }) : text("raid.noReward");
}

function finish(current: ActiveRaid): void {
	const won = current.run.phase === "won";
	const tier = RAID_TIERS[current.tier];
	const seconds = current.startedAt > 0 ? math.floor(os.clock() - current.startedAt) : 0;
	if (current.run.phase === "won" || current.run.reachedBoss) {
		for (const [player, fighter] of fighters) {
			current.bossDamage.set(player.UserId, fighter.damageThisWave);
		}
	}
	const team = raidShares(current.bossDamage, current.bossHealth);
	const summary = (player: Player, tokens: number, weeklyBonus: number, newBest: boolean) => {
		const result: RaidResult = { won, tier: current.tier, seconds, tokens, weeklyBonus, newBest, team };
		fireClient(RAID_RESULT_REMOTE, player, result);
	};
	for (const player of current.entered) {
		const data = getProfileData(player);
		const fighter = fighters.get(player);
		if (data === undefined || player.Parent === undefined) {
			continue;
		}
		const earned = current.earned.has(player) || (fighter !== undefined && tookPartInBoss(fighter));
		if (!current.run.reachedBoss || !earned) {
			notify(player, text("raid.noReward"), "info");
			summary(player, 0, 0, false);
			continue;
		}
		// Marks the run as paid in the same step, so the same run can never pay twice.
		const tokens = payRaid(raidForTier(RAID, tier), current.run, data.guardian, os.time());
		if (tokens === undefined) {
			continue;
		}
		// Counted in the same step as the pay, so a run can count once at most.
		const bonus = won ? countWin(data.guardian, weekOf(os.time())) : 0;
		const newBest = won && recordTierWin(data.guardian, current.tier, seconds);
		data.guardian.tokens = math.min(data.guardian.tokens + tokens + bonus, MAX_COUNTER);
		markDirty(player);
		notify(player, payMessage(tokens, won), tokens > 0 ? "success" : "info");
		if (bonus > 0) {
			notify(player, text("raid.weeklyDone", { tokens: bonus }), "success");
		}
		summary(player, tokens, bonus, newBest);
	}
	const stayed: Player[] = [];
	for (const [player] of fighters) {
		stayed.push(player);
	}
	for (const player of stayed) {
		removeRaider(player, true, true);
	}
	clearEnemies(battle);
	for (const userId of current.roster) {
		restUntil.set(userId, os.clock() + RAID_RULES.restSeconds);
	}
	const party = book.parties.get(current.party);
	if (party !== undefined) {
		party.locked = false;
	}
	raid = undefined;
	lobbyDirty = true;
}

/** Whether this party could start now: a turn is not held for one that is still resting. */
function canStart(partyId: number): boolean {
	const party = book.parties.get(partyId);
	return party !== undefined && party.members.every((userId) => restLeft(restUntil.get(userId), os.clock()) === 0);
}

/** The party the free floor is held for, if any. */
function holder(): number | undefined {
	return floorHolder(turns, os.clock(), canStart);
}

/** The party last told that the floor is theirs. */
let announced: number | undefined;

/** Turns pass on by the server's clock, and every party hears when its own begins: none expires unheard. */
function announceTurn(): void {
	const held = raid === undefined ? holder() : undefined;
	if (held === announced) {
		return;
	}
	announced = held;
	for (const member of held === undefined ? [] : memberPlayers(held)) {
		notify(member, text("raid.yourTurn", { seconds: RAID_RULES.claimSeconds }), "info");
	}
}

function tickRaid(): void {
	const current = raid;
	if (current === undefined) {
		return;
	}
	const now = os.clock();
	for (const [player, fighter] of fighters) {
		if (!keepInFight(battle, player, fighter, now)) {
			removeRaider(player, false, false);
		}
	}
	const run = current.run;
	const inside = run.phase !== "lobby";
	if (!inside && memberPlayers(current.party).size() === 0) {
		finish(current);
		return;
	}
	const key = `${run.phase}:${run.room}`;
	const ready = prepared === key;
	const phase = stepRaid(run, now, {
		failed: inside && fighters.size() === 0,
		roomCleared: ready && run.phase === "room" && battle.run.enemies.size() === 0,
		bossDefeated: ready && run.phase === "boss" && battle.run.enemies.size() === 0,
	});
	if (phase === "won" || phase === "lost") {
		finish(current);
		return;
	}
	if (phase !== "lobby") {
		if (prepared === "lobby:0") {
			moveIn(current);
			lobbyDirty = true;
			if (fighters.size() === 0) {
				finish(current);
				return;
			}
		}
		if (prepared !== `${phase}:${run.room}`) {
			startStage(current);
		}
	}
	prepared = `${phase}:${run.room}`;
	if (phase !== "lobby") {
		stepEnemies(battle, now);
	}
}

// ---------------------------------------------------------------- what the clients see

function fightView(current: ActiveRaid, fighter: Fighter): ArenaView {
	const run = current.run;
	let boss: ArenaView["boss"];
	if (run.phase === "boss") {
		for (const enemy of battle.run.enemies) {
			boss = { id: enemy.kind, health: math.ceil(enemy.health), maxHealth: enemy.maxHealth };
		}
	}
	const now = os.clock();
	const combo = now <= fighter.style.expiresAt ? fighter.style.hits : 0;
	return {
		inside: true,
		phase: "fight",
		wave: battle.run.wave,
		modifier: "calm",
		enemiesLeft: battle.run.enemies.size(),
		startsIn: 0,
		boss,
		offer: [],
		blessings: {},
		combo,
		rank: styleRank(combo).rank,
		raid: {
			room: run.phase === "room" ? run.rooms[run.room].kind : undefined,
			endsIn: math.max(0, math.ceil(run.phaseEndsAt - now)),
		},
	};
}

export function lobbyView(player: Player): RaidLobbyView {
	const now = os.clock();
	const party = findParty(book, player.UserId);
	const own = party !== undefined && raid !== undefined && raid.party === party.id;
	return {
		party:
			party === undefined ? undefined : { leader: party.leader, members: [...party.members], tier: party.tier },
		invites: invitesOf(book, player.UserId, now).map((invite) => ({ party: invite.id, from: invite.leader })),
		state: !own ? "idle" : raid?.run.phase === "lobby" ? "lobby" : "running",
		startsIn: own && raid?.run.phase === "lobby" ? math.max(0, math.ceil(raid.run.phaseEndsAt - now)) : 0,
		busy: raid !== undefined && !own,
	};
}

function sendLobbies(): void {
	lobbyDirty = false;
	for (const player of Players.GetPlayers()) {
		fireClient(RAID_STATE_REMOTE, player, lobbyView(player));
	}
}

// ---------------------------------------------------------------- what players ask

const REFUSALS = {
	self: "raid.cantInvite",
	"not-leader": "raid.waitLeader",
	full: "raid.full",
	busy: "raid.targetBusy",
	locked: "raid.running",
	"no-invite": "raid.inviteGone",
	"not-member": "raid.cantInvite",
} as const;

export function changeParty(player: Player, action: string, value: number | undefined): void {
	const user = player.UserId;
	const now = os.clock();
	if (action === "create") {
		createParty(book, user);
	} else if (action === "leave") {
		leaveParty(book, user);
		// Leaving the party mid-raid is walking away from the raid.
		removeRaider(player, true, false);
	} else if (value === undefined) {
		return;
	} else if (action === "tier") {
		const data = getProfileData(player);
		// A tier the leader has not opened cannot even be chosen.
		if (data === undefined || !tierUnlocked(data.guardian.cleared, value)) {
			notify(player, text("raid.tierLocked"), "info");
			return;
		}
		setPartyTier(book, user, value);
	} else if (action === "invite") {
		const target = Players.GetPlayerByUserId(value);
		if (target === undefined) {
			return;
		}
		const result = invitePlayer(book, user, value, now);
		if (result !== "ok") {
			notify(player, text(REFUSALS[result]), "info");
		} else if (now - (invitedAt.get(value) ?? -math.huge) >= INVITE_NOTICE_SECONDS) {
			// Declining and being asked again, or a new party, does not bring the message back at once.
			invitedAt.set(value, now);
			notify(target, text("raid.invited", { name: player.DisplayName }), "info");
		}
	} else if (action === "accept") {
		const result = acceptInvite(book, user, value, now);
		if (result !== "ok") {
			notify(player, text(REFUSALS[result]), "info");
		}
	} else if (action === "decline") {
		declineInvite(book, user, value);
	} else if (action === "kick") {
		const result = kickMember(book, user, value);
		if (result !== "ok") {
			notify(player, text(REFUSALS[result]), "info");
		}
	}
	lobbyDirty = true;
}

export function startRaid(player: Player): void {
	const party = findParty(book, player.UserId);
	if (party === undefined || party.leader !== player.UserId) {
		return;
	}
	const held = raid === undefined ? holder() : undefined;
	if (raid !== undefined || (held !== undefined && held !== party.id)) {
		// In line: when the floor is free it is this party's turn before a newcomer's.
		waitForFloor(turns, party.id);
		notify(player, text("raid.serverBusy"), "info");
		return;
	}
	// Not from inside another fight: the start would be free and the floor would be taken for nothing.
	if (battleOf(player) !== undefined) {
		notify(player, text("raid.notInFight"), "info");
		return;
	}
	let wait = 0;
	for (const userId of party.members) {
		wait = math.max(wait, restLeft(restUntil.get(userId), os.clock()));
	}
	if (wait > 0) {
		notify(player, text("raid.resting", { seconds: wait }), "info");
		return;
	}
	// Everyone must have opened the tier themselves, or a strong friend would unlock it for a new account.
	for (const member of memberPlayers(party.id)) {
		const data = getProfileData(member);
		if (data === undefined || !tierUnlocked(data.guardian.cleared, party.tier)) {
			notify(player, text("raid.tierLockedFor", { name: member.DisplayName }), "info");
			return;
		}
	}
	party.locked = true;
	takeFloor(turns, party.id);
	raid = {
		party: party.id,
		roster: [...party.members],
		tier: party.tier,
		bossDamage: new Map(),
		bossHealth: 0,
		startedAt: 0,
		run: newRaidRun(HttpService.GenerateGUID(false), os.clock(), roll),
		entered: new Set(),
		earned: new Set(),
	};
	prepared = "lobby:0";
	const { center } = floor.place();
	for (const member of memberPlayers(party.id)) {
		// Asked during the lobby, so moving in later does not have to wait.
		task.spawn(() => pcall(() => member.RequestStreamAroundAsync(center, 5)));
		notify(member, text("raid.startsIn", { seconds: RAID_RULES.lobbySeconds }), "info");
	}
	lobbyDirty = true;
}

/** True while the player is fighting or about to be moved into a fight: relics stay as they are. */
export function isCommitted(player: Player): boolean {
	const party = findParty(book, player.UserId);
	return battleOf(player) !== undefined || (party !== undefined && party.locked);
}

export function startRaidService(): void {
	declareClientEvent(RAID_STATE_REMOTE);
	declareClientEvent(RAID_RESULT_REMOTE);
	registerBattle(battle);
	// The invite list in the window follows who is here.
	Players.PlayerAdded.Connect(() => {
		lobbyDirty = true;
	});
	Players.PlayerRemoving.Connect((player) => {
		removeRaider(player, false, false);
		forgetPlayer(book, player.UserId);
		invitedAt.delete(player.UserId);
		lobbyDirty = true;
	});
	task.spawn(() => {
		let nextState = 0;
		for (;;) {
			task.wait(TICK);
			const [ok, err] = pcall(() => {
				tickRaid();
				announceTurn();
			});
			if (!ok) {
				warn(`[raid] tick failed: ${err}`);
			}
			const now = serverNow();
			const due = now >= nextState;
			if (due) {
				nextState = now + STATE_EVERY_SECONDS;
			}
			const [sent, sendError] = pcall(() => {
				if (raid !== undefined && (due || battle.stateDirty)) {
					battle.stateDirty = false;
					for (const [player, fighter] of fighters) {
						fireClient(ARENA_STATE_REMOTE, player, fightView(raid, fighter));
					}
				}
				// Lobby countdowns and invite expiry need a refresh too, at the same slow pace.
				if (lobbyDirty || (due && (raid !== undefined || book.invites.size() > 0))) {
					sendLobbies();
				}
			});
			if (!sent) {
				warn(`[raid] state failed: ${sendError}`);
			}
		}
	});
}
