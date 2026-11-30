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
import { ART } from "shared/config/icons";
import { Rarity } from "shared/config/items";
import { ITEM_CARD_HEIGHT, ITEM_CARD_WIDTH, RarityCard } from "client/lib/item-card";
import { RARITY_LIGHT, RARITY_RAMPS } from "client/lib/item-display";
import { Button, CardStrip, Label, SideLayout, SideTabs, Stack, StripSlot, TEXT_SIZES } from "client/lib/ui-kit";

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

const TAB_ICONS: { readonly [K in StoreTab]: string } = {
	boosters: ART.potionPurple,
	crystals: ART.gem,
	money: ART.cash,
};
const BOOSTER_ART: { readonly [K in BoosterId]: { icon: string; rarity: Rarity } } = {
	money: { icon: ART.potionYellow, rarity: "legendary" },
	ore: { icon: ART.potionBlue, rarity: "rare" },
	line: { icon: ART.potionGreen, rarity: "uncommon" },
};
const PACK_RARITY: ReadonlyArray<Rarity> = ["uncommon", "rare", "epic", "legendary"];
const ONE_ROW = 56;
const TWO_ROWS = 104;

function isStoreTab(value: string): value is StoreTab {
	return value === "boosters" || value === "crystals" || value === "money";
}

function BoosterCard(props: { id: BoosterId; view: PlayerView; products: StoreProduct[]; order: number }) {
	const def = BOOSTERS[props.id];
	const art = BOOSTER_ART[props.id];
	const left = boostSecondsLeft(props.view.boosts, props.id, os.time());
	const robux = props.products.find(
		(product) =>
			product.grant.kind === "boost" &&
			product.grant.boosters.size() === 1 &&
			product.grant.boosters[0] === props.id,
	);
	const minutes = math.floor((CRYSTAL_PORTION_SECONDS + baseEffects(props.view.base).boostSeconds) / 60);
	return (
		<RarityCard
			ramp={RARITY_RAMPS[art.rarity]}
			light={RARITY_LIGHT[art.rarity]}
			icon={art.icon}
			name={t(`booster.${props.id}` as StringKey)}
			pill={left > 0 ? formatDuration(left) : t("store.off")}
			effect={t(`booster.${props.id}.hint` as StringKey)}
			highlighted={left > 0}
			rays={left > 0}
			footerHeight={robux !== undefined ? TWO_ROWS : ONE_ROW}
			footer={
				<Stack gap={4}>
					<Button
						text={t("store.forCrystals", { minutes, price: def.crystalPrice })}
						variant="crystal"
						disabled={props.view.crystals < def.crystalPrice}
						textSize={TEXT_SIZES.small}
						onClick={() => sendToServer(BUY_BOOST_REMOTE, props.id)}
						order={1}
					/>
					{robux !== undefined && (
						<Button
							text={robuxText(robux)}
							variant="success"
							textSize={TEXT_SIZES.small}
							onClick={() => buyRobux(robux)}
							order={2}
						/>
					)}
				</Stack>
			}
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

function PackCard(props: { product: StoreProduct; view: PlayerView; index: number; count: number }) {
	const rarity =
		PACK_RARITY[math.clamp(math.floor((props.index * PACK_RARITY.size()) / math.max(props.count, 1)), 0, 3)];
	return (
		<RarityCard
			ramp={RARITY_RAMPS[rarity]}
			light={RARITY_LIGHT[rarity]}
			icon={packIcon(props.product, props.index)}
			name={packName(props.product, props.view)}
			pill={robuxText(props.product)}
			effect={props.product.grant.kind === "boost" ? t("store.boosters") : ""}
			rays={props.index === props.count - 1}
			footerHeight={ONE_ROW}
			footer={
				<Button
					text={robuxText(props.product)}
					variant="success"
					textSize={TEXT_SIZES.small + 2}
					onClick={() => buyRobux(props.product)}
				/>
			}
			order={props.index}
		/>
	);
}

/** Cards side by side in a left-right strip, all of one height. */
function Strip(props: { cards: React.Element[]; height: number }) {
	return (
		<CardStrip cardWidth={ITEM_CARD_WIDTH} cardHeight={props.height} order={2}>
			{props.cards.map((card, index) => (
				<StripSlot key={`card_${index}`} width={ITEM_CARD_WIDTH} height={props.height} order={index}>
					{card}
				</StripSlot>
			))}
		</CardStrip>
	);
}

function StoreContent(props: { view: PlayerView; tab: StoreTab }) {
	const randomAllowed = Players.LocalPlayer.GetAttribute(ROBUX_CHESTS_ALLOWED_ATTRIBUTE) === true;
	const products = visibleProducts(randomAllowed);
	if (props.tab === "boosters") {
		const hasRobux = products.some((product) => product.grant.kind === "boost");
		const bundles = products.filter(
			(product) => product.grant.kind === "boost" && product.grant.boosters.size() > 1,
		);
		const cards: React.Element[] = BOOSTER_IDS.map((id, index) => (
			<BoosterCard id={id} view={props.view} products={products} order={index} />
		));
		bundles.forEach((product, index) =>
			cards.push(<PackCard product={product} view={props.view} index={index} count={bundles.size()} />),
		);
		return <Strip cards={cards} height={ITEM_CARD_HEIGHT + (hasRobux ? TWO_ROWS : ONE_ROW)} />;
	}
	const kind = props.tab === "crystals" ? "crystals" : "money";
	const packs = products.filter((product) => product.grant.kind === kind);
	if (packs.size() === 0) {
		return <Label text={t("store.robuxSoon")} tone="muted" align="center" order={2} />;
	}
	return (
		<Strip
			cards={packs.map((product, index) => (
				<PackCard product={product} view={props.view} index={index} count={packs.size()} />
			))}
			height={ITEM_CARD_HEIGHT + ONE_ROW}
		/>
	);
}

export function StorePanel(props: { tab?: StoreTab }) {
	const view = useView();
	const [tab, setTab] = useState<StoreTab>(props.tab ?? "boosters");
	if (view === undefined) {
		return <Label text={t("common.loading")} tone="muted" />;
	}
	const tabs: StoreTab[] = ["boosters", "crystals", "money"];
	return (
		<SideLayout
			height={ITEM_CARD_HEIGHT + TWO_ROWS + 30}
			tabs={
				<SideTabs
					items={tabs.map((key) => ({ key, label: t(`store.${key}` as StringKey), icon: TAB_ICONS[key] }))}
					selected={tab}
					onSelect={(key) => {
						if (isStoreTab(key)) {
							setTab(key);
						}
					}}
				/>
			}
		>
			<StoreContent view={view} tab={tab} />
		</SideLayout>
	);
}
