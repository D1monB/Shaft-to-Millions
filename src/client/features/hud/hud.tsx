// The always-visible main screen, laid out after the developer's mockup:
//   top left: the profile card with the one avatar (opens the profile), then four buttons;
//   top right: money and crystals, then friends, gift and the menu; under them the goal, stat tiles and messages;
//   bottom right: the bag and, under it, the factory card (a phone shows only the bag, above the hotbar).
// A compact screen (a phone) keeps only the profile card, four slim buttons and the top bar: what the stat tiles and
// the factory card say moves into the menu, so the right side stays free for the camera and jumping.
// Other features plug in their own stats, menu entries and button actions, so the HUD knows nothing about their panels.
import { t } from "client/lib/i18n";
import React from "@rbxts/react";
import { ART, MENU_ART } from "shared/config/ui/icons";
import { PlayerView } from "shared/features/profile";
import { useView } from "client/features/profile";
import { closePanel, openPanel } from "client/lib/panels";
import { HOTBAR_COMPACT_TOP, hudEdge, hudTop, useCompactScreen } from "client/lib/screen";
import { Store, useStore } from "client/lib/store";
import { COLORS, ButtonVariant, Label, ListRow, STAT_TILE_SIZE, StatTile, Tone } from "client/lib/ui-kit";
import { LINE_MACHINES } from "shared/config/world/line";
import { HudAction, hasHudBadge, hudAction, runHudAction } from "./actions";
import {
	BagCard,
	COMPACT_PROFILE_HEIGHT,
	CardOpener,
	FACTORY_HEIGHT,
	FACTORY_WIDTH,
	CurrencyPill,
	FactoryCard,
	PROFILE_HEIGHT,
	NavButton,
	ProfileCard,
	SquareButton,
	TOP_BAR_HEIGHT,
} from "./main-menu";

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
	/** Listed under the "Settings" button instead of the menu. */
	readonly settings: boolean;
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

function addButton(entry: ButtonEntry): void {
	buttons.push(entry);
	buttons.sort((a, b) => a.order < b.order);
}

/**
 * Adds an entry to the menu behind the top right button. `variant` picks its colour.
 * `order` is group * 100 + place: 1xx adventure, 2xx growth, 3xx world, 4xx rewards and ranking, 9xx developers.
 * The menu shows each group under its own heading.
 */
export function registerHudButton(
	icon: string,
	label: string | (() => string),
	onClick: () => void,
	order = 50,
	variant: ButtonVariant = "secondary",
	visible: () => boolean = () => true,
): void {
	addButton({ order, icon, label, onClick, variant, settings: false, visible });
}

/** Adds an entry to the "Settings" button's list (sound, language, hints). */
export function registerSettingsButton(
	icon: string,
	label: string | (() => string),
	onClick: () => void,
	order = 50,
): void {
	addButton({ order, icon, label, onClick, variant: "secondary", settings: true, visible: () => true });
}

function labelOf(button: ButtonEntry): string {
	return typeIs(button.label, "function") ? button.label() : button.label;
}

// ---------------------------------------------------------------- the two lists: the menu and the settings

/** The menu's headings, in the order shown: entries whose `order` falls in [base, base + 100) belong to the group. */
const MENU_GROUPS: ReadonlyArray<{ readonly base: number; readonly title: () => string }> = [
	{ base: 100, title: () => t("menu.group.adventure") },
	{ base: 200, title: () => t("menu.group.growth") },
	{ base: 300, title: () => t("menu.group.world") },
	{ base: 400, title: () => t("menu.group.rewards") },
	{ base: 900, title: () => "Dev" },
];

function GroupedList() {
	useStore(hudVersion);
	const shown = buttons.filter((button) => !button.settings && button.visible());
	const rows: React.Element[] = [];
	for (const group of MENU_GROUPS) {
		const inGroup = shown.filter((button) => button.order >= group.base && button.order < group.base + 100);
		if (inGroup.size() === 0) {
			continue;
		}
		rows.push(
			<Label
				key={`group_${group.base}`}
				text={group.title()}
				color={COLORS.gold}
				bold={true}
				outlined={true}
				order={group.base}
			/>,
		);
		for (const button of inGroup) {
			rows.push(
				<ListRow
					key={`entry_${button.order}`}
					icon={button.icon}
					text={labelOf(button)}
					onClick={() => {
						closePanel();
						button.onClick();
					}}
					order={button.order}
				/>,
			);
		}
	}
	return <>{rows}</>;
}

function EntryList(props: { settings: boolean }) {
	useStore(hudVersion);
	return (
		<>
			{buttons
				.filter((button) => button.settings === props.settings && button.visible())
				.map((button, index) => (
					<ListRow
						key={`entry_${index}`}
						icon={button.icon}
						text={labelOf(button)}
						onClick={() => {
							closePanel();
							button.onClick();
						}}
						order={index}
					/>
				))}
		</>
	);
}

/** On a compact screen the menu also says what the hidden stat tiles and factory card would. Words, not buttons. */
function CompactInfo() {
	const compact = useCompactScreen();
	const view = useView();
	useStore(hudVersion);
	if (!compact || view === undefined) {
		return undefined;
	}
	const lines = [`🏭 ${t("hud.factory")}  ${view.line.machines.size()}/${LINE_MACHINES.size()}`];
	stats.forEach((entry) => {
		const stat = entry.render(view);
		if (stat !== undefined) {
			lines.push(`${stat.icon} ${stat.text}`);
		}
	});
	return (
		<>
			{lines.map((line, index) => (
				<Label key={`info_${index}`} text={line} order={10000 + index} />
			))}
		</>
	);
}

/** True when a hidden stat tile asks for attention (its short value is "!"), so the menu button shows the mark. */
function statNeedsAttention(view: PlayerView): boolean {
	return stats.some((entry) => entry.render(view)?.short === "!");
}

function openMenu(): void {
	openPanel({
		key: "more",
		title: t("menu.more"),
		icon: "⋯",
		render: () => (
			<>
				<GroupedList />
				<CompactInfo />
			</>
		),
	});
}

function openSettings(): void {
	openPanel({ key: "settings", title: t("menu.settings"), icon: "🛠", render: () => <EntryList settings={true} /> });
}

// ---------------------------------------------------------------- left: the four big buttons

interface MainButton {
	readonly key: string;
	readonly icon: string;
	readonly label: () => string;
	readonly run: () => void;
}

/** In the order of the reference. Each one opens a window the game really has. */
const MAIN_BUTTONS: ReadonlyArray<MainButton> = [
	{
		key: "inventory",
		icon: MENU_ART.inventory,
		label: () => t("inventory.title"),
		run: () => runHudAction("inventory"),
	},
	// The factory window is where upgrades are bought.
	{ key: "upgrades", icon: MENU_ART.upgrades, label: () => t("menu.upgrades"), run: () => runHudAction("factory") },
	{ key: "quests", icon: MENU_ART.quests, label: () => t("menu.quests"), run: () => runHudAction("quests") },
	{ key: "shop", icon: MENU_ART.shop, label: () => t("menu.store"), run: () => runHudAction("shop") },
	{ key: "settings", icon: MENU_ART.settings, label: () => t("menu.settings"), run: openSettings },
];

/** Space between Roblox's top bar and the profile card. */
const UNDER_TOPBAR = 10;
const MENU_GAP = 18;
const COMPACT_MENU_GAP = 6;

interface NavSize {
	readonly width: number;
	readonly height: number;
	readonly gap: number;
	readonly text: number;
}

/** A column of tiles on a computer; on a phone slim rows, still tall enough for a finger. */
const NAV: NavSize = { width: 72, height: 72, gap: 8, text: 12 };
const COMPACT_NAV: NavSize = { width: 60, height: 60, gap: 6, text: 11 };

/** One column under the profile card. */
function MainMenu(props: { compact: boolean; topClear: React.Binding<number> }) {
	const compact = props.compact;
	const size = compact ? COMPACT_NAV : NAV;
	const below = UNDER_TOPBAR + (compact ? COMPACT_PROFILE_HEIGHT + COMPACT_MENU_GAP : PROFILE_HEIGHT + MENU_GAP);
	return (
		<frame
			Position={props.topClear.map((top) => new UDim2(0, compact ? 10 : 18, 0, top + below))}
			Size={new UDim2(0, size.width, 0, 0)}
			AutomaticSize={Enum.AutomaticSize.Y}
			BackgroundTransparency={1}
		>
			<uilistlayout Padding={new UDim(0, size.gap)} SortOrder={Enum.SortOrder.LayoutOrder} />
			{/* A phone keeps four, clear of the thumbstick: its profile card opens the profile, the factory is in "More". */}
			{MAIN_BUTTONS.filter((button) => !compact || button.key !== "upgrades").map((button, index) => (
				<NavButton
					key={button.key}
					icon={button.icon}
					label={button.label()}
					width={size.width}
					height={size.height}
					textSize={size.text}
					onClick={button.run}
					order={index}
				/>
			))}
		</frame>
	);
}

// ---------------------------------------------------------------- top right

const TILE_GAP = 8;
/** The stat tiles sit under the top bar; counted from the top of the group. */
const STATS_BELOW_TOP = 62;

function TopBar(props: { view: PlayerView; compact: boolean }) {
	const square = (name: HudAction, icon: string, order: number) => {
		const run = hudAction(name);
		return run !== undefined ? (
			<SquareButton icon={icon} order={order} badge={hasHudBadge(name, props.view)} onClick={run} />
		) : undefined;
	};
	return (
		<frame
			AnchorPoint={new Vector2(1, 0)}
			Position={new UDim2(1, -hudEdge(props.compact), 0, hudTop(props.compact))}
			Size={new UDim2(0, 520, 0, TOP_BAR_HEIGHT)}
			BackgroundTransparency={1}
		>
			<uilistlayout
				FillDirection={Enum.FillDirection.Horizontal}
				HorizontalAlignment={Enum.HorizontalAlignment.Right}
				VerticalAlignment={Enum.VerticalAlignment.Center}
				Padding={new UDim(0, props.compact ? 8 : 14)}
				SortOrder={Enum.SortOrder.LayoutOrder}
			/>
			<CurrencyPill
				icon="$"
				value={props.view.money}
				money={true}
				width={props.compact ? 132 : 148}
				order={1}
				onPlus={hudAction("money")}
			/>
			<CurrencyPill
				icon="💎"
				value={props.view.crystals}
				width={props.compact ? 122 : 138}
				order={2}
				onPlus={hudAction("crystals")}
			/>
			{square("friends", "👥", 3)}
			{square("gift", "🎁", 4)}
			<SquareButton
				icon={MENU_ART.more}
				order={5}
				badge={props.compact && statNeedsAttention(props.view)}
				onClick={openMenu}
			/>
		</frame>
	);
}

// ---------------------------------------------------------------- bottom corners

const factoryOpen = new Store(true);

const CORNER_BOTTOM = 12;
const BAG_GAP = 10;
const BAG_HEIGHT = 46;
const COMPACT_BAG = new Vector2(200, 36);

/** On a computer the bag stands on the factory card, or on the house button left when the card is closed. */
function BagSpot(props: { view: PlayerView; compact: boolean }) {
	const factory = useStore(factoryOpen);
	if (props.compact) {
		return (
			<BagCard
				view={props.view}
				position={new UDim2(0.5, 0, 1, -(HOTBAR_COMPACT_TOP + BAG_GAP))}
				width={COMPACT_BAG.X}
				height={COMPACT_BAG.Y}
			/>
		);
	}
	const under = CORNER_BOTTOM + (factory ? FACTORY_HEIGHT : TOP_BAR_HEIGHT);
	return (
		<BagCard
			view={props.view}
			position={new UDim2(1, -16, 1, -(under + BAG_GAP))}
			width={FACTORY_WIDTH}
			height={BAG_HEIGHT}
		/>
	);
}

/** The factory card, bottom right; closed, it leaves a small house button that brings it back. */
function BottomCards(props: { view: PlayerView }) {
	const factory = useStore(factoryOpen);
	return factory ? (
		<FactoryCard view={props.view} onClose={() => factoryOpen.set(false)} onClick={hudAction("factory")} />
	) : (
		<CardOpener icon={ART.house} corner="right" onClick={() => factoryOpen.set(true)} />
	);
}

// ---------------------------------------------------------------- under the goal: small stat tiles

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
			Position={new UDim2(1, -hudEdge(false), 0, hudTop(false) + STATS_BELOW_TOP)}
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

export function Hud(props: { topClear: React.Binding<number> }) {
	const view = useView();
	const compact = useCompactScreen();
	latestView = view;
	useStore(hudVersion);
	if (view === undefined) {
		return undefined;
	}
	return (
		<>
			<ProfileCard
				view={view}
				compact={compact}
				top={props.topClear.map((top) => top + UNDER_TOPBAR)}
				onClick={hudAction("profile")}
			/>
			<MainMenu compact={compact} topClear={props.topClear} />
			<TopBar view={view} compact={compact} />
			{!compact && <StatRow view={view} />}
			{!compact && <BottomCards view={view} />}
			<BagSpot view={view} compact={compact} />
		</>
	);
}
