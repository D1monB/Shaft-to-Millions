// Every request a client can make about parties, raids and relics. Each one is checked here.
import {
	PartyAction,
	RAID_PARTY_REMOTE,
	RAID_START_REMOTE,
	RELIC_BUY_REMOTE,
	RELIC_CHOOSE_REMOTE,
} from "shared/features/raids";
import { text } from "shared/features/i18n";
import { applyBuyRelic, chooseRelic, tryBuyRelic } from "shared/features/relics";
import { RateLimiter } from "shared/lib/rate-limiter";
import { getProfileData, markDirty } from "server/features/profile";
import { notify } from "server/lib/notify";
import { logAbuse, onClientRequest } from "server/lib/remotes";
import { changeParty, isCommitted, startRaid, startRaidService } from "./raid-service";

const ACTIONS: ReadonlyArray<string> = [
	"create",
	"invite",
	"accept",
	"decline",
	"leave",
	"kick",
	"tier",
] as PartyAction[];

/** A user id or a party id: a whole positive number that a double holds exactly. */
function isId(value: unknown): value is number {
	// Written so that NaN fails too.
	return typeIs(value, "number") && value >= -1e15 && value <= 1e15 && value % 1 === 0;
}

function handleParty(player: Player, args: Array<unknown>): void {
	const [action, value] = args;
	if (
		args.size() > 2 ||
		!typeIs(action, "string") ||
		!ACTIONS.includes(action) ||
		(value !== undefined && !isId(value))
	) {
		logAbuse(player, "bad raid party request");
		return;
	}
	changeParty(player, action, value as number | undefined);
}

/** Decides and pays in one step: nothing here yields, so two requests can never pay once for two levels. */
function handleBuy(player: Player, args: Array<unknown>): void {
	const [id] = args;
	const data = getProfileData(player);
	if (args.size() !== 1 || !typeIs(id, "string") || data === undefined) {
		return;
	}
	if (isCommitted(player)) {
		notify(player, text("raid.notInFight"), "info");
		return;
	}
	const purchase = tryBuyRelic(data.relics, data.guardian.tokens, id);
	if (!purchase.ok) {
		if (purchase.reason === "not-enough-tokens") {
			notify(player, text("raid.notEnough"), "error");
		}
		return;
	}
	data.guardian.tokens = purchase.tokens;
	applyBuyRelic(data.relics, purchase);
	markDirty(player);
}

function handleChoose(player: Player, args: Array<unknown>): void {
	const [id] = args;
	const data = getProfileData(player);
	if (args.size() !== 1 || !typeIs(id, "string") || data === undefined) {
		return;
	}
	if (isCommitted(player)) {
		notify(player, text("raid.notInFight"), "info");
		return;
	}
	if (chooseRelic(data.relics, id === "" ? undefined : id, false)) {
		markDirty(player);
	}
}

export function startRaids(): void {
	startRaidService();
	onClientRequest(RAID_PARTY_REMOTE, new RateLimiter(6, 2), handleParty);
	onClientRequest(RAID_START_REMOTE, new RateLimiter(2, 0.5), (player, args) => {
		if (args.size() === 0) {
			startRaid(player);
		}
	});
	onClientRequest(RELIC_BUY_REMOTE, new RateLimiter(3, 1), handleBuy);
	onClientRequest(RELIC_CHOOSE_REMOTE, new RateLimiter(4, 2), handleChoose);
}
