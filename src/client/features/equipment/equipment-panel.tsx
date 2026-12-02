// The equipment feature on the client: the inventory window (inventory-window.tsx), the sell bonus every price preview
// uses, and the HUD tile with the active bonuses. Uses the same shared computeBonuses as the server.
import { t } from "client/lib/i18n";
import React from "@rbxts/react";
import { computeBonuses } from "shared/features/equipment";
import { PlayerView } from "shared/features/profile";
import { formatPercent } from "shared/lib/format";
import { registerHudStat, setHudAction } from "client/features/hud";
import { setClientSellMultiplier } from "client/features/selling";
import { openPanel } from "client/lib/panels";
import { registerShopCategory } from "client/features/store";
import { MarketCards } from "./market-cards";
import { InventoryWindow } from "./inventory/inventory-window";

function bonusesOf(view: PlayerView) {
	return computeBonuses(view.inventory, view.equipped);
}

export function startEquipmentController(): void {
	setClientSellMultiplier((view) => bonusesOf(view).sellMultiplier);

	setHudAction("inventory", () =>
		openPanel({
			key: "equipment",
			title: t("inventory.title"),
			ownWindow: true,
			render: () => <InventoryWindow />,
		}),
	);
	// The armor market is a tab of the shop, after the other gear.
	registerShopCategory({
		key: "armor",
		order: 45,
		icon: "🛡️",
		label: () => t("market.tab"),
		cards: (view) => [<MarketCards key="market" view={view} />],
	});
	registerHudStat(60, (view) => {
		const bonuses = bonusesOf(view);
		if (bonuses.sellMultiplier === 1 && bonuses.speedBonus === 0 && bonuses.yieldBonus === 0) {
			return undefined;
		}
		return {
			icon: "✨",
			text: t("hud.bonuses", {
				sell: string.format("%.2f", bonuses.sellMultiplier),
				ore: formatPercent(bonuses.yieldBonus),
			}),
			short: `×${string.format("%.2f", bonuses.sellMultiplier)}`,
			tone: "success",
		};
	});
}
