// The player profile (docs/concept/profile.png is where it started; decision 089 is the current layout): the player's
// card on top, the six stats bottom left, the two counters and the titles button bottom right, all on glass cards.
// Read-only: every number comes from the player's own view, and nothing here is shown that the game does not have.
import { useMotion } from "@rbxts/pretty-react-hooks";
import React from "@rbxts/react";
import { Players } from "@rbxts/services";
import { StringKey } from "shared/config/i18n";
import { ART } from "shared/config/icons";
import { ITEMS } from "shared/config/items";
import { WEAPON_CLASSES } from "shared/config/weapons";
import {
	CRYSTAL_CRIT_BONUS,
	bonusesOf,
	equippedWeapon,
	masteryLevel,
	rollDamage,
	temperOf,
} from "shared/features/combat";
import { computeBonuses } from "shared/features/equipment";
import { getPickaxe } from "shared/features/mining";
import { walkSpeedFor } from "shared/features/movement";
import { ACHIEVEMENTS, isUnlocked, levelOfXp, rankOf, statsOfProfile } from "shared/features/progress";
import { PlayerView } from "shared/features/profile";
import { formatPercent } from "shared/lib/format";
import { useHealth } from "client/features/health";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { closePanel } from "client/lib/panels";
import {
	COLORS,
	CloseSquare,
	FONTS,
	GlassSheen,
	Glyph,
	MockupWindow,
	RADIUS,
	useFromScreen,
	windowRoom,
} from "client/lib/ui-kit";

const SIZE = new Vector2(824, 612);
/** The window never covers the whole screen. */
const MAX_SCALE = 0.92;
const ROOM_SHARE = 0.96;
const BASE_WALK_SPEED = 16;

function rgb(r: number, g: number, b: number): Color3 {
	return Color3.fromRGB(r, g, b);
}

const GOLD = rgb(255, 204, 64);
const ORANGE = rgb(252, 168, 72);
const LINE = rgb(124, 108, 232);
const CARD_FILL = new ColorSequence(rgb(58, 48, 132), rgb(26, 21, 66));
const CARD_CORNER = new UDim(0, 18);

/** Where the blocks stand, in the window's own pixels. */
const MARGIN = 24;
const HERO = { y: 90, height: 176 };
const LOWER_Y = HERO.y + HERO.height + 18;
const LOWER_HEIGHT = 304;
const STATS_WIDTH = 468;
const SIDE_X = MARGIN + STATS_WIDTH + 18;
const SIDE_WIDTH = SIZE.X - SIDE_X - MARGIN;
const COUNTER_HEIGHT = 104;
const COUNTER_GAP = 14;
const TITLES_HEIGHT = 62;

/** A line of text placed in the mockup's pixels. Long translations shrink instead of being cut. */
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
			TextColor3={props.color ?? COLORS.white}
			TextScaled={true}
			TextXAlignment={props.align ?? Enum.TextXAlignment.Left}
			ZIndex={4}
		>
			<uitextsizeconstraint MaxTextSize={props.size} MinTextSize={10} />
			<uistroke Color={COLORS.outline} Thickness={1.6} />
		</textlabel>
	);
}

function Picture(props: { icon: string; x: number; y: number; size: number }) {
	return (
		<Glyph
			icon={props.icon}
			position={new UDim2(0, props.x, 0, props.y)}
			size={new UDim2(0, props.size, 0, props.size)}
			textSize={props.size * 0.76}
			zIndex={4}
		/>
	);
}

/** A layer of glass: a see-through navy-purple fill, light along the top, a thin line with a faint glow outside it. */
function GlassCard(props: { x: number; y: number; width: number; height: number }) {
	return (
		<frame
			BackgroundTransparency={1}
			Position={new UDim2(0, props.x, 0, props.y)}
			Size={new UDim2(0, props.width, 0, props.height)}
			ZIndex={2}
		>
			<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)}>
				<uicorner CornerRadius={CARD_CORNER} />
				<uistroke Color={LINE} Thickness={5} Transparency={0.86} />
			</frame>
			<frame BackgroundColor3={COLORS.white} BackgroundTransparency={0.38} Size={UDim2.fromScale(1, 1)}>
				<uicorner CornerRadius={CARD_CORNER} />
				<uigradient Rotation={90} Color={CARD_FILL} />
			</frame>
			<GlassSheen radius={CARD_CORNER} zIndex={2} wash={0.92} />
			<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} ZIndex={2}>
				<uicorner CornerRadius={CARD_CORNER} />
				<uistroke Color={LINE} Thickness={1.5} Transparency={0.35} />
			</frame>
		</frame>
	);
}

const AVATAR_SIZE = 144;
const AVATAR_CORNER = new UDim(0, 24);

function Avatar() {
	const inset = (HERO.height - AVATAR_SIZE) / 2;
	return (
		<frame
			BackgroundTransparency={1}
			Position={new UDim2(0, MARGIN + inset, 0, HERO.y + inset)}
			Size={new UDim2(0, AVATAR_SIZE, 0, AVATAR_SIZE)}
			ZIndex={3}
		>
			<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} ZIndex={3}>
				<uicorner CornerRadius={AVATAR_CORNER} />
				<uistroke Color={rgb(176, 96, 255)} Thickness={9} Transparency={0.78} />
			</frame>
			<frame BackgroundColor3={COLORS.white} Size={UDim2.fromScale(1, 1)} ZIndex={3}>
				<uicorner CornerRadius={AVATAR_CORNER} />
				<uigradient Rotation={90} Color={new ColorSequence(rgb(150, 64, 240), rgb(52, 22, 120))} />
			</frame>
			{/* rbxthumb:// loads the avatar picture without a yielding call. */}
			<imagelabel
				BackgroundTransparency={1}
				Size={UDim2.fromScale(1, 1)}
				Image={`rbxthumb://type=AvatarBust&id=${Players.LocalPlayer.UserId}&w=420&h=420`}
				ZIndex={4}
			>
				<uicorner CornerRadius={AVATAR_CORNER} />
			</imagelabel>
			<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} ZIndex={5}>
				<uicorner CornerRadius={AVATAR_CORNER} />
				<uistroke Color={rgb(206, 150, 255)} Thickness={2.5} />
			</frame>
		</frame>
	);
}

/** The highest reached rank, in a small pill as wide as its words. */
function TitleBadge(props: { text: string; x: number; y: number }) {
	return (
		<frame
			BackgroundColor3={rgb(92, 56, 20)}
			BackgroundTransparency={0.45}
			Position={new UDim2(0, props.x, 0, props.y)}
			Size={new UDim2(0, 0, 0, 34)}
			AutomaticSize={Enum.AutomaticSize.X}
			ZIndex={4}
		>
			<uicorner CornerRadius={RADIUS.round} />
			<uistroke Color={ORANGE} Thickness={1.5} Transparency={0.3} />
			<uipadding PaddingLeft={new UDim(0, 10)} PaddingRight={new UDim(0, 16)} />
			<uilistlayout
				FillDirection={Enum.FillDirection.Horizontal}
				VerticalAlignment={Enum.VerticalAlignment.Center}
				Padding={new UDim(0, 6)}
				SortOrder={Enum.SortOrder.LayoutOrder}
			/>
			<Glyph icon="🏅" size={new UDim2(0, 24, 0, 24)} textSize={19} zIndex={4} />
			<textlabel
				BackgroundTransparency={1}
				Size={new UDim2(0, 0, 1, 0)}
				AutomaticSize={Enum.AutomaticSize.X}
				Font={FONTS.display}
				Text={props.text}
				TextColor3={ORANGE}
				TextSize={21}
				LayoutOrder={2}
				ZIndex={4}
			>
				<uistroke Color={COLORS.outline} Thickness={1.4} />
			</textlabel>
		</frame>
	);
}

/** Name, title, level and the experience toward the next one (decision 088). */
function Identity(props: { view: PlayerView }) {
	const player = Players.LocalPlayer;
	const view = props.view;
	const level = levelOfXp(view.xp);
	const share = level.need !== undefined ? math.clamp(level.into / level.need, 0, 1) : 1;
	const progress = level.need !== undefined ? `⭐ ${level.into} / ${level.need}` : t("line.maxed");
	// The highest reached rank. Hiding the title over the head does not hide it here: this window is the player's own.
	const title = rankOf(statsOfProfile(view));
	// U+E000 is the verified badge in Roblox's fonts; shown only to players Roblox has really verified.
	const name = player.HasVerifiedBadge ? `${player.DisplayName} ${utf8.char(0xe000)}` : player.DisplayName;
	const x = MARGIN + HERO.height + 8;
	const width = SIZE.X - MARGIN - 24 - x;
	return (
		<>
			<Words text={name} x={x} y={HERO.y + 16} width={width} height={42} size={36} />
			{title !== undefined && <TitleBadge text={t(`title.${title.id}` as StringKey)} x={x} y={HERO.y + 62} />}
			<Words
				text={t("hud.level", { level: level.level })}
				x={x}
				y={HERO.y + 104}
				width={220}
				height={34}
				size={30}
				color={GOLD}
			/>
			<Words
				text={progress}
				x={x + width - 240}
				y={HERO.y + 110}
				width={240}
				height={24}
				size={19}
				color={rgb(222, 218, 255)}
				align={Enum.TextXAlignment.Right}
			/>
			<frame
				BackgroundColor3={rgb(10, 8, 32)}
				BackgroundTransparency={0.25}
				Position={new UDim2(0, x, 0, HERO.y + 142)}
				Size={new UDim2(0, width, 0, 18)}
				ZIndex={3}
			>
				<uicorner CornerRadius={RADIUS.round} />
				<uistroke Color={LINE} Thickness={1.5} Transparency={0.3} />
				<frame
					BackgroundColor3={COLORS.white}
					Position={new UDim2(0, 2, 0, 2)}
					Size={new UDim2(0, math.floor((width - 4) * share), 1, -4)}
					Visible={share > 0}
					ZIndex={3}
				>
					<uicorner CornerRadius={RADIUS.round} />
					<uigradient Rotation={90} Color={new ColorSequence(rgb(255, 224, 82), rgb(238, 160, 20))} />
				</frame>
			</frame>
		</>
	);
}

const STAT_PADDING = 11;
const STAT_PITCH = (LOWER_HEIGHT - STAT_PADDING * 2) / 6;

function Stats(props: { view: PlayerView }) {
	const view = props.view;
	const health = useHealth();
	const bonuses = computeBonuses(view.inventory, view.equipped);
	const weapon = equippedWeapon(view.combat);
	const weaponClass = WEAPON_CLASSES[weapon.class];
	// One plain hit with the held weapon: no combo, no blessings, and a roll of 1 can never be a critical hit.
	const damage = rollDamage(
		weapon,
		weaponClass,
		1,
		masteryLevel(view.combat.mastery[weapon.class] ?? 0),
		bonusesOf({}),
		1,
		temperOf(view.combat, weapon.id),
	).amount;
	const crit = weaponClass.critChance + (weapon.element === "crystal" ? CRYSTAL_CRIT_BONUS : 0);
	const speed = walkSpeedFor(view.gear.equipped.shoes, bonuses.speedBonus) / BASE_WALK_SPEED;
	const rows: ReadonlyArray<{ icon: string; label: StringKey; value: string }> = [
		{ icon: ART.health, label: "profile.health", value: `${math.ceil(health.max)}` },
		{ icon: "⚔️", label: "profile.damage", value: `${damage}` },
		{ icon: "⛏️", label: "profile.power", value: `${getPickaxe(view.gear.equipped.pickaxe).power}` },
		{ icon: ART.stars, label: "profile.crit", value: formatPercent(crit) },
		{ icon: ART.speed, label: "profile.speed", value: formatPercent(speed) },
		{ icon: ART.cashBag, label: "profile.sell", value: `x${string.format("%.2f", bonuses.sellMultiplier)}` },
	];
	return (
		<>
			<GlassCard x={MARGIN} y={LOWER_Y} width={STATS_WIDTH} height={LOWER_HEIGHT} />
			{rows.map((row, index) => (
				<frame
					key={row.label}
					BackgroundTransparency={1}
					Position={new UDim2(0, MARGIN, 0, LOWER_Y + STAT_PADDING + index * STAT_PITCH)}
					Size={new UDim2(0, STATS_WIDTH, 0, STAT_PITCH)}
					ZIndex={3}
				>
					<Picture icon={row.icon} x={18} y={6} size={36} />
					<Words text={t(row.label)} x={70} y={10} width={250} height={28} size={23} />
					<Words
						text={row.value}
						x={STATS_WIDTH - 142}
						y={10}
						width={118}
						height={28}
						size={24}
						color={rgb(255, 236, 190)}
						align={Enum.TextXAlignment.Right}
					/>
					{index < rows.size() - 1 && (
						<frame
							BackgroundColor3={LINE}
							BackgroundTransparency={0.72}
							BorderSizePixel={0}
							Position={new UDim2(0, 70, 1, -1)}
							Size={new UDim2(0, STATS_WIDTH - 94, 0, 1)}
							ZIndex={3}
						/>
					)}
				</frame>
			))}
		</>
	);
}

const BUTTON_CORNER = new UDim(0, 14);

/** The purple button of the mockup: a dark lip under it, a gold-to-violet border and light along the top. */
function TitlesButton(props: { onClick: () => void }) {
	const [scale, scaleMotion] = useMotion(1);
	const border = new ColorSequence([
		new ColorSequenceKeypoint(0, rgb(255, 226, 130)),
		new ColorSequenceKeypoint(0.35, rgb(206, 140, 255)),
		new ColorSequenceKeypoint(0.7, rgb(170, 100, 255)),
		new ColorSequenceKeypoint(1, rgb(255, 196, 84)),
	]);
	return (
		<frame
			BackgroundTransparency={1}
			Position={new UDim2(0, SIDE_X, 0, LOWER_Y + LOWER_HEIGHT - TITLES_HEIGHT - 4)}
			Size={new UDim2(0, SIDE_WIDTH, 0, TITLES_HEIGHT)}
			ZIndex={4}
		>
			<uiscale Scale={scale} />
			{/* A soft violet halo around the button. */}
			<frame
				AnchorPoint={new Vector2(0.5, 0.5)}
				Position={UDim2.fromScale(0.5, 0.5)}
				Size={new UDim2(1, 10, 1, 10)}
				BackgroundColor3={rgb(176, 96, 255)}
				BackgroundTransparency={0.76}
				BorderSizePixel={0}
				ZIndex={3}
			>
				<uicorner CornerRadius={new UDim(0, 18)} />
			</frame>
			<frame
				BackgroundColor3={rgb(46, 14, 104)}
				BorderSizePixel={0}
				Position={new UDim2(0, 0, 0, 4)}
				Size={UDim2.fromScale(1, 1)}
				ZIndex={3}
			>
				<uicorner CornerRadius={BUTTON_CORNER} />
			</frame>
			<textbutton
				AutoButtonColor={false}
				BackgroundColor3={COLORS.white}
				BorderSizePixel={0}
				Size={UDim2.fromScale(1, 1)}
				Text=""
				ZIndex={4}
				Event={{
					Activated: props.onClick,
					MouseEnter: () => scaleMotion.spring(1.03, { tension: 400, friction: 18 }),
					MouseLeave: () => scaleMotion.spring(1, { tension: 400, friction: 18 }),
					MouseButton1Down: () => scaleMotion.spring(0.97, { tension: 500, friction: 26 }),
					MouseButton1Up: () => scaleMotion.spring(1.03, { tension: 400, friction: 18 }),
				}}
			>
				<uicorner CornerRadius={BUTTON_CORNER} />
				<uigradient
					Rotation={90}
					Color={
						new ColorSequence([
							new ColorSequenceKeypoint(0, rgb(158, 82, 255)),
							new ColorSequenceKeypoint(0.55, rgb(116, 44, 216)),
							new ColorSequenceKeypoint(1, rgb(82, 24, 170)),
						])
					}
				/>
				{/* The border on its own frame: a UIGradient would also tint a sibling UIStroke. */}
				<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} ZIndex={4}>
					<uicorner CornerRadius={BUTTON_CORNER} />
					<uistroke Color={COLORS.white} Thickness={3}>
						<uigradient Rotation={25} Color={border} />
					</uistroke>
				</frame>
				<frame
					BackgroundColor3={COLORS.white}
					BorderSizePixel={0}
					Position={new UDim2(0, 8, 0, 5)}
					Size={new UDim2(1, -16, 0.4, 0)}
					ZIndex={4}
				>
					<uicorner CornerRadius={new UDim(0, 10)} />
					<uigradient
						Rotation={90}
						Transparency={
							new NumberSequence([
								new NumberSequenceKeypoint(0, 0.74),
								new NumberSequenceKeypoint(1, 0.98),
							])
						}
					/>
				</frame>
				<Picture icon="👑" x={36} y={8} size={46} />
				<Words
					text={t("menu.titles")}
					x={90}
					y={12}
					width={160}
					height={38}
					size={31}
					align={Enum.TextXAlignment.Center}
				/>
			</textbutton>
		</frame>
	);
}

/** One counter: a picture, what it counts and the number. Words only, nothing to tap. */
function Counter(props: { y: number; icon: string; label: string; value: string; rich?: boolean }) {
	const textX = SIDE_X + 92;
	const textWidth = SIDE_WIDTH - 104;
	return (
		<>
			<GlassCard x={SIDE_X} y={props.y} width={SIDE_WIDTH} height={COUNTER_HEIGHT} />
			<Picture icon={props.icon} x={SIDE_X + 16} y={props.y + 20} size={64} />
			<Words text={props.label} x={textX} y={props.y + 18} width={textWidth} height={28} size={22} />
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, textX, 0, props.y + 50)}
				Size={new UDim2(0, textWidth, 0, 36)}
				Font={FONTS.display}
				RichText={props.rich === true}
				Text={props.value}
				TextColor3={COLORS.white}
				TextSize={30}
				TextXAlignment={Enum.TextXAlignment.Left}
				ZIndex={4}
			>
				<uistroke Color={COLORS.outline} Thickness={1.6} />
			</textlabel>
		</>
	);
}

/** Achievements and collection counters, and the button to the titles. */
function Counters(props: { view: PlayerView; onTitles: () => void }) {
	const view = props.view;
	const stats = statsOfProfile(view);
	const unlocked = ACHIEVEMENTS.filter((def) => isUnlocked(def, stats)).size();
	const kinds = new Set<string>();
	view.inventory.forEach((entry) => kinds.add(entry.item));
	let total = 0;
	for (const [,] of pairs(ITEMS)) {
		total += 1;
	}
	return (
		<>
			<Counter
				y={LOWER_Y}
				icon={ART.trophy}
				label={t("profile.achievements")}
				value={`<font color="#FFCC40">${unlocked}</font> / ${ACHIEVEMENTS.size()}`}
				rich={true}
			/>
			<Counter
				y={LOWER_Y + COUNTER_HEIGHT + COUNTER_GAP}
				icon={ART.star}
				label={t("profile.collection")}
				value={formatPercent(total > 0 ? kinds.size() / total : 0)}
			/>
			<TitlesButton onClick={props.onTitles} />
		</>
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
			<Picture icon="👑" x={MARGIN} y={18} size={52} />
			<Words text={t("profile.title")} x={92} y={20} width={600} height={48} size={36} />
			<CloseSquare size={47} right={MARGIN} y={21} onClose={closePanel} />
			{view === undefined ? (
				<Words text={t("common.loading")} x={22} y={120} width={500} height={30} size={22} />
			) : (
				<>
					<GlassCard x={MARGIN} y={HERO.y} width={SIZE.X - MARGIN * 2} height={HERO.height} />
					<Avatar />
					<Identity view={view} />
					<Stats view={view} />
					<Counters view={view} onTitles={props.onTitles} />
				</>
			)}
		</MockupWindow>
	);
}
