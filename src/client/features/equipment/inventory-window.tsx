// The inventory, laid out in the pixels of its mockup (docs/concept/inventory.png, a 588x670 window): four tabs, a
// row of four large slots, a five-column grid with counts, and at the bottom the sell and equip buttons.
// Everything the player owns: gear, weapons, chest items (pets and auras) and materials. Buttons send the same requests as before; the
// server checks ownership and works out the price.
import React, { useEffect, useState } from "@rbxts/react";
import { ART } from "shared/config/icons";
import { BAGS } from "shared/config/bags";
import { ITEMS, ItemKind, Rarity } from "shared/config/items";
import { PICKAXES } from "shared/config/pickaxes";
import { SHOES } from "shared/config/shoes";
import { WEAPONS, WEAPON_CLASSES, WeaponRarity } from "shared/config/weapons";
import { EQUIP_WEAPON_REMOTE, temperOf } from "shared/features/combat";
import { EQUIP_GEAR_REMOTE, GEAR_BY_SLOT, GEAR_SLOTS, GearSlot, gearCardState } from "shared/features/upgrades";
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
import { formatCompact, formatMoney, formatPercent } from "shared/lib/format";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { KIND_ICONS, RARITY_LIGHT, RARITY_RAMPS, effectText } from "client/lib/item-display";
import { ModelIcon, oreTemplate, petTemplate, pickaxeTemplate } from "client/lib/model-icon";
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

type Tab = "gear" | "weapons" | "effects" | "materials";

const TABS: ReadonlyArray<{ readonly key: Tab; readonly label: StringKey }> = [
	{ key: "gear", label: "inventory.tab.gear" },
	{ key: "weapons", label: "inventory.tab.weapons" },
	{ key: "effects", label: "inventory.tab.effects" },
	{ key: "materials", label: "inventory.tab.materials" },
];

/** What the bottom buttons can do with the chosen square. A thing without `use` is worn already or only held. */
interface Use {
	/** "Equip" or "Unequip". */
	readonly label: StringKey;
	readonly run: () => void;
}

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
	readonly equipped: boolean;
	readonly use?: Use;
	/** Only spare chest items can be sold. */
	readonly sale?: { readonly uid: string; readonly price: number };
}

const GEAR_ICONS: { readonly [K in GearSlot]: string } = { pickaxe: "⛏️", bag: ART.inventory, shoes: ART.speed };
/** Gear colours climb along the catalogue, as in the shop, so the best gear looks the best. */
const GEAR_RARITIES: ReadonlyArray<Rarity> = ["common", "uncommon", "rare", "epic", "legendary"];
const WEAPON_LOOKS: { readonly [K in WeaponRarity]: Rarity } = {
	common: "common",
	rare: "rare",
	epic: "epic",
	legendary: "legendary",
	mythic: "epic",
};
const BASE_WALK_SPEED = 16;

function gearInfo(slot: GearSlot, index: number): string {
	if (slot === "pickaxe") {
		const def = PICKAXES[index];
		return t("shop.pickaxeStats", { power: def.power, seconds: def.swingSeconds });
	}
	if (slot === "bag") {
		return t("shop.bagEffect", { capacity: BAGS[index].capacity });
	}
	const faster = SHOES[index].walkSpeed / BASE_WALK_SPEED - 1;
	return faster > 0 ? t("shop.shoesFaster", { percent: formatPercent(faster) }) : t("shop.shoesNormal");
}

/** Worn things come first, so the four large squares show what the player has on. */
function wornFirst(entries: Entry[]): Entry[] {
	return [...entries.filter((entry) => entry.equipped), ...entries.filter((entry) => !entry.equipped)];
}

/** Owned pickaxes, bags and shoes. One of each is always worn, so there is nothing to take off or sell. */
function gearEntries(view: PlayerView): Entry[] {
	const entries: Entry[] = [];
	for (const slot of GEAR_SLOTS) {
		const items = GEAR_BY_SLOT[slot];
		items.forEach((def, index) => {
			const state = gearCardState(def.id, view.gear);
			if (state !== "equipped" && state !== "owned") {
				return;
			}
			const step = math.floor((index * GEAR_RARITIES.size()) / items.size());
			const look = GEAR_RARITIES[math.clamp(step, 0, GEAR_RARITIES.size() - 1)];
			const pickaxe = PICKAXES.find((candidate) => candidate.id === def.id);
			const name = t(nameKeys.gear(def.id));
			entries.push({
				key: def.id,
				name,
				info: `${name}  ·  ${gearInfo(slot, index)}`,
				icon: GEAR_ICONS[slot],
				model: pickaxe !== undefined ? pickaxeTemplate(pickaxe.tool) : undefined,
				ramp: RARITY_RAMPS[look],
				line: RARITY_LIGHT[look],
				count: 1,
				equipped: state === "equipped",
				use:
					state === "owned"
						? { label: "common.equip", run: () => sendToServer(EQUIP_GEAR_REMOTE, def.id) }
						: undefined,
			});
		});
	}
	return wornFirst(entries);
}

function weaponEntries(view: PlayerView): Entry[] {
	const owned = WEAPONS.filter((weapon) => view.combat.weapons.includes(weapon.id));
	return wornFirst(
		owned.map((weapon) => {
			const look = WEAPON_LOOKS[weapon.rarity];
			const held = view.combat.equipped === weapon.id;
			const temper = temperOf(view.combat, weapon.id);
			const base = t(nameKeys.weapon(weapon.id));
			const name = temper > 0 ? `${base} +${temper}` : base;
			return {
				key: weapon.id,
				name,
				info: `${name}  ·  ${t(`class.${weapon.class}` as StringKey)}  ·  ${t(nameKeys.rarity(weapon.rarity))}`,
				icon: WEAPON_CLASSES[weapon.class].icon,
				ramp: RARITY_RAMPS[look],
				line: RARITY_LIGHT[look],
				count: 1,
				equipped: held,
				use: held
					? undefined
					: { label: "common.equip", run: () => sendToServer(EQUIP_WEAPON_REMOTE, weapon.id) },
			};
		}),
	);
}

function itemEntry(group: ItemGroup): Entry {
	const def = ITEMS[group.item];
	const uid = group.uids[0];
	return {
		key: `${group.item}_${group.equipped}`,
		name: t(nameKeys.item(group.item)),
		info: `${t(nameKeys.item(group.item))}  ·  ${t(nameKeys.rarity(def.rarity))}  ·  ${effectText(def.kind, def.bonus)}`,
		icon: KIND_ICONS[def.kind],
		model: def.kind === "pet" ? petTemplate(group.item) : undefined,
		ramp: RARITY_RAMPS[def.rarity],
		line: RARITY_LIGHT[def.rarity],
		count: group.uids.size(),
		equipped: group.equipped,
		use: group.equipped
			? { label: "common.unequip", run: () => sendToServer(UNEQUIP_REMOTE, uid) }
			: { label: "common.equip", run: () => sendToServer(EQUIP_REMOTE, uid) },
		sale: group.equipped ? undefined : { uid, price: itemSellValue(group.item) },
	};
}

/** Pets and auras from chests: the things that give bonuses. */
function effectEntries(view: PlayerView): Entry[] {
	const kinds: ReadonlyArray<ItemKind> = ["pet", "speedAura", "pickaxeAura"];
	const entries: Entry[] = [];
	for (const kind of kinds) {
		for (const group of groupInventory(view.inventory, view.equipped, kind)) {
			entries.push(itemEntry(group));
		}
	}
	return wornFirst(entries);
}

/** Mined ore in the bag and the essence from the arena. Nothing to press here: ore is sold at the seller. */
function materialEntries(view: PlayerView): Entry[] {
	const entries: Entry[] = [];
	const add = (key: string, name: string, count: number, icon: string, model?: Instance) =>
		entries.push({ key, name, info: `${name}  ·  ${count}`, icon, model, count, equipped: false });
	for (const id of ORE_IDS) {
		const count = view.bag[id] ?? 0;
		if (count > 0) {
			add(id, t(nameKeys.ore(id)), count, resourceIcon(id), oreTemplate(id));
		}
	}
	if (view.combat.essence > 0) {
		add("essence", t("combat.essence"), view.combat.essence, "🔷");
	}
	return entries;
}

function entriesOf(view: PlayerView, tab: Tab): Entry[] {
	if (tab === "gear") {
		return gearEntries(view);
	}
	if (tab === "weapons") {
		return weaponEntries(view);
	}
	return tab === "effects" ? effectEntries(view) : materialEntries(view);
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

/**
 * A slot: dark when empty, softly tinted by rarity when filled, with a thin line. The chosen one gets a gold line with
 * a faint glow; a worn thing has a short green mark along its bottom edge. Names appear only on hover or selection.
 */
function Slot(props: {
	entry?: Entry;
	x: number;
	y: number;
	size: Vector2;
	big: boolean;
	chosen: boolean;
	onClick: () => void;
	onHover: (inside: boolean) => void;
}) {
	const entry = props.entry;
	const art = props.big ? 92 : 68;
	const line = props.chosen ? GOLD : (entry?.line ?? SLOT_LINE);
	const faded = entry?.line !== undefined ? 0.5 : 0.3;
	return (
		<>
			{props.chosen && (
				<frame
					BackgroundColor3={GOLD}
					BackgroundTransparency={0.82}
					BorderSizePixel={0}
					Position={new UDim2(0, props.x - 4, 0, props.y - 4)}
					Size={new UDim2(0, props.size.X + 8, 0, props.size.Y + 8)}
					ZIndex={2}
				>
					<uicorner CornerRadius={new UDim(0, 18)} />
				</frame>
			)}
			<textbutton
				AutoButtonColor={false}
				Active={entry !== undefined}
				BackgroundColor3={SLOT_BODY}
				Position={new UDim2(0, props.x, 0, props.y)}
				Size={new UDim2(0, props.size.X, 0, props.size.Y)}
				Text=""
				ZIndex={3}
				Event={{
					Activated: props.onClick,
					MouseEnter: () => props.onHover(true),
					MouseLeave: () => props.onHover(false),
				}}
			>
				<uicorner CornerRadius={RADIUS.xlarge} />
				<uistroke
					Color={line}
					Thickness={props.chosen ? 2.5 : 1.5}
					Transparency={props.chosen ? 0 : faded}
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
											new NumberSequenceKeypoint(0, 0.93),
											new NumberSequenceKeypoint(1, 0.62),
										])
									}
								/>
							</frame>
						)}
						<frame
							AnchorPoint={new Vector2(0.5, 0.5)}
							Position={new UDim2(0.5, 0, 0.5, -2)}
							Size={new UDim2(0, art, 0, math.min(art, props.size.Y - 8))}
							BackgroundTransparency={1}
							ZIndex={4}
						>
							{entry.model !== undefined ? (
								<ModelIcon template={entry.model} size={UDim2.fromScale(1, 1)} zIndex={4} />
							) : (
								<Glyph
									icon={entry.icon}
									size={UDim2.fromScale(1, 1)}
									textSize={art * 0.66}
									zIndex={4}
								/>
							)}
						</frame>
						{entry.count > 1 && (
							<textlabel
								AnchorPoint={new Vector2(1, 1)}
								BackgroundTransparency={1}
								Position={new UDim2(1, -7, 1, -5)}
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
						{entry.equipped && (
							<frame
								AnchorPoint={new Vector2(0.5, 1)}
								BackgroundColor3={COLORS.success}
								BorderSizePixel={0}
								Position={new UDim2(0.5, 0, 1, -5)}
								Size={new UDim2(0.34, 0, 0, 4)}
								ZIndex={6}
							>
								<uicorner CornerRadius={RADIUS.round} />
							</frame>
						)}
					</>
				)}
			</textbutton>
		</>
	);
}

const TOOLTIP_WIDTH = 184;
const GRID_WIDTH = 562;

/** The name of the thing under the pointer, along the bottom of its slot (never clipped by the scrolling grid). */
function Tooltip(props: { text: string; color: Color3; centre: number; bottom: number }) {
	const half = TOOLTIP_WIDTH / 2;
	return (
		<textlabel
			AnchorPoint={new Vector2(0.5, 1)}
			BackgroundColor3={rgb(12, 9, 36)}
			BackgroundTransparency={0.08}
			Position={new UDim2(0, math.clamp(props.centre, half + 2, GRID_WIDTH - half - 8), 0, props.bottom)}
			Size={new UDim2(0, TOOLTIP_WIDTH, 0, 26)}
			Font={FONTS.display}
			Text={props.text}
			TextColor3={COLORS.white}
			TextScaled={true}
			ZIndex={9}
		>
			<uicorner CornerRadius={RADIUS.medium} />
			<uistroke Color={props.color} Thickness={1.5} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
			<uipadding
				PaddingTop={new UDim(0, 5)}
				PaddingBottom={new UDim(0, 5)}
				PaddingLeft={new UDim(0, 8)}
				PaddingRight={new UDim(0, 8)}
			/>
			<uitextsizeconstraint MaxTextSize={16} MinTextSize={9} />
		</textlabel>
	);
}

/** The scrolling part. Items: four large squares first, then the small grid. Materials: the small grid only. */
function Grid(props: {
	entries: ReadonlyArray<Entry>;
	large: boolean;
	height: number;
	chosen?: string;
	hovered?: string;
	onPick: (key: string) => void;
	onHover: (key: string | undefined) => void;
}) {
	let tooltip: React.Element | undefined;
	const bigCount = props.large ? BIG_COUNT : 0;
	const smallStart = props.large ? 134 : 6;
	const rest = math.max(0, props.entries.size() - bigCount);
	const rows = math.max(MIN_ROWS, math.ceil(rest / COLUMNS));
	const slots: React.Element[] = [];
	const add = (index: number, x: number, y: number, size: Vector2, big: boolean) => {
		const entry = index < props.entries.size() ? props.entries[index] : undefined;
		if (entry !== undefined && entry.key === props.hovered) {
			tooltip = (
				<Tooltip
					key="tooltip"
					text={entry.name}
					color={entry.line ?? SLOT_LINE}
					centre={x + size.X / 2}
					bottom={y + size.Y - 8}
				/>
			);
		}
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
				onHover={(inside) => props.onHover(inside ? entry?.key : undefined)}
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
			{tooltip}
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
function Footer(props: { entry?: Entry; effects: boolean; canEquipBest: boolean; y: number }) {
	const entry = props.entry;
	const sale = entry?.sale;
	const uid = sale?.uid;
	const use = entry?.use;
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
	const sellWidth = confirming ? 176 : 52;
	return (
		<>
			<ActionButton
				x={24}
				y={props.y}
				width={sellWidth}
				text={confirming && sale !== undefined ? `${formatMoney(sale.price)} ?` : undefined}
				textSize={24}
				colors={
					confirming
						? new ColorSequence(rgb(236, 66, 92), rgb(170, 22, 52))
						: new ColorSequence(rgb(52, 46, 120), rgb(38, 33, 92))
				}
				border={confirming ? rgb(255, 140, 160) : rgb(96, 84, 190)}
				disabled={sale === undefined}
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
			{/* "Equip best" picks among chest items only, so it belongs to that tab. */}
			{props.effects && (
				<ActionButton
					x={confirming ? 210 : 88}
					y={props.y}
					width={confirming ? 138 : 190}
					text={t("equip.best")}
					textSize={19}
					colors={new ColorSequence(rgb(52, 46, 120), rgb(38, 33, 92))}
					border={rgb(96, 84, 190)}
					disabled={!props.canEquipBest}
					onClick={() => sendToServer(EQUIP_BEST_REMOTE)}
				/>
			)}
			<ActionButton
				x={359}
				y={props.y}
				width={205}
				// Gear and weapons are never taken off: the worn one only says so.
				text={
					use !== undefined ? t(use.label) : t(entry?.equipped === true ? "inventory.worn" : "common.equip")
				}
				textSize={32}
				colors={new ColorSequence(rgb(150, 74, 255), rgb(100, 34, 210))}
				border={rgb(188, 130, 255)}
				disabled={use === undefined}
				onClick={() => use?.run()}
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
	const [tab, setTab] = useState<Tab>("gear");
	const [chosen, setChosen] = useState<string | undefined>(undefined);
	const [hovered, setHovered] = useState<string | undefined>(undefined);
	const scale = useFromScreen(screenScale);
	const height = useFromScreen(windowHeight);
	const entries = view !== undefined ? entriesOf(view, tab) : [];
	// The chosen square, or the first one, so the line under the grid and the buttons always point at something.
	const picked = entries.find((entry) => entry.key === chosen) ?? entries[0];
	// The line under the grid follows the pointer; the buttons always act on the chosen square.
	const described = entries.find((entry) => entry.key === hovered) ?? picked;
	const gridHeight = height - GRID_TOP - BELOW_GRID;
	const emptyKey: StringKey =
		tab === "materials" ? "inventory.noOre" : tab === "weapons" ? "inventory.noWeapons" : "equip.empty";
	const emptyText = view === undefined ? t("common.loading") : t(emptyKey);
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
							setHovered(undefined);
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
				hovered={hovered}
				onPick={setChosen}
				onHover={setHovered}
			/>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 24, 0, GRID_TOP + gridHeight + 6)}
				Size={new UDim2(0, 540, 0, 38)}
				Font={FONTS.display}
				Text={described?.info ?? emptyText}
				TextColor3={described?.line ?? rgb(200, 202, 240)}
				TextScaled={true}
				TextWrapped={true}
				ZIndex={3}
			>
				<uitextsizeconstraint MaxTextSize={18} MinTextSize={10} />
				<uistroke Color={COLORS.outline} Thickness={1.4} />
			</textlabel>
			{view !== undefined && (
				<Footer
					entry={picked}
					effects={tab === "effects"}
					canEquipBest={view.inventory.size() > 0}
					y={height - 71}
				/>
			)}
		</MockupWindow>
	);
}
