// The shop's gear categories: pickaxes, bags and shoes, one card per item. An item costs money only, is kept forever
// and can be equipped any time. Buying and equipping send only the item id; the server checks money and ownership.
import { StringKey } from "shared/config/i18n";
import { nameKeys } from "shared/features/i18n";
import { t } from "client/lib/i18n";
import React from "@rbxts/react";
import { BAGS } from "shared/config/gear/bags";
import { GearBase } from "shared/config/gear/gear";
import { ART } from "shared/config/ui/icons";
import { ATTRIBUTES, TAGS } from "shared/config/world/map-contract";
import { PICKAXES } from "shared/config/gear/pickaxes";
import { SHOES } from "shared/config/gear/shoes";
import {
	BUY_GEAR_REMOTE,
	EQUIP_GEAR_REMOTE,
	GEAR_BY_SLOT,
	GearSlot,
	gearCardState,
	shopSlotOf,
} from "shared/features/upgrades";
import { PlayerView } from "shared/features/profile";
import { formatMoney, formatPercent } from "shared/lib/format";
import { openShop, registerShopCategory } from "client/features/store";
import { ModelIcon, pickaxeTemplate } from "client/lib/model-icon";
import { onPromptForTag } from "client/lib/prompts";
import { sendToServer } from "client/lib/remotes";
import { toast } from "client/lib/toasts";
import { hideDefaultBackpack } from "./pickaxe-hotbar";
import { startPickaxeSwing } from "./pickaxe-swing";
import { COLORS, ShopButtonSpec, ShopCard, ShopCardProps, ShopCardTone } from "client/lib/ui-kit";

const CATEGORIES: ReadonlyArray<{ readonly key: GearSlot; readonly label: StringKey; readonly icon: string }> = [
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

function gearCards(slot: GearSlot, view: PlayerView): React.Element[] {
	const icon = CATEGORIES.find((entry) => entry.key === slot)?.icon ?? "";
	return GEAR_BY_SLOT[slot].map((def, index) => (
		<GearCard key={def.id} slot={slot} icon={icon} index={index} view={view} />
	));
}

export function startShopController(): void {
	hideDefaultBackpack();
	startPickaxeSwing();
	CATEGORIES.forEach((entry, index) =>
		registerShopCategory({
			key: entry.key,
			order: 10 + index * 10,
			icon: entry.icon,
			label: () => t(entry.label),
			cards: (view) => gearCards(entry.key, view),
		}),
	);
	// The stands in the world open the same shop on their own category (decision 084).
	onPromptForTag(TAGS.Shop, (stand) => {
		const slot = shopSlotOf(stand.GetAttribute(ATTRIBUTES.ShopSlot));
		openShop(slot === "all" ? "pickaxe" : slot);
	});
}
