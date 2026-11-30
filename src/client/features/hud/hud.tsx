// The always-visible HUD, laid out like the developer's concept art:
//   top left, under Roblox's own buttons: money, crystal and bag slabs;
//   left, below them: the menu as square slabs in two columns;
//   top right: the goal (goals feature), small stat tiles under it, then reward messages;
//   bottom centre: health and the pickaxe hotbar.
// Other features plug in their own stats and buttons, so the HUD knows nothing about factories or chests.
import { t } from "client/lib/i18n";
import React, { useEffect, useState } from "@rbxts/react";
import { UserInputService } from "@rbxts/services";
import { bagCapacity, bagTotal } from "shared/features/bag";
import { baseEffects } from "shared/features/base";
import { PlayerView } from "shared/features/profile";
import { useView } from "client/features/profile";
import { closePanel, openPanel } from "client/lib/panels";
import { Store, useStore } from "client/lib/store";
import {
	Button,
	ButtonVariant,
	COLORS,
	CapsuleBadge,
	CurrencyLabel,
	MENU_BUTTON_SIZE,
	MIN_TOUCH,
	MENU_PILL_WIDTH,
	MenuButton,
	MenuPill,
	ProgressBar,
	RADIUS,
	RAMPS,
	STAT_TILE_SIZE,
	STROKE,
	SlabFace,
	StatTile,
	Tone,
} from "client/lib/ui-kit";

export interface HudStat {
	readonly icon: string;
	/** Full text, shown when the player hovers or taps the tile. */
	readonly text: string;
	/** Short value shown on the tile itself (a number or a fraction). Falls back to `text`. */
	readonly short?: string;
	readonly tone?: Tone;
}

interface StatEntry {
	readonly order: number;
	readonly render: (view: PlayerView) => HudStat | undefined;
}

interface ButtonEntry {
	readonly order: number;
	readonly icon: string;
	/** A function when the label depends on the language (called on every render). */
	readonly label: string | (() => string);
	readonly onClick: () => void;
	readonly variant: ButtonVariant;
	/** Shown in the "more" menu instead of the dock, to keep a phone screen clear. */
	readonly secondary: boolean;
	/** Hidden while this returns false (e.g. the developer button); call refreshHud when it changes. */
	readonly visible: () => boolean;
}

const stats: StatEntry[] = [];

/** Menus that stay hidden for a brand-new player (decision 070), decided by the progress feature. */
export type GatedMenu = "base" | "aura" | "raid";
let menuGate: (menu: GatedMenu, view: PlayerView) => boolean = () => true;
let latestView: PlayerView | undefined;

export function setMenuGate(gate: (menu: GatedMenu, view: PlayerView) => boolean): void {
	menuGate = gate;
}

/** For a button's `visible`: true once this menu is unlocked (or before the profile arrives). */
export function isMenuUnlocked(menu: GatedMenu): boolean {
	return latestView === undefined || menuGate(menu, latestView);
}
/** Bumped when a tile's value comes from somewhere else than the profile (e.g. health). */
const hudVersion = new Store(0);

/** What the green + next to the crystals opens (the store). Crystals only: money has no + (decision 018). */
let crystalShortcut: (() => void) | undefined;

export function setCrystalShortcut(open: () => void): void {
	crystalShortcut = open;
}

function PlusButton(props: { onClick: () => void }) {
	return (
		<textbutton
			AnchorPoint={new Vector2(1, 0.5)}
			Position={new UDim2(1, 5, 0.5, 0)}
			Size={new UDim2(0, MIN_TOUCH, 0, MIN_TOUCH)}
			BackgroundTransparency={1}
			Text=""
			ZIndex={5}
			Event={{ Activated: props.onClick }}
		>
			<textlabel
				AnchorPoint={new Vector2(0.5, 0.5)}
				Position={new UDim2(0.5, 0, 0.5, 0)}
				Size={new UDim2(0, 26, 0, 26)}
				BackgroundColor3={COLORS.success}
				Font={Enum.Font.LuckiestGuy}
				Text="+"
				TextSize={24}
				TextColor3={COLORS.white}
			>
				<uicorner CornerRadius={RADIUS.small} />
				<uistroke
					Color={COLORS.outline}
					Thickness={STROKE.thick}
					ApplyStrokeMode={Enum.ApplyStrokeMode.Border}
				/>
			</textlabel>
		</textbutton>
	);
}

export function refreshHud(): void {
	hudVersion.set(hudVersion.get() + 1);
}
const buttons: ButtonEntry[] = [];

/**
 * Adds a stat tile. `render` returns undefined to hide it. Lower `order` comes first.
 * Register before the UI mounts (in a feature's start function).
 */
export function registerHudStat(order: number, render: (view: PlayerView) => HudStat | undefined): void {
	stats.push({ order, render });
	stats.sort((a, b) => a.order < b.order);
}

/** Adds a square button to the dock on the right edge (e.g. Equipment). `variant` picks its colour. */
export function registerHudButton(
	icon: string,
	label: string | (() => string),
	onClick: () => void,
	order = 50,
	variant: ButtonVariant = "secondary",
	secondary = false,
	visible: () => boolean = () => true,
): void {
	buttons.push({ order, icon, label, onClick, variant, secondary, visible });
	buttons.sort((a, b) => a.order < b.order);
}

// ---------------------------------------------------------------- top left: money and bag

const CAPSULE_WIDTH = 180;
const CAPSULE_HEIGHT = 34;
const CAPSULE_GAP = 7;
/** Room on the left of a capsule for the badge that sticks out of it. */
const BADGE_ROOM = 40;
/** Below Roblox's own top bar buttons (menu, chat), which take the top-left corner. */
const TOP_LEFT_Y = 60;
/** Where the stat tiles start: under both capsules. */
const STATS_Y = TOP_LEFT_Y + 3 * (CAPSULE_HEIGHT + CAPSULE_GAP) + 6;

function Capsule(props: React.PropsWithChildren<{ order: number; width: number }>) {
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(0, props.width, 0, CAPSULE_HEIGHT)} LayoutOrder={props.order}>
			<SlabFace radius={RADIUS.round} glow={false} />
			{props.children}
		</frame>
	);
}

function MoneyCapsule(props: { money: number }) {
	return (
		<Capsule order={1} width={CAPSULE_WIDTH}>
			<CapsuleBadge icon="$" ramp={RAMPS.coin} size={38} round={true} rotation={-6} />
			<frame
				AnchorPoint={new Vector2(0, 0.5)}
				BackgroundTransparency={1}
				Position={new UDim2(0, BADGE_ROOM, 0.5, 0)}
				Size={new UDim2(1, -(BADGE_ROOM + 12), 1, -6)}
			>
				<uilistlayout
					SortOrder={Enum.SortOrder.LayoutOrder}
					VerticalAlignment={Enum.VerticalAlignment.Center}
				/>
				<CurrencyLabel value={props.money} size={20} order={1} />
			</frame>
		</Capsule>
	);
}

function CrystalCapsule(props: { crystals: number }) {
	return (
		<Capsule order={2} width={CAPSULE_WIDTH}>
			{crystalShortcut !== undefined && <PlusButton onClick={crystalShortcut} />}
			<CapsuleBadge icon="💎" ramp={RAMPS.gem} size={36} round={true} rotation={4} />
			<frame
				AnchorPoint={new Vector2(0, 0.5)}
				BackgroundTransparency={1}
				Position={new UDim2(0, BADGE_ROOM, 0.5, 0)}
				Size={new UDim2(1, -(BADGE_ROOM + 12), 1, -6)}
			>
				<uilistlayout
					SortOrder={Enum.SortOrder.LayoutOrder}
					VerticalAlignment={Enum.VerticalAlignment.Center}
				/>
				<CurrencyLabel value={props.crystals} size={20} color={COLORS.crystal} plain={true} order={1} />
			</frame>
		</Capsule>
	);
}

function BagCapsule(props: { used: number; capacity: number }) {
	const full = props.used >= props.capacity;
	return (
		<Capsule order={3} width={CAPSULE_WIDTH}>
			<CapsuleBadge icon="🎒" ramp={RAMPS.close} size={36} rotation={3} />
			<frame
				AnchorPoint={new Vector2(0, 0.5)}
				BackgroundTransparency={1}
				Position={new UDim2(0, BADGE_ROOM, 0.5, 0)}
				Size={new UDim2(1, -(BADGE_ROOM + 10), 0, 22)}
			>
				<ProgressBar
					progress={props.capacity > 0 ? props.used / props.capacity : 0}
					color={full ? COLORS.canyon : Color3.fromRGB(251, 191, 36)}
					height={22}
					text={full ? t("hud.bagFull") : `${props.used} / ${props.capacity}`}
				/>
			</frame>
		</Capsule>
	);
}

function TopLeft(props: { view: PlayerView }) {
	return (
		<frame
			Position={new UDim2(0, 24, 0, TOP_LEFT_Y)}
			Size={new UDim2(0, CAPSULE_WIDTH, 0, 0)}
			AutomaticSize={Enum.AutomaticSize.Y}
			BackgroundTransparency={1}
		>
			<uilistlayout Padding={new UDim(0, CAPSULE_GAP)} SortOrder={Enum.SortOrder.LayoutOrder} />
			<MoneyCapsule money={props.view.money} />
			<CrystalCapsule crystals={props.view.crystals} />
			<BagCapsule
				used={bagTotal(props.view.bag)}
				capacity={bagCapacity(props.view.gear.equipped.bag, baseEffects(props.view.base).bagBonus)}
			/>
		</frame>
	);
}

// ---------------------------------------------------------------- left: menu

/** Dock tiles per row, the space between them, and the smaller tile of a phone. */
const MENU_COLUMNS = 2;
const MENU_GAP = 8;
const PHONE_MENU_SIZE = 54;
/** On a phone: three columns and at most two rows, so the menu ends above the thumbstick. The rest is in "More". */
const PHONE_MENU_COLUMNS = 3;
const PHONE_MENU_TILES = 6;
/** The small stat tiles sit in a row at the top right, under the goal. */
const STATS_TOP = 78;
const TILE_GAP = 8;

/**
 * True while touch is the player's main input. PreferredInput follows the device actually in use; TouchEnabled only
 * says a touch screen exists (a touch laptop has one too).
 */
function useTouchFirst(): boolean {
	const read = () => UserInputService.PreferredInput === Enum.PreferredInput.Touch;
	const [touch, setTouch] = useState(read);
	useEffect(() => {
		const connection = UserInputService.GetPropertyChangedSignal("PreferredInput").Connect(() => setTouch(read()));
		return () => connection.Disconnect();
	}, []);
	return touch;
}

function labelOf(button: ButtonEntry): string {
	return typeIs(button.label, "function") ? button.label() : button.label;
}

/** The secondary buttons (and those a phone menu has no room for) as a list of big buttons in a panel. */
function MorePanel(props: { overflow: ReadonlyArray<ButtonEntry> }) {
	return (
		<>
			{[...props.overflow, ...buttons.filter((button) => button.secondary && button.visible())].map(
				(button, index) => (
					<Button
						key={`more_${index}`}
						text={`${button.icon}  ${labelOf(button)}`}
						variant={button.variant}
						height={52}
						onClick={() => {
							closePanel();
							button.onClick();
						}}
						order={index}
					/>
				),
			)}
		</>
	);
}

function openMore(overflow: ReadonlyArray<ButtonEntry>): void {
	openPanel({ key: "more", title: t("menu.more"), icon: "⋯", render: () => <MorePanel overflow={overflow} /> });
}

/**
 * The menu of the concept art: square slabs on the left, under the money. Two columns on a computer; a phone gets
 * three smaller columns and only the first tiles, so the bottom left stays free for the thumb.
 */
function Dock() {
	const touch = useTouchFirst();
	useStore(hudVersion);
	const size = touch ? PHONE_MENU_SIZE : MENU_BUTTON_SIZE;
	const columns = touch ? PHONE_MENU_COLUMNS : MENU_COLUMNS;
	const primary = buttons.filter((button) => !button.secondary && button.visible());
	const hasSecondary = buttons.some((button) => button.secondary);
	// One tile is "More" whenever something lives there.
	const room = touch && (hasSecondary || primary.size() > PHONE_MENU_TILES) ? PHONE_MENU_TILES - 1 : primary.size();
	const shown = primary.filter((_, index) => index < room);
	const overflow = primary.filter((_, index) => index >= room);
	if (!touch) {
		return (
			<frame
				Position={new UDim2(0, 18, 0, STATS_Y)}
				Size={new UDim2(0, MENU_PILL_WIDTH, 1, -(STATS_Y + 8))}
				BackgroundTransparency={1}
			>
				<uilistlayout Padding={new UDim(0, 6)} SortOrder={Enum.SortOrder.LayoutOrder} />
				{primary.map((button, index) => (
					<MenuPill
						key={`menu_${index}`}
						icon={button.icon}
						label={labelOf(button)}
						onClick={button.onClick}
						variant={button.variant}
						order={index}
					/>
				))}
				{hasSecondary && (
					<MenuPill icon="⋯" label={t("menu.more")} onClick={() => openMore([])} variant="slate" order={99} />
				)}
			</frame>
		);
	}
	return (
		<frame
			Position={new UDim2(0, 18, 0, STATS_Y)}
			Size={new UDim2(0, size * columns + MENU_GAP * (columns - 1), 1, -(STATS_Y + 8))}
			BackgroundTransparency={1}
		>
			<uigridlayout
				CellSize={new UDim2(0, size, 0, size)}
				CellPadding={new UDim2(0, MENU_GAP, 0, MENU_GAP)}
				FillDirection={Enum.FillDirection.Horizontal}
				FillDirectionMaxCells={columns}
				SortOrder={Enum.SortOrder.LayoutOrder}
			/>
			{shown.map((button, index) => (
				<MenuButton
					key={`menu_${index}`}
					icon={button.icon}
					label={labelOf(button)}
					onClick={button.onClick}
					variant={button.variant}
					size={size}
					order={index}
				/>
			))}
			{(hasSecondary || overflow.size() > 0) && (
				<MenuButton
					icon="⋯"
					label={t("menu.more")}
					onClick={() => openMore(overflow)}
					variant="slate"
					size={size}
					order={99}
				/>
			)}
		</frame>
	);
}

// ---------------------------------------------------------------- top right: small stat tiles

function StatRow(props: { view: PlayerView }) {
	const tiles: React.Element[] = [];
	stats.forEach((entry, index) => {
		const stat = entry.render(props.view);
		if (stat !== undefined) {
			tiles.push(
				<StatTile
					key={`stat_${index}`}
					icon={stat.icon}
					value={stat.short ?? stat.text}
					tooltip={stat.text}
					tone={stat.tone}
					order={index}
				/>,
			);
		}
	});
	return (
		<frame
			AnchorPoint={new Vector2(1, 0)}
			Position={new UDim2(1, -18, 0, STATS_TOP)}
			Size={new UDim2(0, 360, 0, STAT_TILE_SIZE)}
			BackgroundTransparency={1}
			ZIndex={4}
		>
			<uilistlayout
				FillDirection={Enum.FillDirection.Horizontal}
				HorizontalAlignment={Enum.HorizontalAlignment.Right}
				Padding={new UDim(0, TILE_GAP)}
				SortOrder={Enum.SortOrder.LayoutOrder}
			/>
			{tiles}
		</frame>
	);
}

export function Hud() {
	const view = useView();
	latestView = view;
	useStore(hudVersion);
	if (view === undefined) {
		return undefined;
	}
	return (
		<>
			<TopLeft view={view} />
			<StatRow view={view} />
			<Dock />
		</>
	);
}
