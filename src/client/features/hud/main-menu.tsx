// The pieces of the main screen, after the developer's mockup (docs/concept/hud-main-menu.png): the level badge top
// left, the big menu buttons, the currency pills and square buttons top right, the profile card bottom left and the
// factory card bottom right. Sizes are the mockup's own pixels: it is drawn at the height our UI is designed for.
import { useMotion } from "@rbxts/pretty-react-hooks";
import React from "@rbxts/react";
import { Players } from "@rbxts/services";
import { ART } from "shared/config/icons";
import { LINE_MACHINES } from "shared/config/line";
import { bagTotal } from "shared/features/bag";
import { PlayerView } from "shared/features/profile";
import { levelOfXp, playerBagCapacity } from "shared/features/progress";
import { formatCompact, formatMoney } from "shared/lib/format";
import { useHealth } from "client/features/health";
import { t } from "client/lib/i18n";
import {
	AMETHYST,
	COLORS,
	Diamond,
	FONTS,
	GlassLayers,
	Glyph,
	MIN_TOUCH,
	ProgressBar,
	RADIUS,
	Ramp,
	STROKE,
	SlabFace,
	rampSequence,
} from "client/lib/ui-kit";

function rgb(r: number, g: number, b: number): Color3 {
	return Color3.fromRGB(r, g, b);
}

const AVATAR_IMAGE = () => `rbxthumb://type=AvatarHeadShot&id=${Players.LocalPlayer.UserId}&w=150&h=150`;

/** White display text with the dark outline every word on this screen has. */
function Words(props: {
	text: string;
	size: number;
	position?: UDim2;
	frame: UDim2;
	color?: Color3;
	align?: Enum.TextXAlignment;
	zIndex?: number;
}) {
	return (
		<textlabel
			BackgroundTransparency={1}
			Position={props.position}
			Size={props.frame}
			Font={FONTS.display}
			Text={props.text}
			TextSize={props.size}
			TextColor3={props.color ?? COLORS.white}
			TextXAlignment={props.align ?? Enum.TextXAlignment.Left}
			TextTruncate={Enum.TextTruncate.AtEnd}
			ZIndex={props.zIndex ?? 3}
		>
			<uistroke Color={COLORS.outline} Thickness={props.size >= 22 ? 2.5 : 1.8} />
		</textlabel>
	);
}

/** A rounded bar: dark track, gradient fill, optional text on it. */
function Bar(props: { share: number; ramp: Ramp; position: UDim2; size: UDim2; text?: string }) {
	const share = math.clamp(props.share, 0, 1);
	return (
		<frame
			BackgroundColor3={rgb(31, 19, 40)}
			BorderSizePixel={0}
			Position={props.position}
			Size={props.size}
			ZIndex={3}
		>
			<uicorner CornerRadius={RADIUS.round} />
			<uistroke Color={COLORS.outline} Thickness={STROKE.thick} />
			<frame
				BackgroundColor3={COLORS.white}
				BorderSizePixel={0}
				Size={new UDim2(share, 0, 1, 0)}
				Visible={share > 0}
				ZIndex={3}
			>
				<uicorner CornerRadius={RADIUS.round} />
				<uigradient Rotation={90} Color={rampSequence(props.ramp)} />
			</frame>
			{props.text !== undefined && (
				<Words
					text={props.text}
					size={13}
					frame={UDim2.fromScale(1, 1)}
					align={Enum.TextXAlignment.Center}
					zIndex={4}
				/>
			)}
		</frame>
	);
}

/** Pink to light, as in the HUD reference; plain red when low, so danger is unmistakable. */
const HEALTH_RAMP: Ramp = { top: rgb(255, 132, 214), mid: rgb(226, 70, 190), bottom: rgb(150, 52, 190) };
const LOW_HEALTH_RAMP: Ramp = { top: rgb(255, 110, 110), mid: rgb(232, 52, 60), bottom: rgb(176, 24, 36) };
const XP_RAMP: Ramp = { top: rgb(255, 224, 82), mid: rgb(246, 186, 34), bottom: rgb(200, 128, 14) };
const BAG_FILL = { from: rgb(170, 70, 230), to: rgb(120, 214, 255) };
const BAG_FULL_FILL = { from: rgb(220, 100, 24), to: rgb(255, 190, 90) };

// ---------------------------------------------------------------- top left: the profile card

const PROFILE_WIDTH = 292;
export const PROFILE_HEIGHT = 128;
const PROFILE_HEADER = 34;
const COMPACT_PROFILE_WIDTH = 230;
export const COMPACT_PROFILE_HEIGHT = 80;

/** A picture and a bar next to the avatar; `x` is where the picture starts. */
function StatBar(props: { icon: string; x: number; y: number; share: number; ramp: Ramp; text: string }) {
	return (
		<>
			<Glyph
				icon={props.icon}
				position={new UDim2(0, props.x, 0, props.y - 3)}
				size={new UDim2(0, 22, 0, 22)}
				textSize={17}
				zIndex={3}
			/>
			<Bar
				share={props.share}
				ramp={props.ramp}
				position={new UDim2(0, props.x + 28, 0, props.y)}
				size={new UDim2(1, -(props.x + 40), 0, 17)}
				text={props.text}
			/>
		</>
	);
}

/** Below this share of health the bar turns red. */
const LOW_HEALTH = 0.3;

/**
 * The one avatar of the main screen: name, level, health and the experience toward the next level (decision 088). The
 * bag has its own pill. Money is only in the pill at the top right. In a fight the card is hidden and the big health
 * bar shows instead. A tap opens the profile.
 */
export function ProfileCard(props: {
	view: PlayerView;
	compact: boolean;
	top: React.Binding<number>;
	onClick?: () => void;
}) {
	const view = props.view;
	const compact = props.compact;
	const health = useHealth();
	const healthShare = math.clamp(health.now / health.max, 0, 1);
	const level = levelOfXp(view.xp);
	// A compact card has no header: just the avatar, the name with the level, and the two bars.
	const avatar = compact ? 62 : 76;
	const barX = compact ? 78 : 94;
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundTransparency={1}
			Position={props.top.map((top) => new UDim2(0, compact ? 10 : 18, 0, top))}
			Size={
				compact
					? new UDim2(0, COMPACT_PROFILE_WIDTH, 0, COMPACT_PROFILE_HEIGHT)
					: new UDim2(0, PROFILE_WIDTH, 0, PROFILE_HEIGHT)
			}
			Text=""
			Event={{ Activated: () => props.onClick?.() }}
		>
			<SlabFace radius={RADIUS.large} />
			{!compact && (
				<Glyph
					icon="👑"
					position={new UDim2(0, 8, 0, 6)}
					size={new UDim2(0, 24, 0, 24)}
					textSize={18}
					zIndex={2}
				/>
			)}
			{!compact && (
				<Words
					text={t("profile.title")}
					size={17}
					position={new UDim2(0, 38, 0, 4)}
					frame={new UDim2(1, -118, 0, 28)}
					zIndex={2}
				/>
			)}
			<Words
				text={t("hud.level", { level: level.level })}
				size={compact ? 15 : 17}
				position={new UDim2(1, -82, 0, 4)}
				frame={new UDim2(0, 72, 0, compact ? 22 : 28)}
				color={Color3.fromRGB(255, 204, 64)}
				align={Enum.TextXAlignment.Right}
				zIndex={2}
			/>
			<imagelabel
				BackgroundColor3={rgb(129, 74, 170)}
				Position={new UDim2(0, compact ? 9 : 10, 0, compact ? 9 : PROFILE_HEADER + 6)}
				Size={new UDim2(0, avatar, 0, avatar)}
				Image={AVATAR_IMAGE()}
				ZIndex={2}
			>
				<uicorner CornerRadius={RADIUS.medium} />
				<uistroke Color={rgb(186, 120, 255)} Thickness={2} />
			</imagelabel>
			<Words
				text={Players.LocalPlayer.DisplayName}
				size={compact ? 15 : 17}
				position={new UDim2(0, compact ? barX + 2 : 96, 0, compact ? 4 : PROFILE_HEADER + 4)}
				frame={new UDim2(1, compact ? -(barX + 72) : -106, 0, compact ? 22 : 24)}
			/>
			<StatBar
				icon="❤️"
				x={barX}
				y={compact ? 31 : PROFILE_HEADER + 36}
				share={healthShare}
				ramp={healthShare > LOW_HEALTH ? HEALTH_RAMP : LOW_HEALTH_RAMP}
				text={`${health.now} / ${math.ceil(health.max)}`}
			/>
			<StatBar
				icon="⭐"
				x={barX}
				y={compact ? 55 : PROFILE_HEADER + 62}
				share={level.need !== undefined ? level.into / level.need : 1}
				ramp={XP_RAMP}
				text={level.need !== undefined ? `${level.into} / ${level.need}` : t("line.maxed")}
			/>
		</textbutton>
	);
}

// ---------------------------------------------------------------- the bag, in its own glass pill

/** How full the bag is. Words and a bar only: nothing to tap. The HUD says where it stands. */
export function BagCard(props: { view: PlayerView; position: UDim2; width: number; height: number }) {
	const view = props.view;
	const used = bagTotal(view.bag);
	const capacity = playerBagCapacity(view);
	const full = used >= capacity;
	const icon = props.height - 12;
	return (
		<frame
			AnchorPoint={new Vector2(props.position.X.Scale, 1)}
			BackgroundTransparency={1}
			Position={props.position}
			Size={new UDim2(0, props.width, 0, props.height)}
		>
			<GlassLayers radius={RADIUS.large} tone={full ? "gold" : "violet"} rim={full ? 0 : 0.2} lift={3} />
			<Glyph
				icon="🎒"
				position={new UDim2(0, 8, 0, 6)}
				size={new UDim2(0, icon, 0, icon)}
				textSize={icon - 6}
				zIndex={3}
			/>
			<frame
				BackgroundTransparency={1}
				Position={new UDim2(0, icon + 16, 0.5, -9)}
				Size={new UDim2(1, -(icon + 26), 0, 18)}
				ZIndex={3}
			>
				<ProgressBar
					progress={capacity > 0 ? used / capacity : 0}
					color={full ? BAG_FULL_FILL.from : BAG_FILL.from}
					colorTo={full ? BAG_FULL_FILL.to : BAG_FILL.to}
					text={full ? t("hud.bagFull") : `${used} / ${capacity}`}
					height={18}
				/>
			</frame>
		</frame>
	);
}

// ---------------------------------------------------------------- left: the menu buttons

export interface NavButtonProps {
	readonly icon: string;
	readonly label: string;
	readonly width: number;
	readonly height: number;
	readonly textSize: number;
	readonly onClick: () => void;
	readonly order: number;
}

/** From this height a button is a tile, picture above the word; lower ones are slim rows with the picture beside. */
const TILE_HEIGHT = 70;

export function NavButton(props: NavButtonProps) {
	const [scale, scaleMotion] = useMotion(1);
	const tile = props.height >= TILE_HEIGHT;
	const icon = tile ? props.height - 34 : props.height - 14;
	const textLeft = 10 + icon + 9;
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundTransparency={1}
			Size={new UDim2(0, props.width, 0, props.height)}
			LayoutOrder={props.order}
			Text=""
			Event={{
				Activated: props.onClick,
				MouseEnter: () => scaleMotion.spring(1.04, { tension: 400, friction: 18 }),
				MouseLeave: () => scaleMotion.spring(1, { tension: 400, friction: 18 }),
				MouseButton1Down: () => scaleMotion.spring(0.96, { tension: 500, friction: 26 }),
				MouseButton1Up: () => scaleMotion.spring(1.04, { tension: 400, friction: 18 }),
			}}
		>
			<uiscale Scale={scale} />
			<SlabFace radius={RADIUS.large} />
			<Glyph
				icon={props.icon}
				position={tile ? new UDim2(0.5, -icon / 2, 0, 6) : new UDim2(0, 10, 0, 7)}
				size={new UDim2(0, icon, 0, icon)}
				textSize={icon - 6}
				textColor={COLORS.white}
				zIndex={3}
			/>
			<Words
				text={props.label}
				size={props.textSize}
				position={tile ? new UDim2(0, 4, 1, -28) : new UDim2(0, textLeft, 0, 0)}
				frame={tile ? new UDim2(1, -8, 0, 24) : new UDim2(1, -(textLeft + 6), 1, 0)}
				align={tile ? Enum.TextXAlignment.Center : undefined}
			/>
		</textbutton>
	);
}

// ---------------------------------------------------------------- top right: currency pills and square buttons

export const TOP_BAR_HEIGHT = 48;

export function CurrencyPill(props: {
	icon: string;
	value: number;
	money?: boolean;
	width: number;
	order: number;
	onPlus?: () => void;
}) {
	const text = props.money === true ? formatMoney(props.value) : formatCompact(props.value);
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(0, props.width, 0, 40)} LayoutOrder={props.order}>
			<SlabFace radius={RADIUS.round} />
			<Glyph
				icon={props.icon}
				position={new UDim2(0, 0, 0, -1)}
				size={new UDim2(0, 44, 0, 42)}
				textSize={28}
				zIndex={2}
			/>
			<Words
				text={text}
				size={21}
				position={new UDim2(0, 46, 0, 0)}
				frame={new UDim2(1, -(46 + 34), 1, 0)}
				align={Enum.TextXAlignment.Center}
			/>
			{props.onPlus !== undefined && (
				<textbutton
					AnchorPoint={new Vector2(1, 0.5)}
					Position={new UDim2(1, 4, 0.5, 0)}
					Size={new UDim2(0, MIN_TOUCH, 0, MIN_TOUCH)}
					BackgroundTransparency={1}
					Text=""
					ZIndex={4}
					Event={{ Activated: props.onPlus }}
				>
					<Words
						text="+"
						size={34}
						frame={UDim2.fromScale(1, 1)}
						color={COLORS.gold}
						align={Enum.TextXAlignment.Center}
						zIndex={5}
					/>
				</textbutton>
			)}
		</frame>
	);
}

export function SquareButton(props: {
	icon: string;
	order: number;
	badge?: boolean;
	/** Draws the three bars of a menu instead of an icon: the font showed an empty box for the menu sign. */
	bars?: boolean;
	onClick: () => void;
}) {
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundTransparency={1}
			Size={new UDim2(0, TOP_BAR_HEIGHT, 0, TOP_BAR_HEIGHT)}
			LayoutOrder={props.order}
			Text=""
			Event={{ Activated: props.onClick }}
		>
			<SlabFace radius={RADIUS.large} />
			<Glyph
				icon={props.icon}
				position={new UDim2(0, 5, 0, 5)}
				size={new UDim2(1, -10, 1, -10)}
				textSize={28}
				textColor={COLORS.white}
				zIndex={2}
			/>
			{props.bars === true &&
				[14, 22, 30].map((y) => (
					<frame
						key={`line_${y}`}
						AnchorPoint={new Vector2(0.5, 0)}
						Position={new UDim2(0.5, 0, 0, y)}
						Size={new UDim2(0, 26, 0, 4)}
						BackgroundColor3={COLORS.white}
						BorderSizePixel={0}
						ZIndex={3}
					>
						<uicorner CornerRadius={RADIUS.round} />
					</frame>
				))}
			{props.badge === true && (
				<textlabel
					AnchorPoint={new Vector2(0.5, 0.5)}
					Position={new UDim2(1, -3, 0, 3)}
					Size={new UDim2(0, 20, 0, 20)}
					BackgroundColor3={rgb(232, 38, 56)}
					Font={FONTS.display}
					Text="!"
					TextSize={15}
					TextColor3={COLORS.white}
					ZIndex={4}
				>
					<uicorner CornerRadius={RADIUS.round} />
					<uistroke Color={COLORS.white} Thickness={1.5} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
				</textlabel>
			)}
		</textbutton>
	);
}

// ---------------------------------------------------------------- bottom corners: small cards

const CARD_HEADER = 34;

/** A small window with a title and a red close square, as the two cards at the bottom of the mockup. */
function MiniWindow(
	props: React.PropsWithChildren<{
		icon: string;
		title: string;
		corner: "left" | "right";
		width: number;
		height: number;
		onClose: () => void;
		onClick?: () => void;
	}>,
) {
	const right = props.corner === "right";
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundTransparency={1}
			AnchorPoint={new Vector2(right ? 1 : 0, 1)}
			Position={new UDim2(right ? 1 : 0, right ? -16 : 16, 1, -12)}
			Size={new UDim2(0, props.width, 0, props.height)}
			Text=""
			Event={{ Activated: () => props.onClick?.() }}
		>
			<GlassLayers radius={RADIUS.large} rim={0.2} lift={3} />
			<Diamond x={props.width / 2} y={0} size={9} />
			<Glyph
				icon={props.icon}
				position={new UDim2(0, 8, 0, 6)}
				size={new UDim2(0, 24, 0, 24)}
				textSize={18}
				zIndex={2}
			/>
			<Words
				text={props.title}
				size={17}
				position={new UDim2(0, 38, 0, 4)}
				frame={new UDim2(1, -76, 0, 28)}
				zIndex={2}
			/>
			<textbutton
				AnchorPoint={new Vector2(1, 0)}
				Position={new UDim2(1, 0, 0, -2)}
				Size={new UDim2(0, 38, 0, 38)}
				BackgroundTransparency={1}
				Text=""
				ZIndex={4}
				Event={{ Activated: props.onClose }}
			>
				<textlabel
					AnchorPoint={new Vector2(0.5, 0.5)}
					Position={UDim2.fromScale(0.5, 0.5)}
					Size={new UDim2(0, 22, 0, 22)}
					BackgroundColor3={rgb(222, 38, 62)}
					Font={FONTS.display}
					Text=""
					TextSize={15}
					TextColor3={COLORS.white}
					ZIndex={5}
				>
					<uicorner CornerRadius={RADIUS.small} />
					<uistroke Color={COLORS.outline} Thickness={1.5} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
					{[45, -45].map((angle) => (
						<frame
							key={`bar_${angle}`}
							AnchorPoint={new Vector2(0.5, 0.5)}
							Position={UDim2.fromScale(0.5, 0.5)}
							Size={new UDim2(0.64, 0, 0, 3)}
							Rotation={angle}
							BackgroundColor3={COLORS.white}
							BorderSizePixel={0}
							ZIndex={6}
						/>
					))}
				</textlabel>
			</textbutton>
			{props.children}
		</textbutton>
	);
}

/** What is left of a closed card: a square button in the same corner that brings it back. */
export function CardOpener(props: { icon: string; corner: "left" | "right"; onClick: () => void }) {
	const right = props.corner === "right";
	return (
		<frame
			AnchorPoint={new Vector2(right ? 1 : 0, 1)}
			Position={new UDim2(right ? 1 : 0, right ? -16 : 16, 1, -12)}
			Size={new UDim2(0, TOP_BAR_HEIGHT, 0, TOP_BAR_HEIGHT)}
			BackgroundTransparency={1}
		>
			<SquareButton icon={props.icon} order={0} onClick={props.onClick} />
		</frame>
	);
}

export const FACTORY_WIDTH = 256;
export const FACTORY_HEIGHT = 98;
const FACTORY_TILE = 48;
const FACTORY_SHOWN = 4;

/** A machine's socket: a built one is lit glass, a locked one a dark hollow with a lock. */
function FactorySlot(props: { built: boolean; x: number }) {
	return (
		<frame
			BackgroundTransparency={1}
			Position={new UDim2(0, props.x, 0, CARD_HEADER + 8)}
			Size={new UDim2(0, FACTORY_TILE, 0, FACTORY_TILE)}
			ZIndex={2}
		>
			<GlassLayers
				radius={RADIUS.medium}
				top={props.built ? rgb(179, 126, 220) : AMETHYST.boardBottom}
				bottom={props.built ? rgb(87, 57, 110) : AMETHYST.boardTop}
				rim={props.built ? 0 : 0.55}
				lift={props.built ? 3 : 0}
			/>
			<Glyph
				icon={props.built ? "🏭" : "🔒"}
				position={UDim2.fromScale(0.14, 0.14)}
				size={UDim2.fromScale(0.72, 0.72)}
				textSize={30}
				zIndex={2}
			/>
		</frame>
	);
}

/** The next few machines of the line: built ones bright, the rest locked. A tap opens the factory window. */
export function FactoryCard(props: { view: PlayerView; onClose: () => void; onClick?: () => void }) {
	const built = props.view.line.machines.size();
	// A window of four around the next machine to build.
	const first = math.clamp(built - (FACTORY_SHOWN - 2), 0, math.max(0, LINE_MACHINES.size() - FACTORY_SHOWN));
	const slots: number[] = [];
	for (let index = 0; index < FACTORY_SHOWN; index++) {
		slots.push(first + index);
	}
	return (
		<MiniWindow
			icon={ART.house}
			title={`${t("hud.factory")}  ${built}/${LINE_MACHINES.size()}`}
			corner="right"
			width={FACTORY_WIDTH}
			height={FACTORY_HEIGHT}
			onClose={props.onClose}
			onClick={props.onClick}
		>
			{slots.map((machine, index) => (
				<FactorySlot key={`factory_${index}`} built={machine < built} x={12 + index * (FACTORY_TILE + 14)} />
			))}
		</MiniWindow>
	);
}
