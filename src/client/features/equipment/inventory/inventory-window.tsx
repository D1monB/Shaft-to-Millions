// The inventory in two columns (decisions 093, 095): the character with its slots and stats on the left
// (loadout-panel.tsx), on the right the backpack (backpack-grid.tsx) with its buttons (inventory-controls.tsx), and
// above them the two currencies and the title. Buttons send requests; the server decides.
import React, { useRef, useState } from "@rbxts/react";
import { ART } from "shared/config/ui/icons";
import { StringKey } from "shared/config/i18n";
import { DropTarget, isInside, resolveDrop } from "shared/features/equipment";
import { formatCompact, formatMoney } from "shared/lib/format";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { ModelIcon } from "client/lib/model-icon";
import { closePanel } from "client/lib/panels";
import { toast } from "client/lib/toasts";
import {
	AMETHYST,
	COLORS,
	CloseSquare,
	CurrencyPill,
	FONTS,
	GlassLayers,
	Glyph,
	MockupWindow,
	ORNATE,
	WindowTitle,
	RADIUS,
	useFromScreen,
	windowRoom,
} from "client/lib/ui-kit";
import { BackpackGrid } from "./backpack-grid";
import { Footer, TabButton } from "./inventory-controls";
import { Entry, TABS, Tab, entriesOf } from "./inventory-entries";
import { LOADOUT_WIDTH, LoadoutPanel, loadoutSlotRects } from "../loadout-panel";
import { useDrag } from "./use-drag";

/** The backpack column keeps the mockup's width. */
const BACKPACK_WIDTH = 588;
const WIDTH = LOADOUT_WIDTH + BACKPACK_WIDTH;
const FULL_HEIGHT = 670;
/** A phone gets a lower window (the grid scrolls), so it is shrunk less and the buttons stay tappable. */
const SHORT_HEIGHT = 540;
const MAX_SCALE = 0.92;
const ROOM_SHARE = 0.96;

/** Both columns start here, under the currencies and the title, and end this far above the window's bottom. */
const PANEL_TOP = 88;
const PANEL_BOTTOM = 16;
/** The backpack panel inside its column. */
const PANEL_X = 6;
const PANEL_WIDTH = 564;
const TAB_Y = PANEL_TOP + 12;
const TAB_WIDTH = 126;
const TAB_GAP = 8;
const CONTENT_LEFT = 24;
const CONTENT_RIGHT = 552;
const GRID_TOP = 160;
/** From the grid's bottom edge to the window's bottom: the line about the chosen item and the two buttons. */
const BELOW_GRID = 144;
const FOOTER_FROM_BOTTOM = 84;
/** The title sits over the middle of the backpack column. */
const TITLE_CENTRE = LOADOUT_WIDTH + PANEL_X + PANEL_WIDTH / 2 - 14;

const EMPTY_PREFIX = "empty-";

const DETAIL_HEIGHT = 52;

/** The chosen thing on its own card: the name large in its rarity's colour, and what it does under it. */
function DetailCard(props: { entry?: Entry; empty: string; y: number }) {
	const entry = props.entry;
	// An entry's line starts with its name; the card shows the name on its own, so it is cut off the rest.
	const rest = entry === undefined ? "" : entry.info.sub(entry.name.size() + 1).gsub("^[%s·]+", "")[0];
	const line = (text: string, y: number, height: number, size: number, color: Color3) => (
		<textlabel
			BackgroundTransparency={1}
			Position={new UDim2(0, 16, 0, y)}
			Size={new UDim2(1, -32, 0, height)}
			Font={FONTS.display}
			Text={text}
			TextColor3={color}
			TextScaled={true}
			TextWrapped={true}
			ZIndex={4}
		>
			<uitextsizeconstraint MaxTextSize={size} MinTextSize={10} />
			<uistroke Color={COLORS.outline} Thickness={1.4} />
		</textlabel>
	);
	return (
		<frame
			BackgroundTransparency={1}
			Position={new UDim2(0, CONTENT_LEFT, 0, props.y)}
			Size={new UDim2(0, CONTENT_RIGHT - CONTENT_LEFT, 0, DETAIL_HEIGHT)}
			ZIndex={3}
		>
			<GlassLayers
				radius={RADIUS.large}
				rim={0.45}
				thickness={1.5}
				top={AMETHYST.cellBottom}
				bottom={AMETHYST.shade}
			/>
			{entry === undefined && line(props.empty, 8, DETAIL_HEIGHT - 16, 18, ORNATE.muted)}
			{entry !== undefined && line(entry.name, 5, 24, 21, entry.line ?? ORNATE.text)}
			{entry !== undefined && line(rest, 29, 18, 15, ORNATE.muted)}
		</frame>
	);
}

function isTab(value: string): value is Tab {
	return TABS.some((tab) => tab.key === value);
}

/** The square that follows the pointer. */
function Ghost(props: { entry: Entry; at: Vector2 }) {
	const entry = props.entry;
	return (
		<frame
			AnchorPoint={new Vector2(0.5, 0.5)}
			BackgroundTransparency={1}
			Position={new UDim2(0, props.at.X, 0, props.at.Y)}
			Size={new UDim2(0, 86, 0, 86)}
			ZIndex={20}
		>
			<GlassLayers tone="gold" top={AMETHYST.cellTop} bottom={AMETHYST.cellBottom} transparency={0.12} rim={0} />
			<frame
				AnchorPoint={new Vector2(0.5, 0.5)}
				BackgroundTransparency={1}
				Position={UDim2.fromScale(0.5, 0.5)}
				Size={new UDim2(0, 64, 0, 64)}
				ZIndex={21}
			>
				{entry.model !== undefined ? (
					<ModelIcon template={entry.model} size={UDim2.fromScale(1, 1)} zIndex={21} />
				) : (
					<Glyph icon={entry.icon} size={UDim2.fromScale(1, 1)} textSize={46} zIndex={21} />
				)}
			</frame>
		</frame>
	);
}

function windowHeight(): number {
	return windowRoom().Y < FULL_HEIGHT * 0.82 ? SHORT_HEIGHT : FULL_HEIGHT;
}

function screenScale(): number {
	const room = windowRoom();
	return math.min((room.X * ROOM_SHARE) / WIDTH, (room.Y * ROOM_SHARE) / windowHeight(), MAX_SCALE);
}

export function InventoryWindow() {
	const view = useView();
	const [tab, setTab] = useState<Tab>("gear");
	const [chosen, setChosen] = useState<string | undefined>(undefined);
	const [hovered, setHovered] = useState<string | undefined>(undefined);
	/** Counts taps on the loadout: the grid starts from the top again, where the worn things are. */
	const [jumps, setJumps] = useState(0);
	const scale = useFromScreen(screenScale);
	const height = useFromScreen(windowHeight);
	const owned = view !== undefined ? entriesOf(view, tab) : [];
	// What is worn shows only in its slot on the character, never a second time in the backpack. Pets have no slot
	// there, so they stay in the list with their green mark.
	const entries = owned.filter((entry) => !(entry.equipped && entry.slot !== undefined));
	// The chosen square, or the first one, so the line under the grid and the buttons always point at something.
	// An empty armor slot of the loadout was tapped: nothing is chosen, and the line says where armor comes from.
	const emptySlot = chosen !== undefined && chosen.sub(1, EMPTY_PREFIX.size()) === EMPTY_PREFIX;
	const picked = emptySlot ? undefined : (owned.find((entry) => entry.key === chosen) ?? entries[0]);
	// The line under the grid follows the pointer; the buttons always act on the chosen square.
	const described = entries.find((entry) => entry.key === hovered) ?? picked;
	const gridHeight = height - GRID_TOP - BELOW_GRID;
	const allWorn = entries.size() === 0 && owned.size() > 0;
	const emptyKey: StringKey = allWorn
		? "inventory.allWorn"
		: tab === "materials"
			? "inventory.noOre"
			: tab === "weapons"
				? "inventory.noWeapons"
				: "equip.empty";
	const auraSlot = emptySlot && string.find(chosen ?? "", "Aura")[0] !== undefined;
	const slotHint: StringKey = auraSlot ? "inventory.auraFrom" : "armor.fromArena";
	const emptyText = view === undefined ? t("common.loading") : t(emptySlot ? slotHint : emptyKey);
	// A frame as big as the window: it turns the pointer's screen pixels into the window's design pixels.
	const area = useRef<Frame>();
	const toWindow = (point: Vector2): Vector2 | undefined => {
		const frame = area.current;
		if (frame === undefined || frame.AbsoluteSize.X <= 0) {
			return undefined;
		}
		return point.sub(frame.AbsolutePosition).div(frame.AbsoluteSize.X / WIDTH);
	};
	const targetAt = (point: Vector2): DropTarget => {
		const at = toWindow(point);
		if (at === undefined) {
			return { kind: "none" };
		}
		const slot = loadoutSlotRects(height).find((candidate) => isInside(candidate.rect, at.X, at.Y));
		if (slot !== undefined) {
			return { kind: "slot", slot: slot.slot };
		}
		const backpack = { x: LOADOUT_WIDTH, y: GRID_TOP, width: BACKPACK_WIDTH, height: gridHeight };
		return isInside(backpack, at.X, at.Y) ? { kind: "backpack" } : { kind: "none" };
	};
	const sourceOf = (entry: Entry, fromLoadout: boolean) => ({
		slot: entry.slot,
		worn: entry.equipped,
		removable: entry.removable === true,
		fromLoadout,
	});
	const drag = useDrag((dropped) => {
		const source = sourceOf(dropped.entry, dropped.fromLoadout);
		const outcome = resolveDrop(source, targetAt(dropped.point));
		if (outcome === "equip" || outcome === "unequip") {
			// The same request as the button under the grid.
			dropped.entry.use?.run();
		} else if (outcome === "cannot-remove") {
			toast(t("inventory.cannotRemove"), "info");
		} else if (outcome === "wrong-slot") {
			toast(t("inventory.wrongSlot"), "info");
		}
	});
	const carried = drag.carried;
	const takesOff =
		carried !== undefined &&
		resolveDrop(sourceOf(carried.entry, carried.fromLoadout), { kind: "backpack" }) === "unequip";
	const ghostAt = carried !== undefined ? toWindow(carried.point) : undefined;
	const openTab = (nextTab: Tab, key: string | undefined) => {
		setTab(nextTab);
		setChosen(key);
		setHovered(undefined);
	};
	return (
		<MockupWindow size={new Vector2(WIDTH, height)} scale={scale} onClose={closePanel}>
			{view !== undefined && (
				<>
					<CurrencyPill
						x={18}
						y={18}
						width={190}
						height={56}
						icon={ART.gem}
						label={t("inventory.crystals")}
						value={formatCompact(view.crystals)}
						tone="cyan"
					/>
					<CurrencyPill
						x={220}
						y={18}
						width={194}
						height={56}
						icon={ART.cash}
						label={t("inventory.money")}
						value={formatMoney(view.money)}
						tone="gold"
					/>
				</>
			)}
			<WindowTitle text={t("inventory.title")} centre={TITLE_CENTRE} top={14} width={334} height={60} />
			<CloseSquare size={47} right={16} y={18} onClose={closePanel} />
			{view !== undefined && (
				<LoadoutPanel
					view={view}
					height={height}
					chosen={picked?.key ?? chosen}
					carriedSlot={carried?.entry.slot}
					onPress={(entry, input) => drag.press(entry, true, input)}
					onPick={(nextTab, key, slot) => {
						if (drag.justDragged()) {
							return;
						}
						openTab(nextTab, key ?? `${EMPTY_PREFIX}${slot}`);
						setJumps(jumps + 1);
					}}
				/>
			)}
			<frame
				BackgroundTransparency={1}
				Position={new UDim2(0, LOADOUT_WIDTH, 0, 0)}
				Size={new UDim2(0, BACKPACK_WIDTH, 0, height)}
				ZIndex={3}
			>
				<frame
					BackgroundTransparency={1}
					Position={new UDim2(0, PANEL_X, 0, PANEL_TOP)}
					Size={new UDim2(0, PANEL_WIDTH, 0, height - PANEL_TOP - PANEL_BOTTOM)}
					ZIndex={1}
				>
					<GlassLayers rim={0.2} art="panel_frame" />
				</frame>
				{TABS.map((entry, index) => (
					<TabButton
						key={entry.key}
						label={t(entry.label)}
						chosen={entry.key === tab}
						x={CONTENT_LEFT + index * (TAB_WIDTH + TAB_GAP)}
						y={TAB_Y}
						width={TAB_WIDTH}
						onClick={() => {
							if (isTab(entry.key)) {
								setTab(entry.key);
								setChosen(undefined);
								setHovered(undefined);
							}
						}}
					/>
				))}
				<BackpackGrid
					key={`${tab}_${jumps}`}
					entries={entries}
					top={GRID_TOP}
					height={gridHeight}
					chosen={picked?.key}
					hovered={hovered}
					onPick={(key) => {
						if (!drag.justDragged()) {
							setChosen(key);
						}
					}}
					onHover={setHovered}
					onPress={(entry, input) => drag.press(entry, false, input)}
					carrying={carried !== undefined}
					takesOff={takesOff}
				/>
				<DetailCard entry={described} empty={emptyText} y={GRID_TOP + gridHeight + 4} />
				{view !== undefined && (
					<Footer
						entry={picked}
						effects={tab === "effects"}
						canEquipBest={view.inventory.size() > 0}
						left={CONTENT_LEFT}
						right={CONTENT_RIGHT}
						y={height - FOOTER_FROM_BOTTOM}
					/>
				)}
			</frame>
			<frame ref={area} BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} ZIndex={20}>
				{carried !== undefined && ghostAt !== undefined && <Ghost entry={carried.entry} at={ghostAt} />}
			</frame>
		</MockupWindow>
	);
}
