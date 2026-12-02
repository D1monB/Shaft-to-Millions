// Kits on the server (docs/briefs/pvp-arena-plan.md): save what the player wears, put a saved kit on, mark things at
// risk for the PvP arena. The client only names a place; the server checks everything. A kit only NAMES things the
// player owns, so none of this can create, move or delete an item.
import {
	KIT_APPLY_REMOTE,
	KIT_RISK_REMOTE,
	KIT_SAVE_REMOTE,
	KitPlace,
	KitState,
	applyKit,
	isKitPlace,
	saveKit,
	setRisk,
} from "shared/features/kits";
import { text } from "shared/features/i18n";
import { RateLimiter } from "shared/lib/rate-limiter";
import { applyHealth } from "server/features/armor";
import { battleOf, onBeforeArenaEnter, refreshWeapon } from "server/features/combat";
import { getProfileData, markDirty } from "server/features/profile";
import { syncPickaxeTool } from "server/features/upgrades";
import { notify } from "server/lib/notify";
import { logAbuse, onClientRequest } from "server/lib/remotes";

/** The kit with one place replaced. */
function withPlace(kits: KitState, place: KitPlace, kit: KitState[KitPlace]): KitState {
	return {
		mine: place === "mine" ? kit : kits.mine,
		arena: place === "arena" ? kit : kits.arena,
		pvp: place === "pvp" ? kit : kits.pvp,
	};
}

/** What a player wears cannot change inside a fight: the same lock the weapon and the armor already have. */
function canChange(player: Player): boolean {
	if (battleOf(player) !== undefined) {
		notify(player, text("combat.notInFight"), "info");
		return false;
	}
	return true;
}

function handleSave(player: Player, args: Array<unknown>): void {
	const [place] = args;
	if (args.size() !== 1 || !isKitPlace(place)) {
		logAbuse(player, "bad KitSave arguments");
		return;
	}
	const data = getProfileData(player);
	if (data === undefined || !canChange(player)) {
		return;
	}
	data.kits = withPlace(data.kits, place, saveKit(data, place, data.kits[place]));
	markDirty(player);
	notify(player, text("kits.saved"), "success");
}

/** Puts the saved kit of a place on. `quiet` says nothing when nothing changed (an automatic put-on must not nag). */
function putOn(player: Player, place: KitPlace, quiet: boolean): void {
	const data = getProfileData(player);
	if (data === undefined || !canChange(player)) {
		return;
	}
	const report = applyKit(data, data.kits[place]);
	if (report.changed > 0) {
		markDirty(player);
		// The same follow-ups the single equip buttons do.
		syncPickaxeTool(player);
		applyHealth(player);
		refreshWeapon(player);
	}
	if (quiet && report.changed === 0 && report.missing === 0) {
		return;
	}
	notify(
		player,
		text(report.missing > 0 ? "kits.appliedMissing" : "kits.applied"),
		report.missing > 0 ? "info" : "success",
	);
}

function handleApply(player: Player, args: Array<unknown>): void {
	const [place] = args;
	if (args.size() !== 1 || !isKitPlace(place)) {
		logAbuse(player, "bad KitApply arguments");
		return;
	}
	putOn(player, place, false);
}

function handleRisk(player: Player, args: Array<unknown>): void {
	const [place, key, on] = args;
	if (args.size() !== 3 || !isKitPlace(place) || !typeIs(key, "string") || !typeIs(on, "boolean")) {
		logAbuse(player, "bad KitRisk arguments");
		return;
	}
	const data = getProfileData(player);
	if (data === undefined || !canChange(player)) {
		return;
	}
	// The kit is copied, changed and put back whole, so a refused change leaves the saved one as it was.
	const kit = { ...data.kits[place], risk: [...data.kits[place].risk] };
	const result = setRisk(kit, place, key, on);
	if (result === "ok") {
		data.kits = withPlace(data.kits, place, kit);
		markDirty(player);
	} else if (result === "too-many") {
		notify(player, text("kits.tooManyRisks"), "error");
	}
}

export function startKitsService(): void {
	onClientRequest(KIT_SAVE_REMOTE, new RateLimiter(3, 1), handleSave);
	onClientRequest(KIT_APPLY_REMOTE, new RateLimiter(3, 1), handleApply);
	onClientRequest(KIT_RISK_REMOTE, new RateLimiter(6, 3), handleRisk);
	// Walking into the arena puts the saved arena kit on first (an unsaved kit changes nothing).
	onBeforeArenaEnter((player) => putOn(player, "arena", true));
}
