import { nameKeys, ref, text } from "shared/features/i18n";
import { CollectionService } from "@rbxts/services";
import { TAGS } from "shared/config/world/map-contract";
import {
	BUY_GEAR_REMOTE,
	EQUIP_GEAR_REMOTE,
	SHOP_DISTANCE,
	applyPurchase,
	findGear,
	tryBuyGear,
	tryEquipGear,
} from "shared/features/upgrades";
import { RateLimiter } from "shared/lib/rate-limiter";
import { getProfileData, markDirty } from "server/features/profile";
import { notify } from "server/lib/notify";
import { ensurePrompt } from "server/lib/proximity";
import { logAbuse, onClientRequest } from "server/lib/remotes";
import { ensureGearShops } from "./gear-shops";
import { startPickaxeTools, syncPickaxeTool } from "./pickaxe-tools";

/** Whether the player may change what they wear right now; it tells the player why not. */
let gearGuard: (player: Player) => boolean = () => true;

/** Set by the combat feature: gear is locked like the weapon, so upgrades does not depend on combat. */
export function setGearChangeGuard(guard: (player: Player) => boolean): void {
	gearGuard = guard;
}

function handleBuy(player: Player, args: Array<unknown>): void {
	const [id] = args;
	if (args.size() !== 1 || findGear(id) === undefined) {
		logAbuse(player, "bad BuyGear arguments");
		return;
	}
	const data = getProfileData(player);
	// A purchase is put on at once, so it is locked together with equipping.
	if (data === undefined || !gearGuard(player)) {
		return;
	}
	// Bought from the shop anywhere (decision 084); the stands are only a shortcut to it. Money and ownership are
	// what the server guards.
	const result = tryBuyGear(id, data.money, data.gear);
	if (result.ok) {
		// Money and ownership change in the same frame with no yield in between: the purchase is atomic.
		data.money = result.money;
		applyPurchase(result, data.gear);
		markDirty(player);
		syncPickaxeTool(player);
		notify(player, text("shop.bought", { name: ref(nameKeys.gear(result.def.id)) }), "success");
	} else if (result.reason === "not-enough-money") {
		notify(player, text("common.notEnoughMoney"), "error");
	}
	// "owned" (a double click) is silently ignored: the UI already shows the truth.
}

function handleEquip(player: Player, args: Array<unknown>): void {
	const [id] = args;
	const found = findGear(id);
	if (args.size() !== 1 || found === undefined) {
		logAbuse(player, "bad EquipGear arguments");
		return;
	}
	const data = getProfileData(player);
	if (data === undefined || !gearGuard(player)) {
		return;
	}
	const result = tryEquipGear(id, data.gear);
	if (result.ok) {
		data.gear.equipped[result.slot] = found.def.id;
		markDirty(player);
		syncPickaxeTool(player);
	} else if (result.reason === "not-owned") {
		logAbuse(player, "EquipGear of an item not owned");
	}
}

export function startUpgradesService(): void {
	onClientRequest(BUY_GEAR_REMOTE, new RateLimiter(6, 3), handleBuy);
	onClientRequest(EQUIP_GEAR_REMOTE, new RateLimiter(6, 3), handleEquip);
	startPickaxeTools();
	ensureGearShops();
	// The stand's prompt only opens the shop on its tab; buying has no distance check (decision 084).
	const addPrompt = (shop: Instance) =>
		ensurePrompt(shop, text("common.open"), text("shop.title"), SHOP_DISTANCE - 4);
	CollectionService.GetTagged(TAGS.Shop).forEach(addPrompt);
	CollectionService.GetInstanceAddedSignal(TAGS.Shop).Connect(addPrompt);
}
