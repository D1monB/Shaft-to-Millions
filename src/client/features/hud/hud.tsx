// The always-visible main screen, laid out after the developer's mockup:
//   top left: avatar, level and progress to the next rebirth, then five big buttons;
//   top centre: the logo (computer only);
//   top right: money and crystals, then friends, gift and the menu; under them the goal, stat tiles and messages;
//   bottom corners: the profile card and the factory card (computer only; a phone needs that room for thumbs).
// Other features plug in their own stats, menu entries and button actions, so the HUD knows nothing about their panels.
import { t } from "client/lib/i18n";
import React, { useEffect, useState } from "@rbxts/react";
import { UserInputService } from "@rbxts/services";
import { ART } from "shared/config/icons";
import { PlayerView } from "shared/features/profile";
import { useView } from "client/features/profile";
import { closePanel, openPanel } from "client/lib/panels";
import { Store, useStore } from "client/lib/store";
import { Button, ButtonVariant, MIN_TOUCH, STAT_TILE_SIZE, StatTile, Tone } from "client/lib/ui-kit";
import { HudAction, hasHudBadge, hudAction, runHudAction } from "./actions";
import { Logo } from "./logo";
import {
	BigPill,
	CardOpener,
	CurrencyPill,
	FactoryCard,
	LEVEL_BADGE_HEIGHT,
	LevelBadge,
	PillTone,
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

/** Adds an entry to the menu behind the top right button. `variant` picks its colour. */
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

// ---------------------------------------------------------------- the two lists: the menu and the settings

function EntryList(props: { settings: boolean }) {
	useStore(hudVersion);
	return (
		<>
			{buttons
				.filter((button) => button.settings === props.settings && button.visible())
				.map((button, index) => (
					<Button
						key={`entry_${index}`}
						text={`${button.icon}  ${labelOf(button)}`}
						variant={button.variant}
						height={52}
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

function openMenu(): void {
	openPanel({ key: "more", title: t("menu.more"), icon: "☰", render: () => <EntryList settings={false} /> });
}

function openSettings(): void {
	openPanel({ key: "settings", title: t("menu.settings"), icon: "🛠", render: () => <EntryList settings={true} /> });
}

// ---------------------------------------------------------------- left: the five big buttons

interface MainButton {
	readonly tone: PillTone;
	readonly icon: string;
	readonly label: () => string;
	readonly run: () => void;
}

const MAIN_BUTTONS: ReadonlyArray<MainButton> = [
	{ tone: "play", icon: "▶", label: () => t("menu.play"), run: () => runHudAction("play") },
	{ tone: "settings", icon: ART.settings, label: () => t("menu.settings"), run: openSettings },
	{ tone: "shop", icon: ART.shop, label: () => t("menu.store"), run: () => runHudAction("shop") },
	{ tone: "quests", icon: ART.quests, label: () => t("menu.quests"), run: () => runHudAction("quests") },
	{ tone: "collection", icon: ART.star, label: () => t("menu.collection"), run: () => runHudAction("collection") },
];

const TOP_Y = 8;
const MENU_TOP = TOP_Y + LEVEL_BADGE_HEIGHT + 28;
/** A phone gets smaller buttons that end above the thumbstick. */
const PHONE_MENU_TOP = TOP_Y + LEVEL_BADGE_HEIGHT + 6;

/** One column on a computer. A phone gets two columns, so the menu ends above the thumbstick. */
function MainMenu(props: { touch: boolean }) {
	const width = props.touch ? PHONE_PILL_WIDTH : 262;
	const height = props.touch ? MIN_TOUCH : 62;
	return (
		<frame
			Position={new UDim2(0, 20, 0, props.touch ? PHONE_MENU_TOP : MENU_TOP)}
			Size={new UDim2(0, props.touch ? width * 2 + PHONE_PILL_GAP : width, 0, 0)}
			AutomaticSize={Enum.AutomaticSize.Y}
			BackgroundTransparency={1}
		>
			{props.touch ? (
				<uigridlayout
					CellSize={new UDim2(0, width, 0, height)}
					CellPadding={new UDim2(0, PHONE_PILL_GAP, 0, PHONE_PILL_GAP)}
					FillDirectionMaxCells={2}
					SortOrder={Enum.SortOrder.LayoutOrder}
				/>
			) : (
				<uilistlayout Padding={new UDim(0, 9)} SortOrder={Enum.SortOrder.LayoutOrder} />
			)}
			{MAIN_BUTTONS.map((button, index) => (
				<BigPill
					key={button.tone}
					tone={button.tone}
					icon={button.icon}
					label={button.label()}
					width={width}
					// "Play" is the biggest, as in the mockup.
					height={index === 0 && !props.touch ? height + 8 : height}
					textSize={props.touch ? 17 : index === 0 ? 34 : 29}
					onClick={button.run}
					order={index}
				/>
			))}
		</frame>
	);
}

const PHONE_PILL_WIDTH = 150;
const PHONE_PILL_GAP = 6;

// ---------------------------------------------------------------- top right

const TILE_GAP = 8;
/** The goal banner sits under the top bar (goals feature), the stat tiles under the goal. */
const STATS_TOP = 132;

function TopBar(props: { view: PlayerView; touch: boolean }) {
	const square = (name: HudAction, icon: string, order: number) => {
		const run = hudAction(name);
		return run !== undefined ? (
			<SquareButton icon={icon} order={order} badge={hasHudBadge(name, props.view)} onClick={run} />
		) : undefined;
	};
	return (
		<frame
			AnchorPoint={new Vector2(1, 0)}
			Position={new UDim2(1, -18, 0, TOP_Y)}
			Size={new UDim2(0, 520, 0, TOP_BAR_HEIGHT)}
			BackgroundTransparency={1}
		>
			<uilistlayout
				FillDirection={Enum.FillDirection.Horizontal}
				HorizontalAlignment={Enum.HorizontalAlignment.Right}
				VerticalAlignment={Enum.VerticalAlignment.Center}
				Padding={new UDim(0, props.touch ? 10 : 14)}
				SortOrder={Enum.SortOrder.LayoutOrder}
			/>
			<CurrencyPill
				icon="$"
				value={props.view.money}
				money={true}
				width={148}
				order={1}
				onPlus={hudAction("money")}
			/>
			<CurrencyPill icon="💎" value={props.view.crystals} width={138} order={2} onPlus={hudAction("crystals")} />
			{square("friends", "👥", 3)}
			{square("gift", "🎁", 4)}
			<SquareButton icon="☰" order={5} onClick={openMenu} />
		</frame>
	);
}

// ---------------------------------------------------------------- bottom corners

/** Whether the profile card is on screen: it shows health, so the big health bar can step aside. */
const profileOpen = new Store(true);
const factoryOpen = new Store(true);

export function useProfileCardShown(): boolean {
	const open = useStore(profileOpen);
	const touch = useTouchFirst();
	return open && !touch;
}

function BottomCards(props: { view: PlayerView }) {
	const profile = useStore(profileOpen);
	const factory = useStore(factoryOpen);
	return (
		<>
			{profile ? (
				<ProfileCard view={props.view} onClose={() => profileOpen.set(false)} onClick={hudAction("profile")} />
			) : (
				<CardOpener icon="👤" corner="left" onClick={() => profileOpen.set(true)} />
			)}
			{factory ? (
				<FactoryCard view={props.view} onClose={() => factoryOpen.set(false)} onClick={hudAction("factory")} />
			) : (
				<CardOpener icon={ART.house} corner="right" onClick={() => factoryOpen.set(true)} />
			)}
		</>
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
	const touch = useTouchFirst();
	latestView = view;
	useStore(hudVersion);
	if (view === undefined) {
		return undefined;
	}
	return (
		<>
			{!touch && <Logo />}
			<LevelBadge view={view} onClick={hudAction("level")} />
			<MainMenu touch={touch} />
			<TopBar view={view} touch={touch} />
			<StatRow view={view} />
			{!touch && <BottomCards view={view} />}
		</>
	);
}
