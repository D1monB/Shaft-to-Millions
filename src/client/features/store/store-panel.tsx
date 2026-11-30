// The store panel (decision 057): boosters for crystals (the free path) or Robux, crystal and money packs for Robux.
// Every button only asks: crystals go through BuyBoost (the server checks and charges), Robux through Roblox's own
// purchase prompt (the server grants in ProcessReceipt). Robux items stay hidden until their product id is set.
import React, { useState } from "@rbxts/react";
import { MarketplaceService, Players } from "@rbxts/services";
import { BOOSTERS, BOOSTER_IDS, BoosterId, CRYSTAL_PORTION_SECONDS } from "shared/config/boosters";
import { StringKey } from "shared/config/i18n";
import { StoreProduct } from "shared/config/store";
import { baseEffects } from "shared/features/base";
import { BUY_BOOST_REMOTE, boostSecondsLeft } from "shared/features/boosters";
import { ROBUX_CHESTS_ALLOWED_ATTRIBUTE } from "shared/features/chests";
import { PlayerView } from "shared/features/profile";
import { moneyPackAmount, visibleProducts, packLayer } from "shared/features/store";
import { formatDuration, formatMoney } from "shared/lib/format";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { toast } from "client/lib/toasts";
import { ART } from "shared/config/icons";
import { closePanel } from "client/lib/panels";
import { Label, ShopButtonSpec, ShopCard, ShopCardTone, ShopStrip, ShopWindow } from "client/lib/ui-kit";

/** The price turns red when the player cannot pay it. */
const UNAFFORDABLE = Color3.fromRGB(255, 122, 122);

function buyRobux(product: StoreProduct): void {
	const productId = product.productId;
	if (productId !== undefined) {
		MarketplaceService.PromptProductPurchase(Players.LocalPlayer, productId);
	}
}

function robuxText(product: StoreProduct): string {
	return `R$ ${product.robuxPrice}`;
}

export type StoreTab = "boosters" | "crystals" | "money";

const TABS: ReadonlyArray<{ readonly key: StoreTab; readonly icon: string }> = [
	{ key: "boosters", icon: ART.potionPurple },
	{ key: "crystals", icon: ART.gem },
	{ key: "money", icon: ART.cash },
];
const BOOSTER_LOOK: { readonly [K in BoosterId]: { icon: string; tone: ShopCardTone } } = {
	money: { icon: ART.potionYellow, tone: "gold" },
	ore: { icon: ART.potionBlue, tone: "blue" },
	line: { icon: ART.potionGreen, tone: "green" },
};
const PACK_TONES: ReadonlyArray<ShopCardTone> = ["green", "blue", "purple", "gold"];

function isStoreTab(value: string): value is StoreTab {
	return value === "boosters" || value === "crystals" || value === "money";
}

/** A booster is sold for crystals, and also for Robux when its product id is set. */
function BoosterCard(props: { id: BoosterId; view: PlayerView; robux?: StoreProduct; rows: number; order: number }) {
	const def = BOOSTERS[props.id];
	const look = BOOSTER_LOOK[props.id];
	const robux = props.robux;
	const left = boostSecondsLeft(props.view.boosts, props.id, os.time());
	const minutes = math.floor((CRYSTAL_PORTION_SECONDS + baseEffects(props.view.base).boostSeconds) / 60);
	const affordable = props.view.crystals >= def.crystalPrice;
	const buttons: ShopButtonSpec[] = [
		{
			text: t("common.buy"),
			variant: "gold",
			// Always bright, as in the mockup. Without the crystals it only explains; the server checks the price anyway.
			onClick: () => {
				if (affordable) {
					sendToServer(BUY_BOOST_REMOTE, props.id);
				} else {
					toast(t("common.notEnoughCrystals"), "error");
				}
			},
		},
	];
	if (robux !== undefined) {
		buttons.push({ text: robuxText(robux), variant: "success", onClick: () => buyRobux(robux) });
	}
	return (
		<ShopCard
			tone={look.tone}
			icon={look.icon}
			name={t(`booster.${props.id}` as StringKey)}
			effect={
				left > 0
					? t("store.timeLeft", { time: formatDuration(left) })
					: `${t(`booster.${props.id}.hint` as StringKey)} · ${t("store.minutes", { minutes })}`
			}
			price={{ icon: "💎", text: `${def.crystalPrice}`, color: affordable ? undefined : UNAFFORDABLE }}
			buttons={buttons}
			rows={props.rows}
			active={left > 0}
			order={props.order}
		/>
	);
}

function packName(product: StoreProduct, view: PlayerView): string {
	const grant = product.grant;
	if (grant.kind === "crystals") {
		return `+${grant.amount} 💎`;
	}
	if (grant.kind === "money") {
		return `+${formatMoney(moneyPackAmount(grant.amount, packLayer(view)))}`;
	}
	return t("store.allBoosters", { hours: grant.seconds / 3600 });
}

function packIcon(product: StoreProduct, index: number): string {
	const kind = product.grant.kind;
	if (kind === "crystals") {
		return index === 0 ? ART.gem : index === 1 ? ART.gemPile : ART.gemChest;
	}
	if (kind === "money") {
		return index === 0 ? ART.cashBag : index === 1 ? ART.cashPile : ART.cashChest;
	}
	return ART.potionPurple;
}

/** A pack for Robux. Pressing the button only opens Roblox's own purchase prompt. */
function PackCard(props: {
	product: StoreProduct;
	view: PlayerView;
	tone: ShopCardTone;
	icon: string;
	rows: number;
	order: number;
}) {
	return (
		<ShopCard
			tone={props.tone}
			icon={props.icon}
			name={packName(props.product, props.view)}
			price={{ text: robuxText(props.product) }}
			buttons={[{ text: t("common.buy"), variant: "gold", onClick: () => buyRobux(props.product) }]}
			rows={props.rows}
			order={props.order}
		/>
	);
}

function storeCards(view: PlayerView, tab: StoreTab): React.Element[] {
	const randomAllowed = Players.LocalPlayer.GetAttribute(ROBUX_CHESTS_ALLOWED_ATTRIBUTE) === true;
	const products = visibleProducts(randomAllowed);
	if (tab === "boosters") {
		const single = (id: BoosterId) =>
			products.find(
				(product) =>
					product.grant.kind === "boost" &&
					product.grant.boosters.size() === 1 &&
					product.grant.boosters[0] === id,
			);
		const rows = BOOSTER_IDS.some((id) => single(id) !== undefined) ? 2 : 1;
		const cards: React.Element[] = BOOSTER_IDS.map((id, index) => (
			<BoosterCard key={id} id={id} view={view} robux={single(id)} rows={rows} order={index} />
		));
		products
			.filter((product) => product.grant.kind === "boost" && product.grant.boosters.size() > 1)
			.forEach((product, index) =>
				cards.push(
					<PackCard
						key={product.id}
						product={product}
						view={view}
						tone="purple"
						icon={ART.potionPurple}
						rows={rows}
						order={BOOSTER_IDS.size() + index}
					/>,
				),
			);
		return cards;
	}
	return products
		.filter((product) => product.grant.kind === tab)
		.map((product, index) => (
			<PackCard
				key={product.id}
				product={product}
				view={view}
				tone={PACK_TONES[math.min(index, PACK_TONES.size() - 1)]}
				icon={packIcon(product, index)}
				rows={1}
				order={index}
			/>
		));
}

/** The store window: the shop button of the main screen and the "+" buttons next to the currencies. */
export function StorePanel(props: { tab?: StoreTab }) {
	const view = useView();
	const [tab, setTab] = useState<StoreTab>(props.tab ?? "boosters");
	const cards = view !== undefined ? storeCards(view, tab) : [];
	return (
		<ShopWindow
			title={t("store.title")}
			tabs={TABS.map((entry) => ({
				key: entry.key,
				label: t(`store.${entry.key}` as StringKey),
				icon: entry.icon,
			}))}
			selected={tab}
			onSelect={(key) => {
				if (isStoreTab(key)) {
					setTab(key);
				}
			}}
			onClose={closePanel}
		>
			<ShopStrip>{cards}</ShopStrip>
			{cards.size() === 0 && (
				<frame
					BackgroundTransparency={1}
					Position={new UDim2(0, 16, 0.4, 0)}
					Size={new UDim2(1, -32, 0, 60)}
					ZIndex={4}
				>
					<Label
						text={view === undefined ? t("common.loading") : t("store.robuxSoon")}
						tone="muted"
						align="center"
					/>
				</frame>
			)}
		</ShopWindow>
	);
}
