// Armor on the server (decision 093): wear, take off and sell requests, monster drops, and the health and defense
// worn armor gives. Everything is recomputed from the saved pieces with the shared formula.
import { Players } from "@rbxts/services";
import {
	ArmorDrop,
	BUY_ARMOR_REMOTE,
	EQUIP_ARMOR_REMOTE,
	SELL_ARMOR_REMOTE,
	UNEQUIP_ARMOR_REMOTE,
	buyFromMarket,
	damageThroughArmor,
	equipArmor,
	findArmorItem,
	healthAfterArmor,
	marketRotationAt,
	maxHealthFor,
	receiveArmor,
	rollArmorDrop,
	sellArmor,
	unequipArmor,
} from "shared/features/armor";
import type { EnemyId } from "shared/config/combat/enemies";
import { nameKeys, ref, text } from "shared/features/i18n";
import { ProfileData } from "shared/features/profile";
import { formatMoney } from "shared/lib/format";
import { RateLimiter } from "shared/lib/rate-limiter";
import { MAX_COUNTER } from "shared/lib/repair";
import { isShortString } from "shared/lib/validate";
import { getLoadedPlayers, getProfileData, markDirty } from "server/features/profile";
import { notify } from "server/lib/notify";
import { logAbuse, onClientRequest } from "server/lib/remotes";

/** How often worn armor is re-applied (new characters, changes). */
const APPLY_SECONDS = 0.25;

const random = new Random();
/** The body each player's health was first set on, so only a brand-new body is ever filled up. */
const knownBodies = new Map<Player, Humanoid>();

/** Whether the player may change what they wear right now; it tells the player why not. */
let armorGuard: (player: Player) => boolean = () => true;

/** Set by the combat feature: armor is locked in a wave like the weapon, so armor does not depend on combat. */
export function setArmorChangeGuard(guard: (player: Player) => boolean): void {
	armorGuard = guard;
}

/** Gives the character the health of what it wears. The rule (it never heals) is healthAfterArmor. */
export function applyHealth(player: Player): void {
	const data = getProfileData(player);
	const humanoid = player.Character?.FindFirstChildOfClass("Humanoid");
	if (data === undefined || humanoid === undefined || humanoid.Health <= 0) {
		return;
	}
	const target = maxHealthFor(data.armor);
	const newBody = knownBodies.get(player) !== humanoid;
	knownBodies.set(player, humanoid);
	const body = { health: humanoid.Health, maxHealth: humanoid.MaxHealth };
	const result = healthAfterArmor(body, target, newBody);
	if (humanoid.MaxHealth !== result.maxHealth) {
		humanoid.MaxHealth = result.maxHealth;
	}
	if (humanoid.Health !== result.health) {
		humanoid.Health = result.health;
	}
}

/** A monster hit on this player after the armor they wear. */
export function armorHit(player: Player, damage: number): number {
	const data = getProfileData(player);
	return data === undefined ? damage : damageThroughArmor(damage, data.armor);
}

function giveArmor(player: Player, data: ProfileData, drop: ArmorDrop): void {
	const result = receiveArmor(data.armor, drop);
	const name = ref(nameKeys.armor(drop.id));
	if (result.kept) {
		notify(player, text("armor.found", { name, rarity: ref(nameKeys.rarity(drop.rarity)) }), "success");
		return;
	}
	data.money = math.min(data.money + result.money, MAX_COUNTER);
	data.stats.totalEarned = math.min(data.stats.totalEarned + result.money, MAX_COUNTER);
	notify(player, text("armor.autoSold", { name, money: formatMoney(result.money) }), "info");
}

/**
 * One player's share of a defeated monster. The caller has already checked that the player earned it, and marks the
 * profile dirty.
 */
export function grantArmorDrop(
	player: Player,
	data: ProfileData,
	enemy: EnemyId,
	mutated: boolean,
	wave: number,
): void {
	const drop = rollArmorDrop(enemy, mutated, wave, () => random.NextNumber());
	if (drop !== undefined) {
		giveArmor(player, data, drop);
	}
}

function withUid(name: string, handler: (player: Player, data: ProfileData, uid: string) => void) {
	return (player: Player, args: Array<unknown>) => {
		const [uid] = args;
		if (args.size() !== 1 || !isShortString(uid, 16)) {
			logAbuse(player, `bad ${name} arguments`);
			return;
		}
		const data = getProfileData(player);
		if (data === undefined) {
			return;
		}
		if (findArmorItem(data.armor, uid) === undefined) {
			// A double click on "sell" lands here too, so it is only logged (the log is rate limited).
			logAbuse(player, `${name} of armor not owned`);
			return;
		}
		handler(player, data, uid);
	};
}

function handleEquip(player: Player, data: ProfileData, uid: string): void {
	if (armorGuard(player) && equipArmor(data.armor, uid)) {
		markDirty(player);
		applyHealth(player);
	}
}

function handleUnequip(player: Player, data: ProfileData, uid: string): void {
	if (armorGuard(player) && unequipArmor(data.armor, uid)) {
		markDirty(player);
		applyHealth(player);
	}
}

function handleSell(player: Player, data: ProfileData, uid: string): void {
	// Only a spare piece can be sold, so selling never changes the fight and needs no wave lock.
	// Removal and payment happen with no yield in between: one piece is paid for once.
	const value = sellArmor(data.armor, uid);
	if (value > 0) {
		data.money = math.min(data.money + value, MAX_COUNTER);
		data.stats.totalEarned = math.min(data.stats.totalEarned + value, MAX_COUNTER);
		markDirty(player);
		notify(player, text("equip.soldFor", { money: formatMoney(value) }), "success");
	}
}

/**
 * Buys one market offer. The stock and the price come from the server's own clock; the client only names the stock it
 * is looking at and the offer. Payment, the piece and the "sold" mark are written with no yield in between.
 */
function handleBuy(player: Player, args: Array<unknown>): void {
	const [seen, index] = args;
	if (args.size() !== 2 || !typeIs(seen, "number") || !typeIs(index, "number")) {
		logAbuse(player, "bad BuyArmor arguments");
		return;
	}
	const data = getProfileData(player);
	if (data === undefined) {
		return;
	}
	const buyer = { money: data.money, bestWave: data.combat.bestWave };
	const result = buyFromMarket(data.armor, buyer, seen, marketRotationAt(os.time()), index);
	if (result.ok) {
		data.money -= result.price;
		markDirty(player);
		notify(player, text("shop.bought", { name: ref(nameKeys.armor(result.item.id)) }), "success");
	} else if (result.reason === "not-enough-money") {
		notify(player, text("common.notEnoughMoney"), "error");
	} else if (result.reason === "full") {
		notify(player, text("market.full"), "error");
	} else if (result.reason === "stale") {
		notify(player, text("market.changed"), "info");
	}
	// "sold" is a double click and "locked" has its button disabled: the shop already shows the truth.
}

export function startArmorService(): void {
	onClientRequest(BUY_ARMOR_REMOTE, new RateLimiter(4, 1), handleBuy);
	onClientRequest(EQUIP_ARMOR_REMOTE, new RateLimiter(10, 4), withUid("EquipArmor", handleEquip));
	onClientRequest(UNEQUIP_ARMOR_REMOTE, new RateLimiter(10, 4), withUid("UnequipArmor", handleUnequip));
	onClientRequest(SELL_ARMOR_REMOTE, new RateLimiter(6, 3), withUid("SellArmor", handleSell));

	Players.PlayerRemoving.Connect((player) => knownBodies.delete(player));
	task.spawn(() => {
		for (;;) {
			task.wait(APPLY_SECONDS);
			for (const player of getLoadedPlayers()) {
				const [ok, err] = pcall(applyHealth, player);
				if (!ok) {
					warn(`[armor] health failed for ${player.UserId}: ${err}`);
				}
			}
		}
	});
}
