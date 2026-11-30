// Equipment panel: active bonuses first, then the items by category (tabs), one card per kind of item.
// Uses the same shared computeBonuses as the server, and feeds it into every preview on the client.
import { StringKey } from "shared/config/i18n";
import { nameKeys } from "shared/features/i18n";
import { t } from "client/lib/i18n";
import React, { useState } from "@rbxts/react";
import { ITEMS, ItemKind } from "shared/config/items";
import { ORES } from "shared/config/ores";
import {
	BONUS_CAPS,
	EQUIP_BEST_REMOTE,
	EQUIP_REMOTE,
	MAX_PETS,
	SELL_ITEM_REMOTE,
	UNEQUIP_REMOTE,
	ItemGroup,
	computeBonuses,
	countOfKind,
	groupInventory,
	itemSellValue,
} from "shared/features/equipment";
import { getPickaxe, hitsRequired } from "shared/features/mining";
import { shoesFor, walkSpeedFor } from "shared/features/movement";
import { PlayerView } from "shared/features/profile";
import { formatMoney, formatPercent } from "shared/lib/format";
import { registerHudButton, registerHudStat } from "client/features/hud";
import { useView } from "client/features/profile";
import { setClientSellMultiplier } from "client/features/selling";
import { KIND_ICONS, RARITY_LIGHT, RARITY_RAMPS, effectText } from "client/lib/item-display";
import { ModelIcon, petTemplate } from "client/lib/model-icon";
import { openPanel } from "client/lib/panels";
import { sendToServer } from "client/lib/remotes";
import {
	Button,
	ButtonRow,
	ItemSlot,
	Label,
	RowCard,
	SlotGrid,
	TEXT_SIZES,
	Tabs,
	rowItemWidth,
} from "client/lib/ui-kit";

function bonusesOf(view: PlayerView) {
	return computeBonuses(view.inventory, view.equipped);
}

/** The active bonuses in one short line, so the item row fits without scrolling down. */
function Summary(props: { view: PlayerView }) {
	const view = props.view;
	const bonuses = bonusesOf(view);
	const base = shoesFor(view.gear.equipped.shoes).walkSpeed;
	const pickaxe = getPickaxe(view.gear.equipped.pickaxe);
	const speed = math.floor(walkSpeedFor(view.gear.equipped.shoes, bonuses.speedBonus));
	const sell = t("equip.sell", { value: string.format("%.2f", bonuses.sellMultiplier) });
	const walk = t("equip.walk", { base, speed });
	const ore = t("equip.ore", {
		amount: string.format("%.2f", 1 + bonuses.yieldBonus),
		hits: hitsRequired(ORES.iron.hardness, pickaxe.power),
	});
	return (
		<>
			<Label text={`${sell}   ·   ${walk}   ·   ${ore}`} tone="gold" size={TEXT_SIZES.small + 1} order={1} />
			{bonuses.petCapped && (
				<Label
					text={t("equip.petCap", { percent: formatPercent(BONUS_CAPS.pets) })}
					tone="danger"
					size={TEXT_SIZES.small}
					order={2}
				/>
			)}
		</>
	);
}

/** Pinned under the item row: one tap puts on the best items. */
function EquipmentFooter() {
	const view = useView();
	return (
		<Button
			text={t("equip.best")}
			onClick={() => sendToServer(EQUIP_BEST_REMOTE)}
			disabled={view === undefined || view.inventory.size() === 0}
			order={1}
		/>
	);
}

const TABS: ReadonlyArray<{ readonly key: ItemKind; readonly label: StringKey }> = [
	{ key: "pet", label: "equip.tab.pet" },
	{ key: "speedAura", label: "equip.tab.speedAura" },
	{ key: "pickaxeAura", label: "equip.tab.pickaxeAura" },
];

function isKind(value: string): value is ItemKind {
	return value === "pet" || value === "speedAura" || value === "pickaxeAura";
}

/** What is in the slots of this kind right now. */
function slotText(view: PlayerView, kind: ItemKind): string {
	if (kind === "pet") {
		return t("equip.petsInfo", { count: view.equipped.pets.size(), max: MAX_PETS });
	}
	const uid = kind === "speedAura" ? view.equipped.speedAura : view.equipped.pickaxeAura;
	const owned = uid === undefined ? undefined : view.inventory.find((entry) => entry.uid === uid);
	const slot = t(nameKeys.kind(kind));
	return owned === undefined
		? t("equip.slotEmpty", { slot })
		: t("equip.slotItem", { slot, item: t(nameKeys.item(owned.item)) });
}

const SLOT = 74;
/** The grid always shows at least this many squares, so it reads as a bag with room left. */
const MIN_SLOTS = 14;

function groupKey(group: ItemGroup): string {
	return `${group.item}_${group.equipped}`;
}

/** The chosen item under the grid: picture, name, effect and its buttons. Actions use the first copy. */
function SelectedRow(props: { group: ItemGroup }) {
	const group = props.group;
	const def = ITEMS[group.item];
	const uid = group.uids[0];
	const model = def.kind === "pet" ? petTemplate(group.item) : undefined;
	const action = group.equipped ? (
		<Button text={t("common.unequip")} variant="secondary" onClick={() => sendToServer(UNEQUIP_REMOTE, uid)} />
	) : (
		<Button text={t("common.equip")} variant="success" onClick={() => sendToServer(EQUIP_REMOTE, uid)} />
	);
	return (
		<RowCard
			icon={KIND_ICONS[def.kind]}
			ramp={RARITY_RAMPS[def.rarity]}
			art={
				model !== undefined ? <ModelIcon template={model} size={UDim2.fromScale(1, 1)} zIndex={4} /> : undefined
			}
			title={t(nameKeys.item(group.item))}
			subtitle={`${t(nameKeys.rarity(def.rarity))}  ·  ${effectText(def.kind, def.bonus)}`}
			reward={group.equipped ? undefined : { icon: "$", text: formatMoney(itemSellValue(group.item)) }}
			action={
				group.equipped ? (
					action
				) : (
					<ButtonRow count={2}>
						<Button
							text={t("common.equip")}
							variant="success"
							textSize={TEXT_SIZES.small}
							onClick={() => sendToServer(EQUIP_REMOTE, uid)}
							width={rowItemWidth(2)}
							order={1}
						/>
						<Button
							text="$"
							variant="danger"
							textSize={TEXT_SIZES.small}
							onClick={() => sendToServer(SELL_ITEM_REMOTE, uid)}
							width={rowItemWidth(2)}
							order={2}
						/>
					</ButtonRow>
				)
			}
			actionWidth={group.equipped ? 120 : 170}
			accent={RARITY_LIGHT[def.rarity]}
			order={6}
		/>
	);
}

/** The items of one kind as squares with a count; a tap picks one for the row under the grid. */
function InventoryGrid(props: { groups: ItemGroup[]; chosen?: string; onPick: (key: string) => void }) {
	const empty = math.max(0, MIN_SLOTS - props.groups.size());
	const blanks: number[] = [];
	for (let index = 0; index < empty; index++) {
		blanks.push(index);
	}
	return (
		<SlotGrid cell={SLOT} order={5}>
			{props.groups.map((group, index) => {
				const def = ITEMS[group.item];
				const model = def.kind === "pet" ? petTemplate(group.item) : undefined;
				return (
					<ItemSlot
						key={groupKey(group)}
						icon={KIND_ICONS[def.kind]}
						ramp={RARITY_RAMPS[def.rarity]}
						art={
							model !== undefined ? (
								<ModelIcon template={model} size={UDim2.fromScale(1, 1)} zIndex={4} />
							) : undefined
						}
						count={group.uids.size()}
						equipped={group.equipped}
						selected={props.chosen === groupKey(group)}
						onClick={() => props.onPick(groupKey(group))}
						order={index}
					/>
				);
			})}
			{blanks.map((index) => (
				<ItemSlot key={`blank_${index}`} icon="" order={1000 + index} />
			))}
		</SlotGrid>
	);
}

function EquipmentPanel() {
	const view = useView();
	const [tab, setTab] = useState<ItemKind>("pet");
	const [chosen, setChosen] = useState<string | undefined>(undefined);
	if (view === undefined) {
		return <Label text={t("common.loading")} tone="muted" />;
	}
	const groups = groupInventory(view.inventory, view.equipped, tab);
	// The chosen square, or the first one, so the row under the grid always shows something.
	const picked = groups.find((group) => groupKey(group) === chosen) ?? groups[0];
	return (
		<>
			<Summary view={view} />
			<Tabs
				items={TABS.map((entry) => ({
					key: entry.key,
					label: t(entry.label),
					count: countOfKind(view.inventory, entry.key),
				}))}
				selected={tab}
				onSelect={(key) => {
					if (isKind(key)) {
						setTab(key);
					}
				}}
				order={3}
			/>
			<Label text={slotText(view, tab)} tone="muted" size={TEXT_SIZES.small + 1} order={4} />
			{groups.size() === 0 && <Label text={t("equip.empty")} tone="muted" align="center" order={4} />}
			<InventoryGrid
				groups={groups}
				chosen={picked !== undefined ? groupKey(picked) : undefined}
				onPick={setChosen}
			/>
			{picked !== undefined && <SelectedRow group={picked} />}
		</>
	);
}

export function startEquipmentController(): void {
	setClientSellMultiplier((view) => bonusesOf(view).sellMultiplier);

	registerHudButton(
		"🎒",
		() => t("menu.items"),
		() =>
			openPanel({
				key: "equipment",
				title: t("equip.title"),
				icon: "🎒",
				render: () => <EquipmentPanel />,
				footer: () => <EquipmentFooter />,
			}),
		10,
		"orange",
	);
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
