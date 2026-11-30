// store feature (client): the store panel and its dock button, plus a stat tile while a booster runs (decision 057).
// Public API of this feature. Other code imports only from this file.
import { activeBoosters, boostSecondsLeft } from "shared/features/boosters";
import { StringKey } from "shared/config/i18n";
import { formatDuration } from "shared/lib/format";
import { registerHudStat, setHudAction } from "client/features/hud";
import { t } from "client/lib/i18n";
import { ART } from "shared/config/icons";
import { visibleProducts } from "shared/features/store";
import { openShop, registerShopCategory } from "./shop-screen";
import { hasPacks, storeCards } from "./store-panel";

export { openShop, registerShopCategory } from "./shop-screen";
export type { ShopCategory } from "./shop-screen";

export function startStoreController(): void {
	registerShopCategory({
		key: "boosters",
		order: 50,
		icon: ART.potionPurple,
		label: () => t("store.boosters"),
		cards: (view) => storeCards(view, "boosters"),
	});
	registerShopCategory({
		key: "crystals",
		order: 60,
		icon: ART.gem,
		label: () => t("store.crystals"),
		cards: (view) => storeCards(view, "crystals"),
		visible: () => hasPacks("crystals"),
	});
	registerShopCategory({
		key: "money",
		order: 70,
		icon: ART.cash,
		label: () => t("store.money"),
		cards: (view) => storeCards(view, "money"),
		visible: () => hasPacks("money"),
	});
	setHudAction("shop", () => openShop());
	// A "+" exists only when there is something to buy behind it.
	if (visibleProducts(true).some((product) => product.grant.kind === "crystals")) {
		setHudAction("crystals", () => openShop("crystals"));
	}
	if (visibleProducts(true).some((product) => product.grant.kind === "money")) {
		setHudAction("money", () => openShop("money"));
	}
	registerHudStat(5, (view) => {
		const now = os.time();
		const active = activeBoosters(view.boosts, now);
		if (active.size() === 0) {
			return undefined;
		}
		const lines = active.map(
			(id) => `${t(`booster.${id}` as StringKey)}: ${formatDuration(boostSecondsLeft(view.boosts, id, now))}`,
		);
		return { icon: "⚡", text: lines.join("\n"), short: `x${active.size()}`, tone: "gold" };
	});
}
