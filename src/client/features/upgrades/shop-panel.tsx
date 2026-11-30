// Shop panel: a catalogue. One tab per slot (pickaxes, bags, shoes), one card per item. Everything is for sale
// at once: an item costs money only, is kept forever and can be equipped any time.
// Buying and equipping send only the item id; the server checks distance, money and ownership.
import { StringKey } from "shared/config/i18n";
import { nameKeys } from "shared/features/i18n";
import { t } from "client/lib/i18n";
import React, { useState } from "@rbxts/react";
import { BAGS } from "shared/config/bags";
import { GearBase } from "shared/config/gear";
import { ART } from "shared/config/icons";
import { ATTRIBUTES, TAGS } from "shared/config/map-contract";
import { PICKAXES } from "shared/config/pickaxes";
import { SHOES } from "shared/config/shoes";
import {
	BUY_GEAR_REMOTE,
	EQUIP_GEAR_REMOTE,
	GEAR_BY_SLOT,
	GearSlot,
	gearCardState,
	isGearSlot,
	ShopSlot,
	shopSlotOf,
} from "shared/features/upgrades";
import { PlayerView } from "shared/features/profile";
import { formatMoney, formatPercent } from "shared/lib/format";
import { useView } from "client/features/profile";
import { ModelIcon, pickaxeTemplate } from "client/lib/model-icon";
import { closePanel, openPanel } from "client/lib/panels";
import { onPromptForTag } from "client/lib/prompts";
import { sendToServer } from "client/lib/remotes";
import { toast } from "client/lib/toasts";
import { hideDefaultBackpack } from "./pickaxe-hotbar";
import { startPickaxeSwing } from "./pickaxe-swing";
import {
	COLORS,
	ShopButtonSpec,
	ShopCard,
	ShopCardProps,
	ShopCardTone,
	ShopStrip,
	ShopWindow,
} from "client/lib/ui-kit";

const TABS: ReadonlyArray<{ readonly key: GearSlot; readonly label: StringKey; readonly icon: string }> = [
	{ key: "pickaxe", label: "shop.tab.pickaxe", icon: "⛏️" },
	{ key: "bag", label: "shop.tab.bag", icon: ART.inventory },
	{ key: "shoes", label: "shop.tab.shoes", icon: ART.speed },
];

const BASE_WALK_SPEED = 16;

/** Card colours climb along the catalogue, so the best gear looks the best. */
const TONE_STEPS: ReadonlyArray<ShopCardTone> = ["grey", "green", "blue", "purple", "gold"];

function toneOf(index: number, count: number): ShopCardTone {
	const step = math.floor((index * TONE_STEPS.size()) / count);
	return TONE_STEPS[math.clamp(step, 0, TONE_STEPS.size() - 1)];
}

/** The price turns red when the player cannot pay it. */
const UNAFFORDABLE = Color3.fromRGB(255, 122, 122);

/** The line under the picture: what the item does. */
function effectOf(slot: GearSlot, index: number): string {
	if (slot === "pickaxe") {
		const def = PICKAXES[index];
		return def.special !== undefined
			? `⚡ ${t(nameKeys.gearSpecial(def.id))}`
			: t("shop.pickaxeStats", { power: def.power, seconds: def.swingSeconds });
	}
	if (slot === "bag") {
		return t("shop.bagEffect", { capacity: BAGS[index].capacity });
	}
	const faster = SHOES[index].walkSpeed / BASE_WALK_SPEED - 1;
	return faster > 0 ? t("shop.shoesFaster", { percent: formatPercent(faster) }) : t("shop.shoesNormal");
}

/** Pickaxes have the map author's 3D models; bags and shoes keep their emoji. */
function modelOf(id: string): Instance | undefined {
	const pickaxe = PICKAXES.find((def) => def.id === id);
	return pickaxe !== undefined ? pickaxeTemplate(pickaxe.tool) : undefined;
}

/** The price line and the button of a card: buy, equip or "in use". The server checks every request again. */
function offerOf(def: GearBase, view: PlayerView): { price: ShopCardProps["price"]; button: ShopButtonSpec } {
	const state = gearCardState(def.id, view.gear);
	if (state === "equipped") {
		return {
			price: { text: t("shop.current"), color: COLORS.success },
			button: { text: t("common.equipped"), variant: "slate", disabled: true, onClick: () => {} },
		};
	}
	if (state === "owned") {
		return {
			price: { text: t("common.owned") },
			button: {
				text: t("common.equip"),
				variant: "success",
				onClick: () => sendToServer(EQUIP_GEAR_REMOTE, def.id),
			},
		};
	}
	const affordable = view.money >= def.price;
	return {
		price: { icon: "$", text: formatMoney(def.price), color: affordable ? undefined : UNAFFORDABLE },
		button: {
			text: t("common.buy"),
			variant: "gold",
			// Always bright, as in the mockup. Without the money it only explains; the server checks the price anyway.
			onClick: () => {
				if (affordable) {
					sendToServer(BUY_GEAR_REMOTE, def.id);
				} else {
					toast(t("common.notEnoughMoney"), "error");
				}
			},
		},
	};
}

function GearCard(props: { slot: GearSlot; icon: string; index: number; view: PlayerView }) {
	const items = GEAR_BY_SLOT[props.slot];
	const def = items[props.index];
	const offer = offerOf(def, props.view);
	const template = modelOf(def.id);
	return (
		<ShopCard
			tone={toneOf(props.index, items.size())}
			name={t(nameKeys.gear(def.id))}
			icon={props.icon}
			art={
				template !== undefined ? (
					<ModelIcon template={template} size={UDim2.fromScale(1, 1)} zIndex={6} />
				) : undefined
			}
			effect={effectOf(props.slot, props.index)}
			price={offer.price}
			buttons={[offer.button]}
			rows={1}
			active={gearCardState(def.id, props.view.gear) === "equipped"}
			order={props.index}
		/>
	);
}

/** `shop` = what the stand sells (decision 058): a stand with one slot shows only that tab. */
function ShopPanel(props: { shop: ShopSlot; title: string }) {
	const view = useView();
	const [chosen, setTab] = useState<GearSlot>("pickaxe");
	const tab: GearSlot = props.shop === "all" ? chosen : props.shop;
	const tabs = TABS.filter((entry) => props.shop === "all" || entry.key === props.shop);
	const icon = TABS.find((entry) => entry.key === tab)?.icon ?? "";
	return (
		<ShopWindow
			title={props.title}
			tabs={tabs.map((entry) => ({ key: entry.key, label: t(entry.label), icon: entry.icon }))}
			selected={tab}
			onSelect={(key) => {
				if (isGearSlot(key)) {
					setTab(key);
				}
			}}
			onClose={closePanel}
		>
			{/* One strip per tab, so a new tab starts scrolled to the left. */}
			<ShopStrip key={tab}>
				{view !== undefined &&
					GEAR_BY_SLOT[tab].map((def, index) => (
						<GearCard key={def.id} slot={tab} icon={icon} index={index} view={view} />
					))}
			</ShopStrip>
		</ShopWindow>
	);
}

export function startShopController(): void {
	hideDefaultBackpack();
	startPickaxeSwing();
	// Gear is sold at physical stands (decision 058); the dock's old shop button became the Robux store (store feature).
	onPromptForTag(TAGS.Shop, (stand) => {
		const shop = shopSlotOf(stand.GetAttribute(ATTRIBUTES.ShopSlot));
		const title = shop === "all" ? t("shop.title") : t(`shop.stand.${shop}` as StringKey);
		openPanel({
			key: `shop_${shop}`,
			title,
			ownWindow: true,
			render: () => <ShopPanel shop={shop} title={title} />,
		});
	});
}
