// The inventory, laid out in the pixels of its mockup (docs/concept/inventory.png, a 588x670 window): four tabs, a
// row of four large slots, a five-column grid with counts, and at the bottom the sell and equip buttons.
// Only real things: the three kinds of items and the mined materials. Buttons send the same requests as before; the
// server checks ownership and works out the price.
import React, { useEffect, useState } from "@rbxts/react";
import { ART } from "shared/config/icons";
import { ITEMS, ItemKind } from "shared/config/items";
import { ORE_IDS } from "shared/config/ores";
import { StringKey } from "shared/config/i18n";
import {
	EQUIP_BEST_REMOTE,
	EQUIP_REMOTE,
	ItemGroup,
	SELL_ITEM_REMOTE,
	UNEQUIP_REMOTE,
	groupInventory,
	itemSellValue,
} from "shared/features/equipment";
import { nameKeys } from "shared/features/i18n";
import { PlayerView } from "shared/features/profile";
import { formatCompact, formatMoney } from "shared/lib/format";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { KIND_ICONS, RARITY_LIGHT, RARITY_RAMPS, effectText } from "client/lib/item-display";
import { ModelIcon, oreTemplate, petTemplate } from "client/lib/model-icon";
import { closePanel } from "client/lib/panels";
import { sendToServer } from "client/lib/remotes";
import { resourceIcon } from "client/lib/resource-tile";
import {
	COLORS,
	CloseSquare,
	FONTS,
	Glyph,
	MockupWindow,
	RADIUS,
	Ramp,
	rampSequence,
	useFromScreen,
	windowRoom,
} from "client/lib/ui-kit";

const WIDTH = 588;
const FULL_HEIGHT = 670;
/** A phone gets a lower window (the grid scrolls), so it is shrunk less and the buttons stay tappable. */
const SHORT_HEIGHT = 540;
const MAX_SCALE = 0.92;
const ROOM_SHARE = 0.96;

const GRID_TOP = 147;
/** From the grid's bottom edge to the window's bottom: the line about the chosen item and the two buttons. */
const BELOW_GRID = 122;
const BIG = new Vector2(117, 117);
const SMALL = new Vector2(98, 84);
const BIG_COUNT = 4;
const COLUMNS = 5;
const MIN_ROWS = 4;
/** Seconds the sell button waits for the second tap. */
const CONFIRM_SECONDS = 3;

function rgb(r: number, g: number, b: number): Color3 {
	return Color3.fromRGB(r, g, b);
}

const SLOT_BODY = rgb(28, 23, 74);
const SLOT_LINE = rgb(66, 56, 146);
const GOLD = rgb(255, 188, 54);

type Tab = ItemKind | "materials";

const TABS: ReadonlyArray<{ readonly key: Tab; readonly label: StringKey }> = [
	{ key: "pet", label: "inventory.tab.pet" },
	{ key: "speedAura", label: "inventory.tab.speedAura" },
	{ key: "pickaxeAura", label: "inventory.tab.pickaxeAura" },
	{ key: "materials", label: "inventory.tab.materials" },
];

/** One square of the grid, whatever it holds. */
interface Entry {
	readonly key: string;
	readonly name: string;
	/** The line under the grid when this square is chosen. */
	readonly info: string;
	readonly icon: string;
	readonly model?: Instance;
	readonly ramp?: Ramp;
	readonly line?: Color3;
	readonly count: number;
	/** Chest items only: they can be equipped and sold. */
	readonly group?: ItemGroup;
}

function itemEntry(group: ItemGroup): Entry {
	const def = ITEMS[group.item];
	return {
		key: `${group.item}_${group.equipped}`,
		name: t(nameKeys.item(group.item)),
		info: `${t(nameKeys.item(group.item))}  ·  ${t(nameKeys.rarity(def.rarity))}  ·  ${effectText(def.kind, def.bonus)}`,
		icon: KIND_ICONS[def.kind],
		model: def.kind === "pet" ? petTemplate(group.item) : undefined,
		ramp: RARITY_RAMPS[def.rarity],
		line: RARITY_LIGHT[def.rarity],
		count: group.uids.size(),
		group,
	};
}

/** Mined ore in the bag and the essence from the arena. Nothing to press here: ore is sold at the seller. */
function materialEntries(view: PlayerView): Entry[] {
	const entries: Entry[] = [];
	for (const id of ORE_IDS) {
		const count = view.bag[id] ?? 0;
		if (count > 0) {
			const name = t(nameKeys.ore(id));
			entries.push({
				key: id,
				name,
				info: `${name}  ·  ${count}`,
				icon: resourceIcon(id),
				model: oreTemplate(id),
				count,
			});
		}
	}
	if (view.combat.essence > 0) {
		const name = t("combat.essence");
		entries.push({
			key: "essence",
			name,
			info: `${name}  ·  ${view.combat.essence}`,
			icon: "🔷",
			count: view.combat.essence,
		});
	}
	return entries;
}

function TabButton(props: { label: string; chosen: boolean; x: number; onClick: () => void }) {
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundColor3={COLORS.white}
			Position={new UDim2(0, props.x, 0, 88)}
			Size={new UDim2(0, 129, 0, 47)}
			Text=""
			ZIndex={3}
			Event={{ Activated: props.onClick }}
		>
			<uicorner CornerRadius={RADIUS.large} />
			<uigradient
				Rotation={90}
				Color={
					props.chosen
						? new ColorSequence(rgb(86, 168, 255), rgb(40, 96, 224))
						: new ColorSequence(rgb(40, 35, 98), rgb(32, 28, 82))
				}
			/>
			<uistroke
				Color={props.chosen ? rgb(140, 200, 255) : SLOT_LINE}
				Thickness={props.chosen ? 2.5 : 1.5}
				ApplyStrokeMode={Enum.ApplyStrokeMode.Border}
			/>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 6, 0, 8)}
				Size={new UDim2(1, -12, 1, -16)}
				Font={FONTS.display}
				Text={props.label}
				TextColor3={props.chosen ? COLORS.white : rgb(200, 202, 240)}
				TextScaled={true}
				ZIndex={4}
			>
				<uitextsizeconstraint MaxTextSize={23} MinTextSize={11} />
				<uistroke Color={COLORS.outline} Thickness={1.4} />
			</textlabel>
		</textbutton>
	);
}

/** A slot: dark when empty, tinted by rarity when filled, golden when chosen. */
function Slot(props: {
	entry?: Entry;
	x: number;
	y: number;
	size: Vector2;
	big: boolean;
	chosen: boolean;
	onClick: () => void;
}) {
	const entry = props.entry;
	const art = props.big ? 92 : 68;
	const line = props.chosen ? GOLD : (entry?.line ?? SLOT_LINE);
	return (
		<textbutton
			AutoButtonColor={false}
			Active={entry !== undefined}
			BackgroundColor3={SLOT_BODY}
			Position={new UDim2(0, props.x, 0, props.y)}
			Size={new UDim2(0, props.size.X, 0, props.size.Y)}
			Text=""
			ZIndex={3}
			Event={{ Activated: props.onClick }}
		>
			<uicorner CornerRadius={RADIUS.xlarge} />
			<uistroke
				Color={line}
				Thickness={props.chosen ? 4 : entry?.line !== undefined ? 2.5 : 1.8}
				ApplyStrokeMode={Enum.ApplyStrokeMode.Border}
			/>
			{entry !== undefined && (
				<>
					{entry.ramp !== undefined && (
						<frame
							BackgroundColor3={COLORS.white}
							BorderSizePixel={0}
							Size={UDim2.fromScale(1, 1)}
							ZIndex={3}
						>
							<uicorner CornerRadius={RADIUS.xlarge} />
							<uigradient
								Rotation={90}
								Color={rampSequence(entry.ramp)}
								Transparency={
									new NumberSequence([
										new NumberSequenceKeypoint(0, 0.82),
										new NumberSequenceKeypoint(1, 0.45),
									])
								}
							/>
						</frame>
					)}
					<frame
						AnchorPoint={new Vector2(0.5, 0.5)}
						Position={new UDim2(0.5, 0, 0.5, props.big ? -8 : -4)}
						Size={new UDim2(0, art, 0, math.min(art, props.size.Y - 8))}
						BackgroundTransparency={1}
						ZIndex={4}
					>
						{entry.model !== undefined ? (
							<ModelIcon template={entry.model} size={UDim2.fromScale(1, 1)} zIndex={4} />
						) : (
							<Glyph icon={entry.icon} size={UDim2.fromScale(1, 1)} textSize={art * 0.66} zIndex={4} />
						)}
					</frame>
					{props.big && (
						<textlabel
							AnchorPoint={new Vector2(0.5, 1)}
							BackgroundColor3={rgb(14, 10, 40)}
							BackgroundTransparency={0.2}
							Position={new UDim2(0.5, 0, 1, 7)}
							Size={new UDim2(1, -18, 0, 22)}
							Font={FONTS.display}
							Text={entry.name}
							TextColor3={entry.line ?? COLORS.white}
							TextScaled={true}
							ZIndex={6}
						>
							<uicorner CornerRadius={RADIUS.round} />
							<uistroke Color={line} Thickness={1.5} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
							<uipadding
								PaddingTop={new UDim(0, 3)}
								PaddingBottom={new UDim(0, 3)}
								PaddingLeft={new UDim(0, 6)}
								PaddingRight={new UDim(0, 6)}
							/>
							<uitextsizeconstraint MaxTextSize={15} MinTextSize={8} />
						</textlabel>
					)}
					{entry.count > 1 && (
						<textlabel
							AnchorPoint={new Vector2(1, 1)}
							BackgroundTransparency={1}
							Position={new UDim2(1, -7, 1, props.big ? -20 : -3)}
							Size={new UDim2(1, -10, 0, 24)}
							Font={FONTS.display}
							Text={formatCompact(entry.count)}
							TextColor3={COLORS.white}
							TextSize={22}
							TextXAlignment={Enum.TextXAlignment.Right}
							ZIndex={6}
						>
							<uistroke Color={COLORS.outline} Thickness={2.2} />
						</textlabel>
					)}
					{entry.group?.equipped === true && (
						<frame
							Position={new UDim2(0, 7, 0, 7)}
							Size={new UDim2(0, 16, 0, 16)}
							BackgroundColor3={COLORS.success}
							ZIndex={6}
						>
							<uicorner CornerRadius={RADIUS.round} />
							<uistroke Color={COLORS.white} Thickness={2} />
						</frame>
					)}
				</>
			)}
		</textbutton>
	);
}

/** The scrolling part. Items: four large squares first, then the small grid. Materials: the small grid only. */
function Grid(props: {
	entries: ReadonlyArray<Entry>;
	large: boolean;
	height: number;
	chosen?: string;
	onPick: (key: string) => void;
}) {
	const bigCount = props.large ? BIG_COUNT : 0;
	const smallStart = props.large ? 134 : 6;
	const rest = math.max(0, props.entries.size() - bigCount);
	const rows = math.max(MIN_ROWS, math.ceil(rest / COLUMNS));
	const slots: React.Element[] = [];
	const add = (index: number, x: number, y: number, size: Vector2, big: boolean) => {
		const entry = index < props.entries.size() ? props.entries[index] : undefined;
		slots.push(
			<Slot
				key={`slot_${index}`}
				entry={entry}
				x={x}
				y={y}
				size={size}
				big={big}
				chosen={entry !== undefined && entry.key === props.chosen}
				onClick={() => {
					if (entry !== undefined) {
						props.onPick(entry.key);
					}
				}}
			/>,
		);
	};
	for (let index = 0; index < bigCount; index++) {
		add(index, 6 + index * 139.5, 6, BIG, true);
	}
	for (let index = 0; index < rows * COLUMNS; index++) {
		add(bigCount + index, 7 + (index % COLUMNS) * 111, smallStart + math.floor(index / COLUMNS) * 96, SMALL, false);
	}
	return (
		<scrollingframe
			BackgroundTransparency={1}
			BorderSizePixel={0}
			Position={new UDim2(0, 18, 0, GRID_TOP)}
			Size={new UDim2(0, 562, 0, props.height)}
			CanvasSize={new UDim2(0, 0, 0, smallStart + rows * 96)}
			ScrollingDirection={Enum.ScrollingDirection.Y}
			ScrollBarThickness={5}
			ScrollBarImageColor3={rgb(122, 110, 230)}
			ZIndex={3}
		>
			{slots}
		</scrollingframe>
	);
}

/** A large flat button of the bottom row. */
function ActionButton(props: {
	x: number;
	y: number;
	width: number;
	text?: string;
	textSize: number;
	colors: ColorSequence;
	border: Color3;
	disabled: boolean;
	onClick: () => void;
	children?: React.Element;
}) {
	const grey = new ColorSequence(rgb(72, 68, 124), rgb(52, 48, 96));
	return (
		<textbutton
			AutoButtonColor={false}
			Active={!props.disabled}
			BackgroundColor3={COLORS.white}
			Position={new UDim2(0, props.x, 0, props.y)}
			Size={new UDim2(0, props.width, 0, 50)}
			Text=""
			ZIndex={4}
			Event={{
				Activated: () => {
					if (!props.disabled) {
						props.onClick();
					}
				},
			}}
		>
			<uicorner CornerRadius={RADIUS.xlarge} />
			<uigradient Rotation={90} Color={props.disabled ? grey : props.colors} />
			<uistroke
				Color={props.disabled ? SLOT_LINE : props.border}
				Thickness={2.5}
				ApplyStrokeMode={Enum.ApplyStrokeMode.Border}
			/>
			{props.children}
			{props.text !== undefined && (
				<textlabel
					BackgroundTransparency={1}
					Position={new UDim2(0, 8, 0, 8)}
					Size={new UDim2(1, -16, 1, -16)}
					Font={FONTS.display}
					Text={props.text}
					TextColor3={props.disabled ? rgb(176, 174, 214) : COLORS.white}
					TextScaled={true}
					ZIndex={5}
				>
					<uitextsizeconstraint MaxTextSize={props.textSize} MinTextSize={10} />
					<uistroke Color={COLORS.outline} Thickness={1.8} />
				</textlabel>
			)}
		</textbutton>
	);
}

/** A bin drawn from bars: a lid, its handle and the can with two ribs. */
function TrashIcon() {
	const bar = (key: string, x: number, y: number, width: number, height: number, color: Color3) => (
		<frame
			key={key}
			Position={new UDim2(0, x, 0, y)}
			Size={new UDim2(0, width, 0, height)}
			BackgroundColor3={color}
			BorderSizePixel={0}
			ZIndex={5}
		>
			<uicorner CornerRadius={new UDim(0, 2)} />
		</frame>
	);
	const light = rgb(226, 228, 255);
	const dark = rgb(66, 58, 130);
	return (
		<>
			{bar("handle", 20, 9, 12, 5, light)}
			{bar("lid", 12, 13, 28, 5, light)}
			{bar("can", 15, 20, 22, 21, light)}
			{bar("rib1", 20, 24, 3, 13, dark)}
			{bar("rib2", 29, 24, 3, 13, dark)}
		</>
	);
}

/**
 * Sell, equip best and equip / unequip. Selling cannot be undone, so the bin asks for a second tap and shows the
 * price first.
 */
function Footer(props: { view: PlayerView; entry?: Entry; y: number }) {
	const group = props.entry?.group;
	const uid = group?.uids[0];
	const [armed, setArmed] = useState<string | undefined>(undefined);
	const confirming = armed !== undefined && armed === uid;
	useEffect(() => {
		if (armed === undefined) {
			return;
		}
		const timer = task.delay(CONFIRM_SECONDS, () => setArmed(undefined));
		return () => {
			pcall(() => task.cancel(timer));
		};
	}, [armed]);
	const sellable = group !== undefined && !group.equipped;
	const sellWidth = confirming ? 176 : 52;
	return (
		<>
			<ActionButton
				x={24}
				y={props.y}
				width={sellWidth}
				text={confirming && group !== undefined ? `${formatMoney(itemSellValue(group.item))} ?` : undefined}
				textSize={24}
				colors={
					confirming
						? new ColorSequence(rgb(236, 66, 92), rgb(170, 22, 52))
						: new ColorSequence(rgb(52, 46, 120), rgb(38, 33, 92))
				}
				border={confirming ? rgb(255, 140, 160) : rgb(96, 84, 190)}
				disabled={!sellable}
				onClick={() => {
					if (uid === undefined) {
						return;
					}
					if (confirming) {
						setArmed(undefined);
						sendToServer(SELL_ITEM_REMOTE, uid);
					} else {
						setArmed(uid);
					}
				}}
			>
				{confirming ? undefined : <TrashIcon />}
			</ActionButton>
			<ActionButton
				x={confirming ? 210 : 88}
				y={props.y}
				width={confirming ? 138 : 190}
				text={t("equip.best")}
				textSize={19}
				colors={new ColorSequence(rgb(52, 46, 120), rgb(38, 33, 92))}
				border={rgb(96, 84, 190)}
				disabled={props.view.inventory.size() === 0}
				onClick={() => sendToServer(EQUIP_BEST_REMOTE)}
			/>
			<ActionButton
				x={359}
				y={props.y}
				width={205}
				text={group?.equipped === true ? t("common.unequip") : t("common.equip")}
				textSize={32}
				colors={new ColorSequence(rgb(150, 74, 255), rgb(100, 34, 210))}
				border={rgb(188, 130, 255)}
				disabled={group === undefined}
				onClick={() => {
					if (uid !== undefined && group !== undefined) {
						sendToServer(group.equipped ? UNEQUIP_REMOTE : EQUIP_REMOTE, uid);
					}
				}}
			/>
		</>
	);
}

function isTab(value: string): value is Tab {
	return TABS.some((tab) => tab.key === value);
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
	const [tab, setTab] = useState<Tab>("pet");
	const [chosen, setChosen] = useState<string | undefined>(undefined);
	const scale = useFromScreen(screenScale);
	const height = useFromScreen(windowHeight);
	const entries =
		view === undefined
			? []
			: tab === "materials"
				? materialEntries(view)
				: groupInventory(view.inventory, view.equipped, tab).map(itemEntry);
	// The chosen square, or the first one, so the line under the grid and the buttons always point at something.
	const picked = entries.find((entry) => entry.key === chosen) ?? entries[0];
	const gridHeight = height - GRID_TOP - BELOW_GRID;
	const emptyText =
		view === undefined ? t("common.loading") : t(tab === "materials" ? "inventory.noOre" : "equip.empty");
	return (
		<MockupWindow size={new Vector2(WIDTH, height)} scale={scale} onClose={closePanel}>
			<Glyph
				icon={ART.inventory}
				position={new UDim2(0, 30, 0, 16)}
				size={new UDim2(0, 54, 0, 54)}
				textSize={40}
				zIndex={3}
			/>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 104, 0, 18)}
				Size={new UDim2(0, 390, 0, 48)}
				Font={FONTS.display}
				Text={t("inventory.title")}
				TextColor3={COLORS.white}
				TextSize={40}
				TextXAlignment={Enum.TextXAlignment.Left}
				ZIndex={3}
			>
				<uistroke Color={COLORS.outline} Thickness={2} />
			</textlabel>
			<CloseSquare size={47} right={16} y={16} onClose={closePanel} />
			{TABS.map((entry, index) => (
				<TabButton
					key={entry.key}
					label={t(entry.label)}
					chosen={entry.key === tab}
					x={24 + index * 137}
					onClick={() => {
						if (isTab(entry.key)) {
							setTab(entry.key);
							setChosen(undefined);
						}
					}}
				/>
			))}
			<Grid
				key={tab}
				entries={entries}
				large={tab !== "materials"}
				height={gridHeight}
				chosen={picked?.key}
				onPick={setChosen}
			/>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 24, 0, GRID_TOP + gridHeight + 6)}
				Size={new UDim2(0, 540, 0, 38)}
				Font={FONTS.display}
				Text={picked?.info ?? emptyText}
				TextColor3={picked?.line ?? rgb(200, 202, 240)}
				TextScaled={true}
				TextWrapped={true}
				ZIndex={3}
			>
				<uitextsizeconstraint MaxTextSize={18} MinTextSize={10} />
				<uistroke Color={COLORS.outline} Thickness={1.4} />
			</textlabel>
			{view !== undefined && <Footer view={view} entry={picked} y={height - 71} />}
		</MockupWindow>
	);
}
