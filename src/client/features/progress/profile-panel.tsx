// The player profile after the developer's dark amethyst reference (decision 097): the character on its pedestal with
// the level, the rank and four live numbers on the left; on the right the statistics and the six ranks as badges.
// Read-only apart from the button to the titles: every number comes from the player's own view, and nothing is shown
// that the game does not count.
import React, { useState } from "@rbxts/react";
import { Players } from "@rbxts/services";
import { StringKey } from "shared/config/i18n";
import { ART } from "shared/config/ui/icons";
import { ITEMS } from "shared/config/gear/items";
import { WEAPON_CLASSES } from "shared/config/combat/weapons";
import { armorStats, maxHealthFor } from "shared/features/armor";
import { CRYSTAL_CRIT_BONUS, equippedWeapon, plainHitDamage } from "shared/features/combat";
import { computeBonuses } from "shared/features/equipment";
import { getPickaxe } from "shared/features/mining";
import { walkSpeedFor } from "shared/features/movement";
import {
	ACHIEVEMENTS,
	AchievementDef,
	AchievementStats,
	isUnlocked,
	levelOfXp,
	rankOf,
	statsOfProfile,
} from "shared/features/progress";
import { PlayerView } from "shared/features/profile";
import { formatCompact, formatMoney, formatPercent } from "shared/lib/format";
import { CharacterPreview } from "client/lib/character-preview";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { closePanel } from "client/lib/panels";
import {
	AMETHYST,
	COLORS,
	CloseSquare,
	CurrencyPill,
	Diamond,
	FONTS,
	GlassLayers,
	Glyph,
	MockupWindow,
	ORNATE,
	RADIUS,
	WindowTitle,
	useFromScreen,
	windowRoom,
	frameArt,
	useHoverScale,
} from "client/lib/ui-kit";
import { UI_ART } from "shared/config/ui/ui-art";

const SIZE = new Vector2(1000, 640);
/** The window never covers the whole screen. */
const MAX_SCALE = 0.92;
const ROOM_SHARE = 0.96;
const BASE_WALK_SPEED = 16;

/** Both columns, in the window's design pixels. */
const PANEL_TOP = 88;
const PANEL_HEIGHT = 536;
const LEFT_X = 18;
const LEFT_WIDTH = 372;
const RIGHT_X = 402;
const RIGHT_WIDTH = 580;

const PREVIEW_HEIGHT = 360;
const CARD = new Vector2(166, 52);
const CARDS_TOP = 408;

const BADGE = new Vector2(86, 106);
const BADGE_GAP = 8;
const BADGE_TOP = 256;
/** The painted Titles button; its tap area is taller. */
const TITLES_FACE = new Vector2(200, 48);
const TITLES_HIT = new Vector2(214, 60);
/** From the panel's right and bottom edges to the painted button: clear of the rim and the corner gem. */
const CORNER_RIGHT = 28;
const CORNER_BOTTOM = 24;
const TITLES_PAD = TITLES_HIT.sub(TITLES_FACE).div(2);
/** One picture for each rank, lowest first. */
const BADGE_ICONS: ReadonlyArray<string> = [
	UI_ART.rank_novice,
	UI_ART.rank_seeker,
	UI_ART.rank_tunneller,
	UI_ART.rank_veteran,
	UI_ART.rank_great_tunneller,
	UI_ART.rank_deep_lord,
];

function rgb(r: number, g: number, b: number): Color3 {
	return Color3.fromRGB(r, g, b);
}

const GOLD = rgb(255, 214, 128);

/** A line of text placed in design pixels. Long translations shrink instead of being cut. */
function Words(props: {
	text: string;
	x: number;
	y: number;
	width: number;
	height: number;
	size: number;
	color?: Color3;
	align?: Enum.TextXAlignment;
}) {
	return (
		<textlabel
			BackgroundTransparency={1}
			Position={new UDim2(0, props.x, 0, props.y)}
			Size={new UDim2(0, props.width, 0, props.height)}
			Font={FONTS.display}
			Text={props.text}
			TextColor3={props.color ?? ORNATE.text}
			TextScaled={true}
			TextXAlignment={props.align ?? Enum.TextXAlignment.Left}
			ZIndex={6}
		>
			<uitextsizeconstraint MaxTextSize={props.size} MinTextSize={10} />
			<uistroke Color={COLORS.outline} Thickness={1.5} />
		</textlabel>
	);
}

function Panel(props: React.PropsWithChildren<{ x: number; width: number }>) {
	return (
		<frame
			BackgroundTransparency={1}
			Position={new UDim2(0, props.x, 0, PANEL_TOP)}
			Size={new UDim2(0, props.width, 0, PANEL_HEIGHT)}
			ZIndex={2}
		>
			<GlassLayers rim={0.2} art="panel_frame" />
			{props.children}
		</frame>
	);
}

/** One of the four numbers under the character. */
function StatCard(props: { index: number; icon: string; label: string; value: string }) {
	const x = 15 + (props.index % 2) * (CARD.X + 10);
	const y = CARDS_TOP + math.floor(props.index / 2) * (CARD.Y + 8);
	return (
		<frame
			BackgroundTransparency={1}
			Position={new UDim2(0, x, 0, y)}
			Size={new UDim2(0, CARD.X, 0, CARD.Y)}
			ZIndex={5}
		>
			<GlassLayers radius={RADIUS.large} rim={0.35} top={AMETHYST.cellTop} bottom={AMETHYST.cellBottom} />
			<Glyph
				icon={props.icon}
				position={new UDim2(0, 10, 0, 9)}
				size={new UDim2(0, 36, 0, 36)}
				textSize={28}
				zIndex={6}
			/>
			<Words text={props.label} x={56} y={6} width={106} height={20} size={17} color={ORNATE.muted} />
			<Words text={props.value} x={56} y={25} width={106} height={25} size={23} />
		</frame>
	);
}

function Hero(props: { view: PlayerView }) {
	const view = props.view;
	const level = levelOfXp(view.xp);
	const rank = rankOf(statsOfProfile(view));
	const bonuses = computeBonuses(view.inventory, view.equipped);
	const speed = walkSpeedFor(view.gear.equipped.shoes, bonuses.speedBonus) / BASE_WALK_SPEED;
	const player = Players.LocalPlayer;
	// U+E000 is the verified badge in Roblox's fonts; shown only to players Roblox has really verified.
	const name = player.HasVerifiedBadge ? `${player.DisplayName} ${utf8.char(0xe000)}` : player.DisplayName;
	const worn = view.gear.equipped;
	return (
		<Panel x={LEFT_X} width={LEFT_WIDTH}>
			{/* The arch behind the character, the same picture as in the inventory. */}
			<imagelabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 62, 0, 18)}
				Size={new UDim2(0, LEFT_WIDTH - 124, 0, PREVIEW_HEIGHT - 40)}
				Image={UI_ART.alcove_arch}
				ScaleType={Enum.ScaleType.Stretch}
				ZIndex={2}
			/>
			<CharacterPreview
				signature={`${worn.pickaxe}|${worn.bag}|${worn.shoes}|${view.combat.equipped}`}
				x={10}
				y={10}
				width={LEFT_WIDTH - 20}
				height={PREVIEW_HEIGHT}
				turnInset={0}
			/>
			<frame
				BackgroundTransparency={1}
				Position={new UDim2(0, 14, 0, 14)}
				Size={new UDim2(0, 104, 0, 38)}
				ZIndex={6}
			>
				<GlassLayers radius={RADIUS.round} rim={0.2} />
				<Words
					text={t("hud.level", { level: level.level })}
					x={8}
					y={5}
					width={88}
					height={28}
					size={23}
					align={Enum.TextXAlignment.Center}
				/>
			</frame>
			{rank !== undefined && (
				<Words
					text={t(`title.${rank.id}` as StringKey)}
					x={LEFT_WIDTH - 194}
					y={20}
					width={178}
					height={24}
					size={18}
					color={GOLD}
					align={Enum.TextXAlignment.Right}
				/>
			)}
			<Words
				text={name}
				x={20}
				y={PREVIEW_HEIGHT + 14}
				width={LEFT_WIDTH - 40}
				height={34}
				size={30}
				align={Enum.TextXAlignment.Center}
			/>
			<StatCard
				index={0}
				icon={ART.health}
				label={t("inventory.stat.health")}
				value={formatCompact(maxHealthFor(view.armor))}
			/>
			<StatCard
				index={1}
				icon="⚔️"
				label={t("inventory.stat.damage")}
				value={formatCompact(plainHitDamage(view.combat))}
			/>
			<StatCard
				index={2}
				icon="🛡️"
				label={t("inventory.stat.defense")}
				value={formatPercent(armorStats(view.armor).defense)}
			/>
			<StatCard index={3} icon={ART.speed} label={t("inventory.stat.speed")} value={formatPercent(speed)} />
		</Panel>
	);
}

/** A section's name between two thin lines with gems. */
function Heading(props: { text: string; y: number }) {
	const middle = RIGHT_WIDTH / 2;
	return (
		<>
			{[-1, 1].map((side) => (
				<React.Fragment key={`side_${side}`}>
					<frame
						AnchorPoint={new Vector2(0.5, 0.5)}
						BackgroundColor3={AMETHYST.line}
						BorderSizePixel={0}
						Position={new UDim2(0, middle + side * 196, 0, props.y + 15)}
						Size={new UDim2(0, 128, 0, 2)}
						ZIndex={4}
					/>
					<Diamond x={middle + side * 124} y={props.y + 15} size={10} zIndex={5} />
				</React.Fragment>
			))}
			<Words
				text={props.text}
				x={middle - 112}
				y={props.y}
				width={224}
				height={30}
				size={27}
				color={GOLD}
				align={Enum.TextXAlignment.Center}
			/>
		</>
	);
}

function collectionShare(view: PlayerView): number {
	const kinds = new Set<string>();
	view.inventory.forEach((entry) => kinds.add(entry.item));
	let total = 0;
	for (const [,] of pairs(ITEMS)) {
		total += 1;
	}
	return total > 0 ? kinds.size() / total : 0;
}

function Statistics(props: { view: PlayerView }) {
	const view = props.view;
	const level = levelOfXp(view.xp);
	const share = level.need !== undefined ? math.clamp(level.into / level.need, 0, 1) : 1;
	const progress = level.need !== undefined ? `${level.into} / ${level.need}` : t("line.maxed");
	const weapon = equippedWeapon(view.combat);
	const crit = WEAPON_CLASSES[weapon.class].critChance + (weapon.element === "crystal" ? CRYSTAL_CRIT_BONUS : 0);
	const bonuses = computeBonuses(view.inventory, view.equipped);
	const rows: ReadonlyArray<readonly [StringKey, string]> = [
		["profile.mined", formatCompact(view.stats.oresMined)],
		["profile.power", `${getPickaxe(view.gear.equipped.pickaxe).power}`],
		["profile.bestWave", `${view.combat.bestWave}`],
		["profile.crit", formatPercent(crit)],
		["profile.earned", formatMoney(view.stats.totalEarned)],
		["profile.sell", `x${string.format("%.2f", bonuses.sellMultiplier)}`],
		["profile.collection", formatPercent(collectionShare(view))],
	];
	return (
		<>
			<Heading text={t("profile.statistics")} y={12} />
			<Words text={t("profile.xp")} x={22} y={52} width={150} height={26} size={22} />
			<frame
				BackgroundColor3={AMETHYST.shade}
				Position={new UDim2(0, 182, 0, 51)}
				Size={new UDim2(0, RIGHT_WIDTH - 204, 0, 28)}
				ZIndex={4}
			>
				<uicorner CornerRadius={RADIUS.round} />
				<uistroke Color={AMETHYST.line} Thickness={1.5} />
				<frame
					BackgroundColor3={COLORS.white}
					BorderSizePixel={0}
					Position={new UDim2(0, 3, 0, 3)}
					Size={new UDim2(share, -6 * share, 1, -6)}
					Visible={share > 0}
					ZIndex={4}
				>
					<uicorner CornerRadius={RADIUS.round} />
					<uigradient Color={new ColorSequence(rgb(150, 92, 210), rgb(214, 150, 250))} />
				</frame>
			</frame>
			<Words
				text={progress}
				x={182}
				y={55}
				width={RIGHT_WIDTH - 204}
				height={20}
				size={18}
				align={Enum.TextXAlignment.Center}
			/>
			{/* A strip behind every pair of numbers, so the eye follows a row across. */}
			{[0, 1, 2, 3].map((row) => (
				<frame
					key={`strip_${row}`}
					BackgroundColor3={COLORS.white}
					BackgroundTransparency={row % 2 === 0 ? 0.93 : 0.97}
					BorderSizePixel={0}
					Position={new UDim2(0, 12, 0, 90 + row * 31)}
					Size={new UDim2(0, RIGHT_WIDTH - 24, 0, 28)}
					ZIndex={3}
				>
					<uicorner CornerRadius={RADIUS.medium} />
				</frame>
			))}
			{rows.map(([label, value], index) => {
				const x = 22 + (index % 2) * 276;
				const y = 92 + math.floor(index / 2) * 31;
				return (
					<React.Fragment key={label}>
						<Words text={t(label)} x={x} y={y} width={164} height={24} size={19} color={ORNATE.muted} />
						<Words
							text={value}
							x={x + 168}
							y={y}
							width={86}
							height={24}
							size={21}
							align={Enum.TextXAlignment.Right}
						/>
					</React.Fragment>
				);
			})}
		</>
	);
}

function Badge(props: { def: AchievementDef; index: number; unlocked: boolean; chosen: boolean; onClick: () => void }) {
	const x = (RIGHT_WIDTH - (6 * BADGE.X + 5 * BADGE_GAP)) / 2 + props.index * (BADGE.X + BADGE_GAP);
	const [hoverScale, hoverEvents] = useHoverScale();
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundTransparency={1}
			Position={new UDim2(0, x, 0, BADGE_TOP)}
			Size={new UDim2(0, BADGE.X, 0, BADGE.Y)}
			Text=""
			ZIndex={5}
			Event={{ ...hoverEvents, Activated: props.onClick }}
		>
			<uiscale Scale={hoverScale} />
			<GlassLayers
				radius={RADIUS.large}
				tone={props.chosen ? "gold" : "violet"}
				top={AMETHYST.cellTop}
				bottom={AMETHYST.cellBottom}
				rim={props.chosen ? 0 : 0.4}
				thickness={props.chosen ? 3 : 1.5}
			/>
			<Glyph
				icon={BADGE_ICONS[props.index] ?? "⭐"}
				position={new UDim2(0, 15, 0, 10)}
				size={new UDim2(0, 56, 0, 56)}
				textSize={42}
				zIndex={3}
			/>
			{!props.unlocked && (
				<>
					{/* A shade over the picture and a small lock: the rank is still recognisable. */}
					<frame
						BackgroundColor3={AMETHYST.cellBottom}
						BackgroundTransparency={0.38}
						BorderSizePixel={0}
						Position={new UDim2(0, 10, 0, 8)}
						Size={new UDim2(0, 66, 0, 60)}
						ZIndex={4}
					>
						<uicorner CornerRadius={RADIUS.large} />
					</frame>
					<Glyph
						icon="🔒"
						position={new UDim2(1, -32, 0, 44)}
						size={new UDim2(0, 26, 0, 26)}
						textSize={20}
						zIndex={5}
					/>
				</>
			)}
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 5, 0, 70)}
				Size={new UDim2(1, -10, 0, 30)}
				Font={FONTS.display}
				Text={t(`title.${props.def.id}` as StringKey)}
				TextColor3={props.unlocked ? ORNATE.text : ORNATE.muted}
				TextScaled={true}
				TextWrapped={true}
				ZIndex={3}
			>
				<uitextsizeconstraint MaxTextSize={15} MinTextSize={8} />
				<uistroke Color={COLORS.outline} Thickness={1.3} />
			</textlabel>
		</textbutton>
	);
}

/** What the chosen rank asks for, and how far the player is. */
function BadgeDetail(props: { def: AchievementDef; stats: AchievementStats }) {
	const def = props.def;
	const unlocked = isUnlocked(def, props.stats);
	const mined = t("title.ore", {
		value: `${formatCompact(math.min(props.stats.ore, def.ore))} / ${formatCompact(def.ore)}`,
	});
	const wave = t("title.wave", { value: `${math.min(props.stats.wave, def.wave)} / ${def.wave}` });
	const lines: ReadonlyArray<readonly [string, number, number, Color3]> = [
		[t(`title.${def.id}` as StringKey), 370, 28, GOLD],
		[t("title.goal", { ore: formatCompact(def.ore), wave: def.wave }), 400, 22, ORNATE.text],
		[unlocked ? t("title.reached") : `${mined}   ${wave}`, 424, 21, unlocked ? COLORS.success : ORNATE.muted],
	];
	return (
		<>
			{lines.map(([text, y, height, color], index) => (
				<Words
					key={`detail_${index}`}
					text={text}
					x={24}
					y={y}
					width={RIGHT_WIDTH - 48}
					height={height}
					size={height - 3}
					color={color}
					align={Enum.TextXAlignment.Center}
				/>
			))}
		</>
	);
}

function TitlesButton(props: { onClick: () => void }) {
	const [hoverScale, hoverEvents] = useHoverScale();
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundTransparency={1}
			Position={
				new UDim2(
					0,
					RIGHT_WIDTH - CORNER_RIGHT - TITLES_FACE.X - TITLES_PAD.X,
					0,
					PANEL_HEIGHT - CORNER_BOTTOM - TITLES_FACE.Y - TITLES_PAD.Y,
				)
			}
			Size={new UDim2(0, TITLES_HIT.X, 0, TITLES_HIT.Y)}
			Text=""
			ZIndex={5}
			Event={{ ...hoverEvents, Activated: props.onClick }}
		>
			<uiscale Scale={hoverScale} />
			<frame
				BackgroundTransparency={1}
				Position={new UDim2(0, TITLES_PAD.X, 0, TITLES_PAD.Y)}
				Size={new UDim2(0, TITLES_FACE.X, 0, TITLES_FACE.Y)}
				ZIndex={5}
			>
				{frameArt("btn_gold", 1, TITLES_FACE.Y)}
			</frame>
			<Words
				text={t("menu.titles")}
				x={TITLES_PAD.X + 12}
				y={TITLES_PAD.Y + 8}
				width={TITLES_FACE.X - 24}
				height={32}
				size={24}
				align={Enum.TextXAlignment.Center}
			/>
		</textbutton>
	);
}

function Details(props: { view: PlayerView; onTitles: () => void }) {
	const stats = statsOfProfile(props.view);
	const rank = rankOf(stats);
	const [chosen, setChosen] = useState<string | undefined>(undefined);
	// Until the player taps one: the rank they hold, or the first they can reach.
	const shown = ACHIEVEMENTS.find((def) => def.id === chosen) ?? rank ?? ACHIEVEMENTS[0];
	const unlocked = ACHIEVEMENTS.filter((def) => isUnlocked(def, stats)).size();
	return (
		<Panel x={RIGHT_X} width={RIGHT_WIDTH}>
			<Statistics view={props.view} />
			<Heading text={t("profile.achievements")} y={218} />
			{ACHIEVEMENTS.map((def, index) => (
				<Badge
					key={def.id}
					def={def}
					index={index}
					unlocked={isUnlocked(def, stats)}
					chosen={def.id === shown.id}
					onClick={() => setChosen(def.id)}
				/>
			))}
			<BadgeDetail def={shown} stats={stats} />
			<Words
				text={`${unlocked} / ${ACHIEVEMENTS.size()}`}
				x={30}
				y={PANEL_HEIGHT - CORNER_BOTTOM - TITLES_FACE.Y / 2 - 15}
				width={140}
				height={30}
				size={26}
				color={GOLD}
			/>
			<TitlesButton onClick={props.onTitles} />
		</Panel>
	);
}

function screenScale(): number {
	const room = windowRoom();
	return math.min((room.X * ROOM_SHARE) / SIZE.X, (room.Y * ROOM_SHARE) / SIZE.Y, MAX_SCALE);
}

/** The whole profile window; `onTitles` opens the titles panel. */
export function ProfilePanel(props: { onTitles: () => void }) {
	const view = useView();
	const scale = useFromScreen(screenScale);
	return (
		<MockupWindow size={SIZE} scale={scale} onClose={closePanel}>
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
			<WindowTitle text={t("profile.title")} centre={RIGHT_X + RIGHT_WIDTH / 2 - 14} top={20} width={280} />
			<CloseSquare size={47} right={18} y={20} onClose={closePanel} />
			{view === undefined ? (
				<Words text={t("common.loading")} x={22} y={120} width={500} height={30} size={22} />
			) : (
				<>
					<Hero view={view} />
					<Details view={view} onTitles={props.onTitles} />
				</>
			)}
		</MockupWindow>
	);
}
