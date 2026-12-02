// The left column of the inventory: the character, four armor slots on its left, pickaxe, weapon and bag on its right,
// and the live numbers below. A tap on a slot shows that thing in the backpack column.
import { UI_ART } from "shared/config/ui/ui-art";
import React from "@rbxts/react";
import { ARMOR_SLOTS, ArmorSlot } from "shared/config/gear/armor";
import { StringKey } from "shared/config/i18n";
import { ART } from "shared/config/ui/icons";
import { armorStats, maxHealthFor } from "shared/features/armor";
import { plainHitDamage } from "shared/features/combat";
import { LoadoutSlotId, Rect, computeBonuses } from "shared/features/equipment";
import { walkSpeedFor } from "shared/features/movement";
import { PlayerView } from "shared/features/profile";
import { formatCompact, formatPercent } from "shared/lib/format";
import { t } from "client/lib/i18n";
import { KIND_ICONS } from "client/lib/item-display";
import { COLORS, FONTS, GlassLayers, Glyph, ORNATE, RADIUS, useHoverScale } from "client/lib/ui-kit";
import { CharacterPreview } from "client/lib/character-preview";
import { ItemFace } from "./inventory/item-face";
import { ARMOR_ICONS, BASE_WALK_SPEED, Entry, GEAR_ICONS, Tab, entriesOf } from "./inventory/inventory-entries";

/** Width the column takes in the window, with its margins. */
export const LOADOUT_WIDTH = 420;

const PANEL_X = 18;
const PANEL_Y = 88;
const PANEL_WIDTH = 396;
const BOTTOM_MARGIN = 16;
const STATS_HEIGHT = 62;
const SLOT_MAX = 84;
const LABEL_HEIGHT = 20;
const EDGE = 10;

interface LoadoutSlotSpec {
	readonly id: LoadoutSlotId;
	readonly label: StringKey;
	readonly icon: string;
	readonly entry?: Entry;
	/** The backpack tab that lists this kind of thing. */
	readonly tab: Tab;
}

function wornArmor(view: PlayerView, gear: ReadonlyArray<Entry>, slot: ArmorSlot): LoadoutSlotSpec {
	const uid = view.armor.equipped[slot];
	return {
		id: slot,
		label: `inventory.slot.${slot}` as StringKey,
		icon: ARMOR_ICONS[slot],
		entry: uid === undefined ? undefined : gear.find((entry) => entry.key === uid),
		tab: "gear",
	};
}

/** The worn aura of this kind. Worn items are grouped apart from spare ones, so the group that is on is the slot. */
function wornAura(effects: ReadonlyArray<Entry>, id: "speedAura" | "pickaxeAura"): LoadoutSlotSpec {
	return {
		id,
		label: `inventory.slot.${id}` as StringKey,
		icon: KIND_ICONS[id],
		entry: effects.find((entry) => entry.slot === id && entry.equipped),
		tab: "effects",
	};
}

/**
 * Armor on the left, gear on the right, and under the character a row of the boots and the two auras. Boots are the
 * shoes the shop sells.
 */
function slotsOf(view: PlayerView): [LoadoutSlotSpec[], LoadoutSlotSpec[], LoadoutSlotSpec[]] {
	const gear = entriesOf(view, "gear");
	const worn = (id: string) => gear.find((entry) => entry.key === id);
	const held = entriesOf(view, "weapons").find((entry) => entry.equipped);
	const left = ARMOR_SLOTS.map((slot) => wornArmor(view, gear, slot));
	const boots: LoadoutSlotSpec = {
		id: "boots",
		label: "inventory.slot.boots",
		icon: GEAR_ICONS.shoes,
		entry: worn(view.gear.equipped.shoes),
		tab: "gear",
	};
	const right: LoadoutSlotSpec[] = [
		{
			id: "pickaxe",
			label: "inventory.slot.pickaxe",
			icon: GEAR_ICONS.pickaxe,
			entry: worn(view.gear.equipped.pickaxe),
			tab: "gear",
		},
		{ id: "weapon", label: "inventory.slot.weapon", icon: "⚔️", entry: held, tab: "weapons" },
		{
			id: "bag",
			label: "inventory.slot.bag",
			icon: GEAR_ICONS.bag,
			entry: worn(view.gear.equipped.bag),
			tab: "gear",
		},
	];
	const effects = entriesOf(view, "effects");
	return [left, right, [boots, wornAura(effects, "speedAura"), wornAura(effects, "pickaxeAura")]];
}

function LoadoutSlot(props: {
	spec: LoadoutSlotSpec;
	x: number;
	y: number;
	size: number;
	chosen: boolean;
	/** How wide the name above may be: neighbours in a row leave less room than a column does. */
	labelWidth: number;
	/** The carried thing belongs here. */
	target: boolean;
	onClick: () => void;
	onPress: (input: InputObject) => void;
}) {
	const entry = props.spec.entry;
	const [hoverScale, hoverEvents] = useHoverScale();
	return (
		<>
			<textlabel
				AnchorPoint={new Vector2(0.5, 0)}
				BackgroundTransparency={1}
				Position={new UDim2(0, props.x + props.size / 2, 0, props.y)}
				Size={new UDim2(0, props.labelWidth, 0, LABEL_HEIGHT)}
				Font={FONTS.display}
				Text={t(props.spec.label)}
				TextColor3={COLORS.white}
				TextScaled={true}
				ZIndex={8}
			>
				<uitextsizeconstraint MaxTextSize={18} MinTextSize={11} />
				<uistroke Color={COLORS.outline} Thickness={1.4} />
			</textlabel>
			<textbutton
				AutoButtonColor={false}
				BackgroundTransparency={1}
				Position={new UDim2(0, props.x, 0, props.y + LABEL_HEIGHT + 2)}
				Size={new UDim2(0, props.size, 0, props.size)}
				Text=""
				ZIndex={7}
				Event={{ ...hoverEvents, Activated: props.onClick, InputBegan: (_, input) => props.onPress(input) }}
			>
				<uiscale Scale={hoverScale} />
				<ItemFace
					entry={entry}
					ghost={props.spec.icon}
					size={props.size}
					chosen={props.chosen}
					target={props.target}
					showWorn={false}
					framed={true}
				/>
			</textbutton>
		</>
	);
}

/** The numbers the server works with, from the same shared formulas. */
function StatRow(props: { view: PlayerView; y: number }) {
	const view = props.view;
	const bonuses = computeBonuses(view.inventory, view.equipped);
	const speed = walkSpeedFor(view.gear.equipped.shoes, bonuses.speedBonus) / BASE_WALK_SPEED;
	const stats: ReadonlyArray<{ label: StringKey; icon: string; value: string }> = [
		{ label: "inventory.stat.health", icon: ART.health, value: formatCompact(maxHealthFor(view.armor)) },
		{ label: "inventory.stat.defense", icon: "🛡️", value: formatPercent(armorStats(view.armor).defense) },
		{ label: "inventory.stat.damage", icon: "⚔️", value: formatCompact(plainHitDamage(view.combat)) },
		{ label: "inventory.stat.speed", icon: ART.speed, value: formatPercent(speed) },
	];
	const gap = 6;
	const width = (PANEL_WIDTH - EDGE * 2 - gap * (stats.size() - 1)) / stats.size();
	return (
		<>
			{stats.map((stat, index) => (
				<frame
					key={stat.label}
					BackgroundTransparency={1}
					Position={new UDim2(0, EDGE + index * (width + gap), 0, props.y)}
					Size={new UDim2(0, width, 0, STATS_HEIGHT)}
					ZIndex={4}
				>
					<GlassLayers radius={RADIUS.large} rim={0.4} thickness={1.5} />
					<textlabel
						BackgroundTransparency={1}
						Position={new UDim2(0, 4, 0, 6)}
						Size={new UDim2(1, -8, 0, 18)}
						Font={FONTS.display}
						Text={t(stat.label)}
						TextColor3={ORNATE.muted}
						TextScaled={true}
						ZIndex={5}
					>
						<uitextsizeconstraint MaxTextSize={18} MinTextSize={10} />
					</textlabel>
					<Glyph
						icon={stat.icon}
						position={new UDim2(0, 6, 0, 30)}
						size={new UDim2(0, 22, 0, 22)}
						textSize={17}
						zIndex={5}
					/>
					<textlabel
						BackgroundTransparency={1}
						Position={new UDim2(0, 30, 0, 29)}
						Size={new UDim2(1, -34, 0, 24)}
						Font={FONTS.display}
						Text={stat.value}
						TextColor3={COLORS.white}
						TextScaled={true}
						TextXAlignment={Enum.TextXAlignment.Left}
						ZIndex={5}
					>
						<uitextsizeconstraint MaxTextSize={21} MinTextSize={10} />
						<uistroke Color={COLORS.outline} Thickness={1.4} />
					</textlabel>
				</frame>
			))}
		</>
	);
}

/** The rows of the column for a window of this height. */
function rowsOf(height: number) {
	const panelHeight = height - PANEL_Y - BOTTOM_MARGIN;
	const rowsHeight = panelHeight - STATS_HEIGHT - EDGE * 2;
	const pitch = rowsHeight / 4;
	const size = math.floor(math.min(SLOT_MAX, pitch - LABEL_HEIGHT - 6));
	return { panelHeight, rowsHeight, pitch, size };
}

const LEFT_SLOTS: ReadonlyArray<LoadoutSlotId> = ["helmet", "chest", "legs"];
const RIGHT_SLOTS: ReadonlyArray<LoadoutSlotId> = ["pickaxe", "weapon", "bag"];
const BOTTOM_SLOTS: ReadonlyArray<LoadoutSlotId> = ["boots", "speedAura", "pickaxeAura"];
/** The row under the character, level with the fourth row the columns would have. */
const BOTTOM_ROW = 3;

/** Left edge of square number `index` of the bottom row: under the left column, in the middle, under the right one. */
function bottomX(index: number, size: number): number {
	return EDGE + (index * (PANEL_WIDTH - EDGE * 2 - size)) / (BOTTOM_SLOTS.size() - 1);
}

/** Where each slot's square is, in the window's design pixels: where a carried thing can be dropped. */
export function loadoutSlotRects(height: number): Array<{ readonly slot: LoadoutSlotId; readonly rect: Rect }> {
	const { pitch, size } = rowsOf(height);
	const column = (slots: ReadonlyArray<LoadoutSlotId>, x: number) =>
		slots.map((slot, index) => ({
			slot,
			rect: {
				x: PANEL_X + x,
				y: PANEL_Y + EDGE + index * pitch + LABEL_HEIGHT + 2,
				width: size,
				height: size,
			},
		}));
	const bottom = BOTTOM_SLOTS.map((slot, index) => ({
		slot,
		rect: {
			x: PANEL_X + bottomX(index, size),
			y: PANEL_Y + EDGE + BOTTOM_ROW * pitch + LABEL_HEIGHT + 2,
			width: size,
			height: size,
		},
	}));
	return [...column(LEFT_SLOTS, EDGE), ...column(RIGHT_SLOTS, PANEL_WIDTH - EDGE - size), ...bottom];
}

export function LoadoutPanel(props: {
	view: PlayerView;
	/** The window's height; the slots shrink with it on a phone. */
	height: number;
	chosen?: string;
	/** `slot` tells empty slots apart: with no `key` the window remembers which one was tapped. */
	onPick: (tab: Tab, key: string | undefined, slot: string) => void;
	/** The slot of the thing being carried, if any. */
	carriedSlot?: LoadoutSlotId;
	onPress: (entry: Entry, input: InputObject) => void;
}) {
	const { panelHeight, pitch, size } = rowsOf(props.height);
	const [left, right, bottom] = slotsOf(props.view);
	const square = (spec: LoadoutSlotSpec, x: number, y: number, labelWidth: number) => (
		<LoadoutSlot
			key={spec.label}
			spec={spec}
			x={x}
			y={y}
			labelWidth={labelWidth}
			size={size}
			chosen={props.chosen === (spec.entry?.key ?? `empty-${spec.label}`)}
			target={props.carriedSlot === spec.id}
			onClick={() => props.onPick(spec.tab, spec.entry?.key, spec.label)}
			onPress={(input) => {
				if (spec.entry !== undefined) {
					props.onPress(spec.entry, input);
				}
			}}
		/>
	);
	const column = (specs: ReadonlyArray<LoadoutSlotSpec>, x: number) =>
		specs.map((spec, index) => square(spec, x, EDGE + index * pitch, size + 14));
	const worn = props.view.gear.equipped;
	const previewX = EDGE + size + 10;
	return (
		<frame
			BackgroundTransparency={1}
			Position={new UDim2(0, PANEL_X, 0, PANEL_Y)}
			Size={new UDim2(0, PANEL_WIDTH, 0, panelHeight)}
			ZIndex={3}
		>
			<GlassLayers rim={0.2} art="panel_frame" />
			{/* The alcove behind the character: a tall arch of darker stone with a thin rim. */}
			<imagelabel
				BackgroundTransparency={1}
				Position={new UDim2(0, previewX, 0, EDGE + 4)}
				Size={new UDim2(0, PANEL_WIDTH - previewX * 2, 0, BOTTOM_ROW * pitch - 24)}
				Image={UI_ART.alcove_arch}
				ScaleType={Enum.ScaleType.Stretch}
				ZIndex={2}
			/>
			<CharacterPreview
				signature={`${worn.pickaxe}|${worn.bag}|${worn.shoes}|${props.view.combat.equipped}`}
				x={EDGE}
				y={EDGE}
				width={PANEL_WIDTH - EDGE * 2}
				turnInset={previewX - EDGE}
				height={BOTTOM_ROW * pitch}
			/>
			{column(left, EDGE)}
			{column(right, PANEL_WIDTH - EDGE - size)}
			{bottom.map((spec, index) => square(spec, bottomX(index, size), EDGE + BOTTOM_ROW * pitch, size + 26))}
			<StatRow view={props.view} y={panelHeight - STATS_HEIGHT - EDGE} />
		</frame>
	);
}
