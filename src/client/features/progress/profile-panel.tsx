// The player profile, laid out in the pixels of its mockup (docs/concept/profile.png, a 782x586 window). Read-only:
// every number comes from the player's own view. The mockup's "Defense" and "Top 1%" do not exist in the game: the
// sell bonus takes the first one's row, and the purple button opens the titles.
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
import { ACHIEVEMENTS, isUnlocked, rankOf, rebirthPrice, statsOfProfile } from "shared/features/progress";
import { PlayerView } from "shared/features/profile";
import { formatMoney, formatPercent } from "shared/lib/format";
import { useHealth } from "client/features/health";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { closePanel } from "client/lib/panels";
import { COLORS, CloseSquare, FONTS, Glyph, MockupWindow, RADIUS, useFromScreen, windowRoom } from "client/lib/ui-kit";

const SIZE = new Vector2(782, 586);
/** The window never covers the whole screen. */
const MAX_SCALE = 0.92;
const ROOM_SHARE = 0.96;
const BASE_WALK_SPEED = 16;

function rgb(r: number, g: number, b: number): Color3 {
	return Color3.fromRGB(r, g, b);
}

const GOLD = rgb(255, 204, 64);
const ORANGE = rgb(252, 168, 72);
const LINE = rgb(58, 52, 128);
const BOX = rgb(24, 20, 66);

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

/** A rounded box with a thin violet line, used by the counters on the right. */
function Box(props: { x: number; y: number; width: number; height: number }) {
	return (
		<frame
			BackgroundColor3={BOX}
			BackgroundTransparency={0.15}
			Position={new UDim2(0, props.x, 0, props.y)}
			Size={new UDim2(0, props.width, 0, props.height)}
			ZIndex={3}
		>
			<uicorner CornerRadius={RADIUS.xlarge} />
			<uistroke Color={LINE} Thickness={1.5} />
		</frame>
	);
}

function Avatar() {
	return (
		<frame
			BackgroundColor3={COLORS.white}
			Position={new UDim2(0, 22, 0, 94)}
			Size={new UDim2(0, 196, 0, 194)}
			ZIndex={3}
		>
			<uicorner CornerRadius={RADIUS.xlarge} />
			<uigradient Rotation={90} Color={new ColorSequence(rgb(150, 64, 240), rgb(52, 22, 120))} />
			<uistroke Color={rgb(188, 118, 255)} Thickness={3} />
			{/* rbxthumb:// loads the avatar picture without a yielding call. */}
			<imagelabel
				BackgroundTransparency={1}
				Size={UDim2.fromScale(1, 1)}
				Image={`rbxthumb://type=AvatarBust&id=${Players.LocalPlayer.UserId}&w=420&h=420`}
				ZIndex={4}
			>
				<uicorner CornerRadius={RADIUS.xlarge} />
			</imagelabel>
		</frame>
	);
}

/** Name, title, level and the money collected toward the next rebirth. */
function Identity(props: { view: PlayerView }) {
	const player = Players.LocalPlayer;
	const view = props.view;
	const price = rebirthPrice(view.rebirths);
	const share = price !== undefined && price > 0 ? math.clamp(view.money / price, 0, 1) : 1;
	const progress =
		price !== undefined ? `${formatMoney(math.min(view.money, price))} / ${formatMoney(price)}` : t("line.maxed");
	// The highest reached rank. Hiding the title over the head does not hide it here: this window is the player's own.
	const title = rankOf(statsOfProfile(view));
	// U+E000 is the verified badge in Roblox's fonts; shown only to players Roblox has really verified.
	const name = player.HasVerifiedBadge ? `${player.DisplayName} ${utf8.char(0xe000)}` : player.DisplayName;
	return (
		<>
			<Words text={name} x={250} y={102} width={490} height={44} size={36} />
			{title !== undefined && (
				<>
					<Picture icon="🏅" x={248} y={152} size={32} />
					<Words
						text={t(`title.${title.id}` as StringKey)}
						x={286}
						y={154}
						width={450}
						height={28}
						size={23}
						color={ORANGE}
					/>
				</>
			)}
			<Words
				text={t("hud.level", { level: view.rebirths + 1 })}
				x={250}
				y={194}
				width={300}
				height={46}
				size={40}
				color={GOLD}
			/>
			<frame
				BackgroundColor3={rgb(14, 12, 42)}
				Position={new UDim2(0, 250, 0, 247)}
				Size={new UDim2(0, 488, 0, 33)}
				ZIndex={3}
			>
				<uicorner CornerRadius={RADIUS.round} />
				<uistroke Color={LINE} Thickness={1.5} />
				{/* The fill stops before the numbers, which sit at the right end of the bar. */}
				<frame
					BackgroundColor3={COLORS.white}
					Position={new UDim2(0, 2, 0, 2)}
					Size={new UDim2(0, math.floor(296 * share), 1, -4)}
					Visible={share > 0}
					ZIndex={3}
				>
					<uicorner CornerRadius={RADIUS.round} />
					<uigradient Rotation={90} Color={new ColorSequence(rgb(255, 224, 82), rgb(238, 160, 20))} />
				</frame>
				<Words
					text={progress}
					x={302}
					y={4}
					width={176}
					height={25}
					size={19}
					align={Enum.TextXAlignment.Right}
				/>
			</frame>
		</>
	);
}

const STAT_TOP = 329;
const STAT_PITCH = 43;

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
			{rows.map((row, index) => {
				const y = STAT_TOP + index * STAT_PITCH - 21;
				return (
					<frame
						key={row.label}
						BackgroundTransparency={1}
						Position={new UDim2(0, 0, 0, y)}
						Size={new UDim2(0, 420, 0, STAT_PITCH)}
						ZIndex={3}
					>
						<Picture icon={row.icon} x={26} y={2} size={40} />
						<Words text={t(row.label)} x={89} y={7} width={220} height={29} size={25} />
						<Words
							text={row.value}
							x={290}
							y={7}
							width={104}
							height={29}
							size={25}
							align={Enum.TextXAlignment.Right}
						/>
						{index < rows.size() - 1 && (
							<frame
								BackgroundColor3={LINE}
								BorderSizePixel={0}
								Position={new UDim2(0, 86, 1, -1)}
								Size={new UDim2(0, 312, 0, 1)}
								ZIndex={3}
							/>
						)}
					</frame>
				);
			})}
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
			Position={new UDim2(0, 460, 0, 503)}
			Size={new UDim2(0, 268, 0, 62)}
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
				<Picture icon="👑" x={34} y={8} size={46} />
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
			<Box x={434} y={303} width={320} height={272} />
			<Box x={446} y={312} width={296} height={86} />
			<Picture icon={ART.trophy} x={458} y={320} size={70} />
			<Words
				text={t("profile.achievements")}
				x={542}
				y={324}
				width={192}
				height={30}
				size={25}
				align={Enum.TextXAlignment.Center}
			/>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 542, 0, 357)}
				Size={new UDim2(0, 192, 0, 30)}
				Font={FONTS.display}
				RichText={true}
				Text={`<font color="#FFCC40">${unlocked}</font> / ${ACHIEVEMENTS.size()}`}
				TextColor3={COLORS.white}
				TextSize={25}
				ZIndex={4}
			/>
			<Box x={446} y={408} width={296} height={86} />
			<Picture icon={ART.star} x={458} y={416} size={70} />
			<Words
				text={t("profile.collection")}
				x={542}
				y={420}
				width={192}
				height={30}
				size={25}
				align={Enum.TextXAlignment.Center}
			/>
			<Words
				text={formatPercent(total > 0 ? kinds.size() / total : 0)}
				x={542}
				y={453}
				width={192}
				height={30}
				size={25}
				align={Enum.TextXAlignment.Center}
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
			<Picture icon="👑" x={22} y={16} size={56} />
			<Words text={t("profile.title")} x={95} y={18} width={580} height={50} size={38} />
			<CloseSquare size={47} right={18} y={20} onClose={closePanel} />
			{view === undefined ? (
				<Words text={t("common.loading")} x={22} y={120} width={500} height={30} size={22} />
			) : (
				<>
					<Avatar />
					<Identity view={view} />
					<Stats view={view} />
					<Counters view={view} onTitles={props.onTitles} />
				</>
			)}
		</MockupWindow>
	);
}
