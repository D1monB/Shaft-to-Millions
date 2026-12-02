// The "Armor" tab of the shop: today's market offers as cards (decision 094). The client works out the same stock as
// the server and sends only which offer it wants; the server checks everything and takes the price.
import React from "@rbxts/react";
import { StringKey } from "shared/config/i18n";
import type { Rarity } from "shared/config/gear/items";
import {
	ARMOR_LIMIT,
	BUY_ARMOR_REMOTE,
	MarketOffer,
	findArmorPiece,
	isOfferSold,
	marketRotationAt,
	marketSecondsLeft,
	marketStock,
	pieceStats,
} from "shared/features/armor";
import { nameKeys } from "shared/features/i18n";
import { PlayerView } from "shared/features/profile";
import { formatDuration, formatMoney, formatPercent } from "shared/lib/format";
import { useServerClock } from "client/lib/hooks";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { toast } from "client/lib/toasts";
import { COLORS, ShopButtonSpec, ShopCard, ShopCardProps, ShopCardTone } from "client/lib/ui-kit";
import { ARMOR_ICONS } from "./inventory/inventory-entries";

const TONES: { readonly [K in Rarity]: ShopCardTone } = {
	common: "grey",
	uncommon: "green",
	rare: "blue",
	epic: "purple",
	legendary: "gold",
};
const UNAFFORDABLE = Color3.fromRGB(255, 122, 122);

function cardState(
	offer: MarketOffer,
	index: number,
	rotation: number,
	view: PlayerView,
): { price: ShopCardProps["price"]; button: ShopButtonSpec } {
	const still = () => {};
	if (isOfferSold(view.armor, rotation, index)) {
		return {
			price: { text: t("common.owned"), color: COLORS.success },
			button: { text: t("market.sold"), variant: "slate", disabled: true, onClick: still },
		};
	}
	const affordable = view.money >= offer.price;
	const price = { icon: "$", text: formatMoney(offer.price), color: affordable ? undefined : UNAFFORDABLE };
	if (view.combat.bestWave < offer.needWave) {
		return {
			price,
			button: {
				text: t("market.needWave", { wave: offer.needWave }),
				variant: "slate",
				disabled: true,
				onClick: still,
			},
		};
	}
	return {
		price,
		button: {
			text: t("common.buy"),
			variant: "gold",
			onClick: () => {
				if (view.armor.items.size() >= ARMOR_LIMIT) {
					toast(t("market.full"), "error");
				} else if (!affordable) {
					toast(t("common.notEnoughMoney"), "error");
				} else {
					sendToServer(BUY_ARMOR_REMOTE, rotation, index);
				}
			},
		},
	};
}

export function MarketCards(props: { view: PlayerView }) {
	const now = math.floor(useServerClock(1));
	const rotation = marketRotationAt(now);
	const left = formatDuration(marketSecondsLeft(now));
	return (
		<>
			{marketStock(rotation).map((offer, index) => {
				const piece = findArmorPiece(offer.id);
				const stats = pieceStats(offer);
				const effect = t("armor.stats", {
					health: math.floor(stats.health + 0.5),
					defense: formatPercent(stats.defense),
				});
				const state = cardState(offer, index, rotation, props.view);
				return (
					<ShopCard
						key={`offer_${index}`}
						tone={TONES[offer.rarity]}
						name={t(nameKeys.armor(offer.id))}
						icon={piece !== undefined ? ARMOR_ICONS[piece.slot] : ""}
						effect={`${t(nameKeys.rarity(offer.rarity) as StringKey)}  ·  ${effect}\n${t("market.newIn", { time: left })}`}
						price={state.price}
						buttons={[state.button]}
						rows={1}
						order={index}
					/>
				);
			})}
		</>
	);
}
