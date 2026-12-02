// The developer panel on the server (decision 068). Every action is checked against the SENDER's role, which comes
// from their UserId or from their own saved profile, never from anything the client says. Money given here does not
// count as earned, so it cannot push anyone up the wealth board. Every action is logged with user ids only.
import { Players } from "@rbxts/services";
import {
	ADMIN_ACTION_REMOTE,
	ADMIN_SPAWN_REMOTE,
	MAX_ENEMIES_FOR_SPAWN,
	parseSpawnRequest,
	ADMIN_ROLE_ATTRIBUTE,
	AdminRequest,
	AdminRole,
	isAllowed,
	parseAdminRequest,
	roleOf,
} from "shared/features/admin";
import { BOOSTER_IDS } from "shared/config/shop/boosters";
import { MAX_FREE_SPINS } from "shared/config/gear/aura-roll";
import { LAYER_COUNT } from "shared/config/world/layers";
import { resetProfile } from "shared/features/devtools";
import { text } from "shared/features/i18n";
import { formatMoney } from "shared/lib/format";
import { RateLimiter } from "shared/lib/rate-limiter";
import { MAX_COUNTER } from "shared/lib/repair";
import { grantBoost } from "server/features/boosters";
import { battleOf, spawnEnemies } from "server/features/combat";
import { spawnOf } from "shared/features/combat";
import { teleportCharacter } from "server/features/movement";
import { sendToSurface } from "server/features/travel";
import { getProfileData, markDirty, onProfileLoaded } from "server/features/profile";
import { notify } from "server/lib/notify";
import { getRootPosition } from "server/lib/proximity";
import { logAbuse, onClientRequest } from "server/lib/remotes";
import { isListedDeveloper, setListedDeveloper, startDevStore } from "./dev-store";

const GIFT_BOOST_SECONDS = 30 * 60;

export function adminRoleOf(player: Player): AdminRole | undefined {
	// Both must agree: the owner's grant saved in the profile and the list the owner can edit at any time.
	return roleOf(player.UserId, getProfileData(player)?.devRole === true && isListedDeveloper(player.UserId));
}

function publishRole(player: Player): void {
	player.SetAttribute(ADMIN_ROLE_ATTRIBUTE, adminRoleOf(player));
}

/** Does the action. Returns false when the target cannot take it right now. */
function perform(actor: Player, target: Player, request: AdminRequest): boolean {
	if (request.action === "kick") {
		target.Kick("Removed by a game developer.");
		return true;
	}
	if (request.action === "bring" || request.action === "goto") {
		const [mover, anchor] = request.action === "bring" ? [target, actor] : [actor, target];
		const spot = getRootPosition(anchor);
		if (spot === undefined || getRootPosition(mover) === undefined) {
			return false;
		}
		teleportCharacter(mover, spot.add(new Vector3(4, 1, 0)));
		return true;
	}
	if (request.action === "heal") {
		const humanoid = target.Character?.FindFirstChildOfClass("Humanoid");
		if (humanoid === undefined || humanoid.Health <= 0) {
			return false;
		}
		humanoid.Health = humanoid.MaxHealth;
		return true;
	}
	const data = getProfileData(target);
	if (data === undefined) {
		return false;
	}
	if (request.action === "money") {
		data.money = math.min(data.money + request.amount, MAX_COUNTER);
		notify(target, text("admin.gotMoney", { money: formatMoney(request.amount) }), "success");
		markDirty(target);
	} else if (request.action === "crystals") {
		data.crystals = math.min(data.crystals + request.amount, MAX_COUNTER);
		notify(target, text("admin.gotCrystals", { count: request.amount }), "success");
		markDirty(target);
	} else if (request.action === "takeMoney") {
		// Never below zero: a balance is never negative.
		data.money = math.max(data.money - request.amount, 0);
		notify(target, text("admin.tookMoney", { money: formatMoney(request.amount) }), "error");
		markDirty(target);
	} else if (request.action === "takeCrystals") {
		data.crystals = math.max(data.crystals - request.amount, 0);
		notify(target, text("admin.tookCrystals", { count: request.amount }), "error");
		markDirty(target);
	} else if (request.action === "unlock") {
		if (data.giftedFromLayer === 0 && data.deepestLayer < LAYER_COUNT) {
			// Gifted layers must not count on the depth board.
			data.giftedFromLayer = data.deepestLayer;
		}
		data.deepestLayer = LAYER_COUNT;
		markDirty(target);
	} else if (request.action === "boost") {
		for (const id of BOOSTER_IDS) {
			grantBoost(target, data, id, GIFT_BOOST_SECONDS);
		}
		notify(target, text("store.boostGranted"), "success");
	} else if (request.action === "spins") {
		data.auraRoll.spins = MAX_FREE_SPINS;
		markDirty(target);
	} else if (request.action === "reset") {
		// The kick releases the session, which saves the fresh profile; rejoining builds everything anew.
		resetProfile(data);
		markDirty(target);
		target.Kick("Your progress was reset by the game owner. Rejoin to start again.");
	}
	return true;
}

function setProfileRole(target: Player, grant: boolean): void {
	const data = getProfileData(target);
	if (data !== undefined) {
		data.devRole = grant;
		markDirty(target);
		publishRole(target);
		notify(target, text(grant ? "admin.gotRole" : "admin.lostRole"), "info");
	}
}

/** YIELDS. Grant needs the player here; revoke also works for someone offline or on another server. */
function changeRole(actor: Player, request: AdminRequest): void {
	const grant = request.action === "grant";
	if (grant && Players.GetPlayerByUserId(request.targetId) === undefined) {
		notify(actor, text("admin.noTarget"), "error");
		return;
	}
	if (!setListedDeveloper(request.targetId, grant)) {
		notify(actor, text("promo.tryLater"), "error");
		return;
	}
	const target = Players.GetPlayerByUserId(request.targetId);
	if (target !== undefined) {
		setProfileRole(target, grant);
	}
	warn(`[admin] ${actor.UserId} ${request.action} -> ${request.targetId}`);
	notify(actor, text("dev.done"), "success");
}

function handle(player: Player, args: Array<unknown>): void {
	const request = parseAdminRequest(args);
	if (request === undefined || !isAllowed(adminRoleOf(player), player.UserId, request)) {
		logAbuse(player, "AdminAction refused");
		return;
	}
	if (request.action === "grant" || request.action === "revoke") {
		changeRole(player, request);
		return;
	}
	const target = Players.GetPlayerByUserId(request.targetId);
	if (target === undefined || !perform(player, target, request)) {
		notify(player, text("admin.noTarget"), "error");
		return;
	}
	warn(`[admin] ${player.UserId} ${request.action} ${request.amount} -> ${request.targetId}`);
	notify(player, text("dev.done"), "success");
}

/** Test command: a listed developer types /hub in chat and lands at the surface point. Anyone else is ignored. */
function watchChat(player: Player): void {
	player.Chatted.Connect((message) => {
		if (message.lower() === "/hub" && adminRoleOf(player) !== undefined) {
			if (!sendToSurface(player)) {
				notify(player, text("travel.placeMissing"), "error");
			}
		}
	});
}

/** Test button: a developer adds one enemy to the battle they are in. It pays nothing and counts for no record. */
function handleSpawn(player: Player, args: Array<unknown>): void {
	const enemy = parseSpawnRequest(args);
	if (enemy === undefined || adminRoleOf(player) === undefined) {
		logAbuse(player, "AdminSpawn refused");
		return;
	}
	const battle = battleOf(player);
	if (battle === undefined || battle.run.phase !== "fight" || battle.run.enemies.size() >= MAX_ENEMIES_FOR_SPAWN) {
		notify(player, text("admin.spawnNeedsFight"), "error");
		return;
	}
	const usual = spawnOf(enemy, battle.run.wave, math.max(1, battle.fighters.size()));
	spawnEnemies(battle, [{ ...usual, summoned: true }]);
	warn(`[admin] ${player.UserId} spawned ${enemy}`);
}

export function startAdminService(): void {
	onClientRequest(ADMIN_SPAWN_REMOTE, new RateLimiter(4, 2), handleSpawn);
	Players.PlayerAdded.Connect(watchChat);
	Players.GetPlayers().forEach(watchChat);
	onClientRequest(ADMIN_ACTION_REMOTE, new RateLimiter(8, 3), handle);
	onProfileLoaded(publishRole);
	startDevStore(() => Players.GetPlayers().forEach(publishRole));
}
