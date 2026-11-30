// Promo codes on the server (decision 068). Codes are stored in a DataStore only. A use is counted with UpdateAsync
// (safe across servers), the player's own list stops a second payout, and one redeem per player runs at a time.
import { DataStoreService } from "@rbxts/services";
import {
	CREATE_CODE_REMOTE,
	DELETE_CODE_REMOTE,
	PromoRecord,
	REDEEM_CODE_REMOTE,
	hasUsesLeft,
	newPromoRecord,
	normalizeCode,
	readPromoRecord,
} from "shared/features/promo";
import { text } from "shared/features/i18n";
import { formatMoney } from "shared/lib/format";
import { RateLimiter } from "shared/lib/rate-limiter";
import { adminRoleOf } from "server/features/admin";
import { getProfileData, markDirty, saveProfileNow } from "server/features/profile";
import { notify } from "server/lib/notify";
import { logAbuse, onClientRequest } from "server/lib/remotes";
import { RedeemResult, redeemCode } from "./redeem";

const STORE_NAME = "PromoCodes_v1";
const SAVE_TIMEOUT_SECONDS = 15;
// Keyed by UserId and cleared only when the redeem ends, so a rejoin cannot start a second one meanwhile.
const busy = new Set<number>();

function store(): DataStore {
	return DataStoreService.GetDataStore(STORE_NAME);
}

/** Takes one use of the code. Returns the record when a use was taken, undefined for unknown or used up. */
function takeUse(code: string): PromoRecord | undefined {
	let taken: PromoRecord | undefined;
	store().UpdateAsync(code, (old: unknown) => {
		taken = undefined;
		const record = readPromoRecord(old);
		if (record === undefined || !hasUsesLeft(record)) {
			// UpdateAsync is typed as returning a LuaTuple; this compiles to a plain `return nil` (cancels the write).
			// eslint-disable-next-line roblox-ts/no-user-defined-lua-tuple
			return [undefined] as unknown as LuaTuple<[PromoRecord | undefined]>; // cancels the write
		}
		record.uses += 1;
		taken = record;
		// eslint-disable-next-line roblox-ts/no-user-defined-lua-tuple
		return [record] as unknown as LuaTuple<[PromoRecord | undefined]>;
	});
	return taken;
}

function redeem(player: Player, code: string): void {
	const [ok, outcome] = pcall(redeemCode, code, { getData: () => getProfileData(player), takeUse });
	if (!ok) {
		warn(`[promo] redeem failed: ${outcome}`);
		notify(player, text("promo.tryLater"), "error");
		return;
	}
	const result = outcome as RedeemResult;
	if (result.status === "already-used") {
		notify(player, text("promo.alreadyUsed"), "error");
	} else if (result.status === "invalid") {
		notify(player, text("promo.invalid"), "error");
	} else if (result.status === "paid") {
		markDirty(player);
		const { money, crystals } = result.reward;
		notify(player, text("promo.redeemed", { money: formatMoney(money), crystals }), "success");
		// The use is already counted in the store, so save the reward now rather than wait for the auto-save.
		task.spawn(saveProfileNow, player, SAVE_TIMEOUT_SECONDS);
	}
}

function handleRedeem(player: Player, args: Array<unknown>): void {
	if (args.size() !== 1 || !typeIs(args[0], "string")) {
		logAbuse(player, "bad RedeemCode arguments");
		return;
	}
	const code = normalizeCode(args[0]);
	if (code === undefined) {
		notify(player, text("promo.invalid"), "error");
		return;
	}
	const userId = player.UserId;
	if (busy.has(userId)) {
		return;
	}
	busy.add(userId);
	const [ok, err] = pcall(redeem, player, code);
	busy.delete(userId);
	if (!ok) {
		warn(`[promo] redeem crashed: ${err}`);
	}
}

function handleCreate(player: Player, args: Array<unknown>): void {
	const [rawCode, money, crystals, maxUses] = args;
	if (adminRoleOf(player) !== "owner") {
		logAbuse(player, "CreateCode by a non-owner");
		return;
	}
	const code = normalizeCode(rawCode);
	const record = newPromoRecord(money, crystals, maxUses);
	if (args.size() !== 4 || code === undefined || record === undefined) {
		notify(player, text("promo.badInput"), "error");
		return;
	}
	const [ok, err] = pcall(() => store().SetAsync(code, record));
	if (!ok) {
		warn(`[promo] create failed: ${err}`);
		notify(player, text("promo.tryLater"), "error");
		return;
	}
	warn(`[promo] ${player.UserId} created a code`);
	notify(player, text("promo.created", { code }), "success");
}

function handleDelete(player: Player, args: Array<unknown>): void {
	if (adminRoleOf(player) !== "owner") {
		logAbuse(player, "DeleteCode by a non-owner");
		return;
	}
	const code = normalizeCode(args[0]);
	if (args.size() !== 1 || code === undefined) {
		notify(player, text("promo.badInput"), "error");
		return;
	}
	const [ok, err] = pcall(() => store().RemoveAsync(code));
	if (!ok) {
		warn(`[promo] delete failed: ${err}`);
		notify(player, text("promo.tryLater"), "error");
		return;
	}
	notify(player, text("promo.deleted", { code }), "success");
}

export function startPromoService(): void {
	// Slow on purpose: guessing codes by spamming gets nowhere.
	onClientRequest(REDEEM_CODE_REMOTE, new RateLimiter(3, 0.25), handleRedeem);
	onClientRequest(CREATE_CODE_REMOTE, new RateLimiter(4, 1), handleCreate);
	onClientRequest(DELETE_CODE_REMOTE, new RateLimiter(4, 1), handleDelete);
}
