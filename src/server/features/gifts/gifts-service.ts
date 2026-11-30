// Counts today's playtime and pays playtime gifts (decision 077). The client only asks for the next one.
import { CLAIM_GIFT_REMOTE, addPlaytime, claimGift, nextGift, rollGiftDay } from "shared/features/gifts";
import { text } from "shared/features/i18n";
import { formatMoney } from "shared/lib/format";
import { RateLimiter } from "shared/lib/rate-limiter";
import { MAX_COUNTER } from "shared/lib/repair";
import { getLoadedPlayers, getProfileData, markDirty } from "server/features/profile";
import { notify } from "server/lib/notify";
import { logAbuse, onClientRequest } from "server/lib/remotes";

const TICK_SECONDS = 10;

function tickPlayer(player: Player): void {
	const data = getProfileData(player);
	if (data === undefined) {
		return;
	}
	const day = data.gifts.day;
	rollGiftDay(data.gifts, os.time());
	const waiting = (nextGift(data.gifts)?.secondsLeft ?? 0) > 0;
	const minute = math.floor(data.gifts.seconds / 60);
	addPlaytime(data.gifts, TICK_SECONDS);
	const ready = waiting && nextGift(data.gifts)?.secondsLeft === 0;
	if (ready) {
		notify(player, text("gifts.ready"), "success");
	}
	// The view is sent once a minute, not on every tick: the client only shows whole minutes.
	if (ready || day !== data.gifts.day || minute !== math.floor(data.gifts.seconds / 60)) {
		markDirty(player);
	}
}

function handleClaim(player: Player, args: Array<unknown>): void {
	if (args.size() !== 0) {
		logAbuse(player, "bad ClaimGift arguments");
		return;
	}
	const data = getProfileData(player);
	if (data === undefined) {
		return;
	}
	rollGiftDay(data.gifts, os.time());
	// Taken and paid without yielding, so two requests can never take one gift twice.
	const reward = claimGift(data.gifts, data.deepestLayer);
	if (reward === undefined) {
		return;
	}
	data.money = math.min(data.money + reward.money, MAX_COUNTER);
	data.crystals = math.min(data.crystals + reward.crystals, MAX_COUNTER);
	data.combat.essence = math.min(data.combat.essence + reward.essence, MAX_COUNTER);
	markDirty(player);
	const parts = { money: formatMoney(reward.money), crystals: reward.crystals, essence: reward.essence };
	notify(player, text("gifts.taken", parts), "success");
}

export function startGiftsService(): void {
	onClientRequest(CLAIM_GIFT_REMOTE, new RateLimiter(3, 1), handleClaim);
	task.spawn(() => {
		for (;;) {
			task.wait(TICK_SECONDS);
			for (const player of getLoadedPlayers()) {
				const [ok, err] = pcall(tickPlayer, player);
				if (!ok) {
					warn(`[gifts] tick failed: ${err}`);
				}
			}
		}
	});
}
