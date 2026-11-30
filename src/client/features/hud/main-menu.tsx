// The pieces of the main screen, after the developer's mockup (docs/concept/hud-main-menu.png): the level badge top
// left, five big menu buttons, the currency pills and square buttons top right, the profile card bottom left and the
// factory card bottom right. Sizes are the mockup's own pixels: it is drawn at the height our UI is designed for.
import { useMotion } from "@rbxts/pretty-react-hooks";
import React from "@rbxts/react";
import { Players } from "@rbxts/services";
import { ART } from "shared/config/icons";
import { LINE_MACHINES } from "shared/config/line";
import { bagCapacity, bagTotal } from "shared/features/bag";
import { baseEffects } from "shared/features/base";
import { PlayerView } from "shared/features/profile";
import { rebirthPrice } from "shared/features/progress";
import { formatCompact, formatMoney } from "shared/lib/format";
import { useHealth } from "client/features/health";
import { t } from "client/lib/i18n";
import {
	ArtTile,
	COLORS,
	FONTS,
	Gloss,
	Glyph,
	MIN_TOUCH,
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
			BackgroundColor3={rgb(16, 12, 40)}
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

const XP_RAMP: Ramp = { top: rgb(255, 232, 110), mid: rgb(250, 190, 30), bottom: rgb(226, 140, 10) };
const HEALTH_RAMP: Ramp = { top: rgb(255, 110, 110), mid: rgb(232, 52, 60), bottom: rgb(176, 24, 36) };
const BAG_RAMP: Ramp = { top: rgb(120, 214, 255), mid: rgb(56, 160, 240), bottom: rgb(28, 108, 200) };
const BAG_FULL_RAMP: Ramp = { top: rgb(255, 180, 90), mid: rgb(244, 124, 36), bottom: rgb(190, 78, 14) };

// ---------------------------------------------------------------- top left: avatar, level, progress to rebirth

export const LEVEL_BADGE_HEIGHT = 96;

/** The "level" is the rebirth count plus one; the bar is the money collected toward the next rebirth. */
export function LevelBadge(props: { view: PlayerView; onClick?: () => void }) {
	const price = rebirthPrice(props.view.rebirths);
	const share = price !== undefined && price > 0 ? props.view.money / price : 1;
	const progress =
		price !== undefined
			? `${formatMoney(math.min(props.view.money, price))} / ${formatMoney(price)}`
			: t("line.maxed");
	return (
		<textbutton
			BackgroundTransparency={1}
			Position={new UDim2(0, 20, 0, 6)}
			Size={new UDim2(0, 330, 0, LEVEL_BADGE_HEIGHT)}
			Text=""
			Event={{ Activated: () => props.onClick?.() }}
		>
			{/* The bar and the pill start under the avatar, which is drawn over their left ends. */}
			<frame
				BackgroundColor3={COLORS.white}
				Position={new UDim2(0, 76, 0, 12)}
				Size={new UDim2(0, 150, 0, 38)}
				ZIndex={1}
			>
				<uicorner CornerRadius={RADIUS.round} />
				<uigradient Rotation={90} Color={new ColorSequence(rgb(46, 92, 200), rgb(28, 54, 128))} />
				<uistroke Color={COLORS.outline} Thickness={STROKE.thick} />
			</frame>
			<Glyph
				icon="👑"
				position={new UDim2(0, 100, 0, 14)}
				size={new UDim2(0, 34, 0, 34)}
				textSize={26}
				zIndex={2}
			/>
			<Words
				text={t("hud.level", { level: props.view.rebirths + 1 })}
				size={22}
				position={new UDim2(0, 140, 0, 12)}
				frame={new UDim2(0, 82, 0, 38)}
				zIndex={2}
			/>
			<Bar
				share={share}
				ramp={XP_RAMP}
				position={new UDim2(0, 80, 0, 58)}
				size={new UDim2(0, 240, 0, 22)}
				text={progress}
			/>
			<frame
				BackgroundColor3={COLORS.white}
				Position={new UDim2(0, 0, 0, 0)}
				Size={new UDim2(0, 94, 0, 94)}
				ZIndex={5}
			>
				<uicorner CornerRadius={RADIUS.round} />
				<uigradient Rotation={90} Color={new ColorSequence(rgb(255, 214, 80), rgb(214, 120, 16))} />
				<uistroke Color={COLORS.outline} Thickness={STROKE.thick} />
				<imagelabel
					AnchorPoint={new Vector2(0.5, 0.5)}
					Position={UDim2.fromScale(0.5, 0.5)}
					Size={new UDim2(1, -10, 1, -10)}
					BackgroundColor3={rgb(150, 92, 30)}
					Image={AVATAR_IMAGE()}
					ZIndex={6}
				>
					<uicorner CornerRadius={RADIUS.round} />
				</imagelabel>
			</frame>
		</textbutton>
	);
}

// ---------------------------------------------------------------- left: the five big buttons

export type PillTone = "play" | "settings" | "shop" | "quests" | "collection";

interface PillLook {
	readonly ramp: Ramp;
	/** The light line just inside the dark outline: the glowing border of the mockup. */
	readonly rim: Color3;
}

const PILL_LOOKS: { readonly [K in PillTone]: PillLook } = {
	play: { ramp: { top: rgb(96, 232, 60), mid: rgb(44, 190, 34), bottom: rgb(20, 132, 24) }, rim: rgb(170, 255, 130) },
	settings: {
		ramp: { top: rgb(52, 92, 180), mid: rgb(36, 64, 138), bottom: rgb(26, 44, 100) },
		rim: rgb(100, 150, 240),
	},
	shop: {
		ramp: { top: rgb(140, 62, 232), mid: rgb(108, 38, 196), bottom: rgb(78, 24, 148) },
		rim: rgb(190, 124, 255),
	},
	quests: {
		ramp: { top: rgb(216, 118, 40), mid: rgb(176, 86, 28), bottom: rgb(128, 58, 18) },
		rim: rgb(255, 168, 80),
	},
	collection: {
		ramp: { top: rgb(206, 112, 30), mid: rgb(168, 84, 20), bottom: rgb(122, 56, 12) },
		rim: rgb(250, 162, 66),
	},
};

export interface PillProps {
	readonly tone: PillTone;
	readonly icon: string;
	readonly label: string;
	readonly width: number;
	readonly height: number;
	readonly textSize: number;
	readonly onClick: () => void;
	readonly order: number;
}

export function BigPill(props: PillProps) {
	const look = PILL_LOOKS[props.tone];
	const [scale, scaleMotion] = useMotion(1);
	const icon = props.height - 18;
	const compact = props.height < 50;
	const iconLeft = compact ? 7 : 16;
	const textLeft = iconLeft + icon + (compact ? 6 : 14);
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(0, props.width, 0, props.height)} LayoutOrder={props.order}>
			<uiscale Scale={scale} />
			<frame
				BackgroundColor3={COLORS.outline}
				BorderSizePixel={0}
				Position={new UDim2(0, 0, 0, 4)}
				Size={UDim2.fromScale(1, 1)}
			>
				<uicorner CornerRadius={RADIUS.xlarge} />
			</frame>
			<textbutton
				AutoButtonColor={false}
				BackgroundColor3={COLORS.white}
				BorderSizePixel={0}
				Size={UDim2.fromScale(1, 1)}
				Text=""
				Event={{
					Activated: props.onClick,
					MouseEnter: () => scaleMotion.spring(1.04, { tension: 400, friction: 18 }),
					MouseLeave: () => scaleMotion.spring(1, { tension: 400, friction: 18 }),
					MouseButton1Down: () => scaleMotion.spring(0.96, { tension: 500, friction: 26 }),
					MouseButton1Up: () => scaleMotion.spring(1.04, { tension: 400, friction: 18 }),
				}}
			>
				<uicorner CornerRadius={RADIUS.xlarge} />
				<uigradient Rotation={90} Color={rampSequence(look.ramp)} />
				<uistroke Color={COLORS.outline} Thickness={3} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
				<Gloss zIndex={2} />
				<frame
					BackgroundTransparency={1}
					Position={new UDim2(0, 3, 0, 3)}
					Size={new UDim2(1, -6, 1, -6)}
					ZIndex={2}
				>
					<uicorner CornerRadius={RADIUS.xlarge} />
					<uistroke Color={look.rim} Thickness={2} Transparency={0.15} />
				</frame>
				<Glyph
					icon={props.icon}
					position={new UDim2(0, iconLeft, 0, 9)}
					size={new UDim2(0, icon, 0, icon)}
					textSize={icon - 6}
					textColor={COLORS.white}
					zIndex={3}
				/>
				<Words
					text={props.label}
					size={props.textSize}
					position={new UDim2(0, textLeft, 0, 0)}
					frame={new UDim2(1, -(textLeft + (compact ? 4 : 8)), 1, 0)}
				/>
			</textbutton>
		</frame>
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
			<SlabFace radius={RADIUS.round} glow={false} transparency={0.05} />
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

export function SquareButton(props: { icon: string; order: number; badge?: boolean; onClick: () => void }) {
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundTransparency={1}
			Size={new UDim2(0, TOP_BAR_HEIGHT, 0, TOP_BAR_HEIGHT)}
			LayoutOrder={props.order}
			Text=""
			Event={{ Activated: props.onClick }}
		>
			<SlabFace radius={RADIUS.large} glow={false} transparency={0.05} />
			<Glyph
				icon={props.icon}
				position={new UDim2(0, 5, 0, 5)}
				size={new UDim2(1, -10, 1, -10)}
				textSize={28}
				textColor={COLORS.white}
				zIndex={2}
			/>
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
			<SlabFace radius={RADIUS.large} transparency={0.08} />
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
					Text="✕"
					TextSize={15}
					TextColor3={COLORS.white}
					ZIndex={5}
				>
					<uicorner CornerRadius={RADIUS.small} />
					<uistroke Color={COLORS.outline} Thickness={1.5} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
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

const PROFILE_WIDTH = 290;
export const PROFILE_HEIGHT = 128;

function StatBar(props: { icon: string; y: number; share: number; ramp: Ramp; text: string }) {
	return (
		<>
			<Glyph
				icon={props.icon}
				position={new UDim2(0, 94, 0, props.y - 3)}
				size={new UDim2(0, 22, 0, 22)}
				textSize={17}
				zIndex={3}
			/>
			<Bar
				share={props.share}
				ramp={props.ramp}
				position={new UDim2(0, 122, 0, props.y)}
				size={new UDim2(1, -134, 0, 16)}
				text={props.text}
			/>
		</>
	);
}

/** Avatar, name, health and the bag: the mockup's second bar was a shield, the game has no such thing. */
export function ProfileCard(props: { view: PlayerView; onClose: () => void; onClick?: () => void }) {
	const health = useHealth();
	const used = bagTotal(props.view.bag);
	const capacity = bagCapacity(props.view.gear.equipped.bag, baseEffects(props.view.base).bagBonus);
	const full = used >= capacity;
	return (
		<MiniWindow
			icon="👑"
			title={t("profile.title")}
			corner="left"
			width={PROFILE_WIDTH}
			height={PROFILE_HEIGHT}
			onClose={props.onClose}
			onClick={props.onClick}
		>
			<imagelabel
				BackgroundColor3={rgb(92, 44, 170)}
				Position={new UDim2(0, 10, 0, CARD_HEADER + 6)}
				Size={new UDim2(0, 76, 0, 76)}
				Image={AVATAR_IMAGE()}
				ZIndex={2}
			>
				<uicorner CornerRadius={RADIUS.medium} />
				<uistroke Color={rgb(186, 120, 255)} Thickness={2} />
			</imagelabel>
			<Words
				text={Players.LocalPlayer.DisplayName}
				size={17}
				position={new UDim2(0, 96, 0, CARD_HEADER + 4)}
				frame={new UDim2(1, -106, 0, 24)}
			/>
			<StatBar
				icon="❤️"
				y={CARD_HEADER + 36}
				share={health.now / health.max}
				ramp={HEALTH_RAMP}
				text={`${health.now} / ${math.ceil(health.max)}`}
			/>
			<StatBar
				icon="🎒"
				y={CARD_HEADER + 62}
				share={capacity > 0 ? used / capacity : 0}
				ramp={full ? BAG_FULL_RAMP : BAG_RAMP}
				text={full ? t("hud.bagFull") : `${used} / ${capacity}`}
			/>
		</MiniWindow>
	);
}

const FACTORY_WIDTH = 256;
const FACTORY_HEIGHT = 98;
const FACTORY_TILE = 48;
const FACTORY_SHOWN = 4;

/**
 * The next few machines of the line: built ones bright, the rest locked. A tap travels to the factory; upgrades are
 * bought there, because the server only accepts them next to the belt.
 */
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
				<ArtTile
					key={`factory_${index}`}
					icon={machine < built ? "🏭" : "🔒"}
					ramp={
						machine < built
							? { top: rgb(96, 120, 220), mid: rgb(60, 72, 160), bottom: rgb(40, 44, 110) }
							: undefined
					}
					position={new UDim2(0, 12 + index * (FACTORY_TILE + 14), 0, CARD_HEADER + 8)}
					size={new UDim2(0, FACTORY_TILE, 0, FACTORY_TILE)}
					zIndex={2}
				/>
			))}
		</MiniWindow>
	);
}
