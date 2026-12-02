// The shop window. Every kind of thing the game sells is one category: other features plug theirs in
// (registerShopCategory), so the window knows nothing about gear or weapons.
import React, { useState } from "@rbxts/react";
import { PlayerView } from "shared/features/profile";
import { ART } from "shared/config/ui/icons";
import { formatCompact, formatMoney } from "shared/lib/format";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { closePanel, openPanel } from "client/lib/panels";
import { CurrencyPill, Label, ShopStrip, ShopWindow } from "client/lib/ui-kit";

export interface ShopCategory {
	readonly key: string;
	/** Place in the tab column, lowest first. */
	readonly order: number;
	readonly icon: string;
	/** Called on every render, so it follows the language. */
	readonly label: () => string;
	/** One ShopCard per item, each with its own key. */
	readonly cards: (view: PlayerView) => React.Element[];
	/** A tab with nothing real to sell is hidden. */
	readonly visible?: () => boolean;
}

const categories: ShopCategory[] = [];

/** Register before the UI mounts (in a feature's start function). */
export function registerShopCategory(category: ShopCategory): void {
	categories.push(category);
	categories.sort((a, b) => a.order < b.order);
}

function ShopScreen(props: { tab?: string }) {
	const view = useView();
	const shown = categories.filter((category) => category.visible?.() ?? true);
	const [chosen, setChosen] = useState(props.tab);
	const current = shown.find((category) => category.key === chosen) ?? shown[0];
	const cards = view !== undefined && current !== undefined ? current.cards(view) : [];
	return (
		<ShopWindow
			title={t("store.title")}
			tabs={shown.map((category) => ({ key: category.key, label: category.label(), icon: category.icon }))}
			selected={current?.key ?? ""}
			onSelect={setChosen}
			onClose={closePanel}
			header={
				view === undefined
					? undefined
					: (compact) => (
							<>
								<CurrencyPill
									x={compact ? 12 : 26}
									y={compact ? 8 : 26}
									width={compact ? 150 : 172}
									height={compact ? 48 : 56}
									icon={ART.gem}
									label={t("inventory.crystals")}
									value={formatCompact(view.crystals)}
									tone="cyan"
								/>
								<CurrencyPill
									x={compact ? 170 : 208}
									y={compact ? 8 : 26}
									width={compact ? 150 : 172}
									height={compact ? 48 : 56}
									icon={ART.cash}
									label={t("inventory.money")}
									value={formatMoney(view.money)}
									tone="gold"
								/>
							</>
						)
			}
		>
			{/* One strip per tab, so a new tab starts scrolled to the left. */}
			<ShopStrip key={current?.key ?? "none"}>{cards}</ShopStrip>
			{view === undefined && <Label text={t("common.loading")} tone="muted" align="center" />}
		</ShopWindow>
	);
}

/** Opens the shop on a category; without one, on the first. */
export function openShop(tab?: string): void {
	openPanel({
		key: `shop_${tab ?? "main"}`,
		title: t("store.title"),
		ownWindow: true,
		render: () => <ShopScreen tab={tab} />,
	});
}
