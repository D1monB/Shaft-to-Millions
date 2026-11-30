// The shop screen of the developer's mockup (docs/concept/shop.png): a dark navy window with a glowing purple-to-blue
// border, a big title, category tabs on the left and tall cards with their own colour, a price and a button at the
// bottom. Only the looks: the shops pass real items, prices and actions.
import { useMotion } from "@rbxts/pretty-react-hooks";
import React, { createContext, useContext, useEffect, useState } from "@rbxts/react";
import { Lighting, Workspace } from "@rbxts/services";
import { Button } from "./button";
import { Glyph } from "./glyph";
import { ButtonVariant, COLORS, DEPTH, FONTS, MIN_TOUCH, RADIUS, SPRINGS } from "./theme";

function rgb(r: number, g: number, b: number): Color3 {
	return Color3.fromRGB(r, g, b);
}

function fade(top: Color3, middle: Color3, bottom: Color3): ColorSequence {
	return new ColorSequence([
		new ColorSequenceKeypoint(0, top),
		new ColorSequenceKeypoint(0.5, middle),
		new ColorSequenceKeypoint(1, bottom),
	]);
}

/**
 * All sizes of the screen. FULL is the mockup measured in its own pixels (a 954x712 window on a 768 high picture); it
 * is scaled as a whole, so the proportions never drift. COMPACT is for a phone in landscape, where shrinking FULL
 * would make the buy button too small for a finger.
 */
const FULL = {
	compact: false,
	window: new Vector2(954, 712),
	crown: { x: 32, y: 22, size: 62 },
	title: { x: 114, y: 20, height: 66, text: 50 },
	close: { right: 40, y: 23, size: 60 },
	tabs: { x: 26, y: 131, width: 194, height: 70, gap: 10, icon: 48, text: 26 },
	well: { x: 236, y: 104, width: 709, height: 546 },
	strip: { x: 16, y: 24, gap: 18 },
	card: {
		width: 212,
		height: 482,
		nameY: 24,
		nameHeight: 82,
		nameText: 34,
		effectHeight: 40,
		effectText: 15,
		priceHeight: 44,
		priceText: 33,
		buttonHeight: 62,
		buttonText: 33,
		buttonSide: 19,
		bottom: 18,
	},
};

type ShopLayout = typeof FULL;

const COMPACT: ShopLayout = {
	compact: true,
	window: new Vector2(900, 440),
	crown: { x: 18, y: 8, size: 46 },
	title: { x: 74, y: 6, height: 52, text: 30 },
	close: { right: 14, y: 8, size: MIN_TOUCH + 2 },
	tabs: { x: 12, y: 72, width: 150, height: MIN_TOUCH + 4, gap: 6, icon: 32, text: 18 },
	well: { x: 174, y: 66, width: 714, height: 362 },
	strip: { x: 10, y: 10, gap: 12 },
	card: {
		width: 176,
		height: 330,
		nameY: 6,
		nameHeight: 46,
		nameText: 19,
		effectHeight: 28,
		effectText: 12,
		priceHeight: 26,
		priceText: 20,
		buttonHeight: MIN_TOUCH,
		buttonText: 17,
		buttonSide: 12,
		bottom: 8,
	},
};

const LayoutContext = createContext<ShopLayout>(FULL);

/** Under this scale the full layout is too small to tap, so the compact one is used. */
const SMALLEST_FULL = 0.82;
/** Roblox's top bar, which the UI keeps clear of, in screen pixels. */
const TOP_BAR = 58;

function pickLayout(): { layout: ShopLayout; scale: number } {
	const screen = Workspace.CurrentCamera?.ViewportSize ?? new Vector2(1376, 768);
	// The same scale rule as the UI root (ui-root.tsx): designed 760 high, between 0.7x and 1.5x.
	const uiScale = math.clamp(screen.Y / 760, 0.7, 1.5);
	const room = new Vector2(screen.X / uiScale - 24, (screen.Y - TOP_BAR) / uiScale - 8);
	const fit = (layout: ShopLayout) => math.min(room.X / layout.window.X, room.Y / layout.window.Y);
	const full = fit(FULL);
	return full >= SMALLEST_FULL
		? { layout: FULL, scale: math.min(full, 1) }
		: { layout: COMPACT, scale: math.min(fit(COMPACT), 1.15) };
}

/** The layout for this screen; follows rotation and window resizing. */
function useScreenLayout() {
	const [picked, setPicked] = useState(pickLayout);
	useEffect(() => {
		const camera = Workspace.CurrentCamera;
		const connection = camera?.GetPropertyChangedSignal("ViewportSize").Connect(() => setPicked(pickLayout()));
		return () => connection?.Disconnect();
	}, []);
	return picked;
}

/** The mockup shows the world out of focus behind the window. */
function useWorldBlur() {
	useEffect(() => {
		const blur = new Instance("BlurEffect");
		blur.Name = "ShopBlur";
		blur.Size = 18;
		blur.Parent = Lighting;
		return () => blur.Destroy();
	}, []);
}

export interface ShopTab {
	readonly key: string;
	readonly label: string;
	readonly icon: string;
}

export interface ShopWindowProps extends React.PropsWithChildren {
	readonly title: string;
	readonly tabs: ReadonlyArray<ShopTab>;
	readonly selected: string;
	readonly onSelect: (key: string) => void;
	readonly onClose: () => void;
}

function CloseButton(props: { layout: ShopLayout; onClose: () => void }) {
	const { size, right, y } = props.layout.close;
	return (
		<textbutton
			AnchorPoint={new Vector2(1, 0)}
			Position={new UDim2(1, -right, 0, y)}
			Size={new UDim2(0, size, 0, size)}
			AutoButtonColor={false}
			BackgroundColor3={COLORS.white}
			Text=""
			ZIndex={5}
			Event={{ Activated: props.onClose }}
		>
			<uicorner CornerRadius={RADIUS.xlarge} />
			<uigradient Rotation={90} Color={new ColorSequence(rgb(222, 46, 76), rgb(160, 18, 50))} />
			<uistroke Color={rgb(240, 104, 128)} Thickness={2.5} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
			<textlabel
				BackgroundTransparency={1}
				Size={UDim2.fromScale(1, 1)}
				Font={FONTS.display}
				Text="✕"
				TextSize={size * 0.66}
				TextColor3={COLORS.white}
				ZIndex={6}
			/>
		</textbutton>
	);
}

function TabButton(props: { tab: ShopTab; chosen: boolean; layout: ShopLayout; order: number; onClick: () => void }) {
	const { height, icon, text } = props.layout.tabs;
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundColor3={COLORS.white}
			Size={new UDim2(1, 0, 0, height)}
			LayoutOrder={props.order}
			Text=""
			Event={{ Activated: props.onClick }}
		>
			<uicorner CornerRadius={RADIUS.xlarge} />
			<uigradient
				Rotation={90}
				Color={
					props.chosen
						? new ColorSequence(rgb(232, 164, 58), rgb(178, 106, 28))
						: new ColorSequence(rgb(40, 36, 100), rgb(33, 29, 84))
				}
			/>
			<uistroke
				Color={props.chosen ? rgb(255, 198, 92) : rgb(50, 45, 116)}
				Thickness={props.chosen ? 2.5 : 1.5}
				ApplyStrokeMode={Enum.ApplyStrokeMode.Border}
			/>
			<Glyph
				icon={props.tab.icon}
				position={new UDim2(0, 12, 0.5, -icon / 2)}
				size={new UDim2(0, icon, 0, icon)}
				textSize={icon - 8}
				zIndex={2}
			/>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, icon + 24, 0, 0)}
				Size={new UDim2(1, -(icon + 30), 1, 0)}
				Font={FONTS.display}
				Text={props.tab.label}
				TextColor3={props.chosen ? rgb(255, 248, 232) : rgb(190, 194, 238)}
				TextScaled={true}
				TextXAlignment={Enum.TextXAlignment.Left}
				ZIndex={2}
			>
				<uitextsizeconstraint MaxTextSize={text} MinTextSize={11} />
				<uistroke Color={COLORS.outline} Thickness={1.2} />
			</textlabel>
		</textbutton>
	);
}

/** The whole shop screen: dim backdrop, window, tabs and a left-right strip of cards (the children). */
export function ShopWindow(props: ShopWindowProps) {
	const { layout, scale: fit } = useScreenLayout();
	const [pop, popMotion] = useMotion(0.9);
	useEffect(() => {
		popMotion.spring(1, SPRINGS.snappy);
	}, [popMotion]);
	useWorldBlur();
	const { window, crown, title, tabs, well } = layout;
	const corner = new UDim(0, 28);
	return (
		<LayoutContext.Provider value={layout}>
			<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} ZIndex={10}>
				<textbutton
					Text=""
					AutoButtonColor={false}
					BackgroundColor3={rgb(12, 8, 30)}
					BackgroundTransparency={0.72}
					Size={UDim2.fromScale(1, 1)}
					Event={{ Activated: props.onClose }}
				/>
				<frame
					AnchorPoint={new Vector2(0.5, 0.5)}
					Position={UDim2.fromScale(0.5, 0.5)}
					Size={new UDim2(0, window.X, 0, window.Y)}
					BackgroundTransparency={1}
				>
					<uiscale Scale={pop.map((value) => value * fit)} />
					{/* Two soft halos make the border glow without images. */}
					{[18, 9].map((spread) => (
						<frame
							key={`halo_${spread}`}
							AnchorPoint={new Vector2(0.5, 0.5)}
							Position={UDim2.fromScale(0.5, 0.5)}
							Size={new UDim2(1, spread, 1, spread)}
							BackgroundColor3={rgb(128, 84, 255)}
							BackgroundTransparency={spread > 10 ? 0.9 : 0.76}
							BorderSizePixel={0}
						>
							<uicorner CornerRadius={new UDim(0, 34)} />
						</frame>
					))}
					{/* A button, so a tap on the window itself does not fall through to the backdrop. */}
					<textbutton
						Text=""
						AutoButtonColor={false}
						BackgroundColor3={COLORS.white}
						BackgroundTransparency={0.05}
						Size={UDim2.fromScale(1, 1)}
					>
						<uicorner CornerRadius={corner} />
						<uigradient Rotation={90} Color={fade(rgb(32, 26, 84), rgb(28, 23, 74), rgb(24, 19, 64))} />
					</textbutton>
					{/* The border on its own frame: a UIGradient would also tint a sibling UIStroke. */}
					<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)}>
						<uicorner CornerRadius={corner} />
						<uistroke Color={COLORS.white} Thickness={4}>
							<uigradient
								Rotation={35}
								Color={fade(rgb(158, 92, 252), rgb(100, 86, 222), rgb(70, 140, 252))}
							/>
						</uistroke>
					</frame>
					<Glyph
						icon="👑"
						position={new UDim2(0, crown.x, 0, crown.y)}
						size={new UDim2(0, crown.size, 0, crown.size)}
						textSize={crown.size - 12}
						zIndex={2}
					/>
					<textlabel
						BackgroundTransparency={1}
						Position={new UDim2(0, title.x, 0, title.y)}
						Size={new UDim2(1, -(title.x + 120), 0, title.height)}
						Font={FONTS.display}
						Text={props.title}
						TextColor3={rgb(238, 240, 255)}
						TextSize={title.text}
						TextXAlignment={Enum.TextXAlignment.Left}
						TextTruncate={Enum.TextTruncate.AtEnd}
						ZIndex={2}
					>
						<uistroke Color={rgb(62, 66, 176)} Thickness={3} />
					</textlabel>
					<CloseButton layout={layout} onClose={props.onClose} />
					<frame
						BackgroundTransparency={1}
						Position={new UDim2(0, tabs.x, 0, tabs.y)}
						Size={new UDim2(0, tabs.width, 1, -tabs.y)}
						ZIndex={2}
					>
						<uilistlayout Padding={new UDim(0, tabs.gap)} SortOrder={Enum.SortOrder.LayoutOrder} />
						{props.tabs.map((tab, index) => (
							<TabButton
								key={tab.key}
								tab={tab}
								chosen={tab.key === props.selected}
								layout={layout}
								order={index}
								onClick={() => props.onSelect(tab.key)}
							/>
						))}
					</frame>
					<frame
						BackgroundColor3={rgb(40, 34, 104)}
						BackgroundTransparency={0.55}
						Position={new UDim2(0, well.x, 0, well.y)}
						Size={new UDim2(0, well.width, 0, well.height)}
						ZIndex={2}
					>
						<uicorner CornerRadius={new UDim(0, 22)} />
						<uistroke Color={rgb(52, 45, 122)} Thickness={1.5} />
						{props.children}
					</frame>
				</frame>
			</frame>
		</LayoutContext.Provider>
	);
}

export type ShopCardTone = "grey" | "green" | "blue" | "purple" | "gold";

interface ToneLook {
	readonly body: ColorSequence;
	readonly glow: Color3;
	readonly border: Color3;
}

const TONES: { readonly [K in ShopCardTone]: ToneLook } = {
	grey: {
		body: fade(rgb(62, 68, 100), rgb(46, 50, 80), rgb(30, 32, 56)),
		glow: rgb(190, 202, 236),
		border: rgb(116, 126, 170),
	},
	green: {
		body: fade(rgb(14, 84, 60), rgb(10, 60, 46), rgb(8, 38, 34)),
		glow: rgb(64, 232, 144),
		border: rgb(44, 176, 112),
	},
	blue: {
		body: fade(rgb(16, 56, 134), rgb(12, 38, 100), rgb(10, 24, 68)),
		glow: rgb(54, 156, 255),
		border: rgb(44, 112, 224),
	},
	purple: {
		body: fade(rgb(70, 22, 116), rgb(50, 14, 90), rgb(32, 10, 62)),
		glow: rgb(204, 72, 255),
		border: rgb(150, 62, 230),
	},
	gold: {
		body: fade(rgb(104, 58, 12), rgb(76, 40, 10), rgb(48, 24, 12)),
		glow: rgb(255, 174, 40),
		border: rgb(216, 142, 42),
	},
};

export interface ShopButtonSpec {
	readonly text: string;
	readonly variant: ButtonVariant;
	readonly disabled?: boolean;
	readonly onClick: () => void;
}

export interface ShopCardProps {
	readonly tone: ShopCardTone;
	readonly name: string;
	/** Emoji or image; ignored when `art` is given. */
	readonly icon: string;
	/** E.g. the 3D model of a pickaxe. */
	readonly art?: React.Element;
	/** One short line with what the item does. */
	readonly effect?: string;
	/** The line above the button: a price with its currency picture, or a state such as "Owned". */
	readonly price: { readonly icon?: string; readonly text: string; readonly color?: Color3 };
	readonly buttons: ReadonlyArray<ShopButtonSpec>;
	/** The most buttons any card of this strip has, so prices line up. */
	readonly rows: number;
	/** Green frame: the item in use or a running booster. */
	readonly active?: boolean;
	readonly order: number;
}

/** Little sparks around the picture, as in the mockup: x and y as shares of the art area, and a size. */
const SPARKS: ReadonlyArray<readonly [number, number, number]> = [
	[0.12, 0.06, 20],
	[0.88, 0.18, 14],
	[0.06, 0.66, 12],
	[0.92, 0.76, 18],
	[0.74, 0.02, 11],
	[0.24, 0.94, 10],
];

export function ShopCard(props: ShopCardProps) {
	const layout = useContext(LayoutContext);
	const card = layout.card;
	const look = TONES[props.tone];
	const row = card.buttonHeight + DEPTH.button + 4;
	const buttons = props.rows * row - 4;
	const priceTop = card.bottom + buttons + card.priceHeight + 4;
	const artTop = card.nameY + card.nameHeight + 4;
	const artBottom = priceTop + card.effectHeight + 2;
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(0, card.width, 0, card.height)} LayoutOrder={props.order}>
			<frame BackgroundColor3={COLORS.white} BorderSizePixel={0} Size={UDim2.fromScale(1, 1)}>
				<uicorner CornerRadius={RADIUS.xlarge} />
				<uigradient Rotation={90} Color={look.body} />
			</frame>
			<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} ZIndex={2}>
				<uicorner CornerRadius={RADIUS.xlarge} />
				<uistroke
					Color={props.active === true ? COLORS.success : look.border}
					Thickness={props.active === true ? 4 : 2.5}
				/>
			</frame>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 10, 0, card.nameY)}
				Size={new UDim2(1, -20, 0, card.nameHeight)}
				Font={FONTS.display}
				Text={props.name}
				TextColor3={rgb(255, 244, 222)}
				TextScaled={true}
				TextWrapped={true}
				ZIndex={4}
			>
				<uitextsizeconstraint MaxTextSize={card.nameText} MinTextSize={13} />
				<uistroke Color={COLORS.outline} Thickness={2} />
			</textlabel>
			<frame
				BackgroundTransparency={1}
				Position={new UDim2(0, 4, 0, artTop)}
				Size={new UDim2(1, -8, 1, -(artTop + artBottom))}
				ZIndex={3}
			>
				{/* Rings of light, one inside another, read as a soft glow behind the picture. */}
				{[1, 0.8, 0.6, 0.4].map((share) => (
					<frame
						key={`glow_${share}`}
						AnchorPoint={new Vector2(0.5, 0.5)}
						Position={UDim2.fromScale(0.5, 0.5)}
						Size={UDim2.fromScale(share, share)}
						BackgroundColor3={look.glow}
						BackgroundTransparency={0.88}
						BorderSizePixel={0}
						ZIndex={3}
					>
						<uiaspectratioconstraint AspectRatio={1} />
						<uicorner CornerRadius={RADIUS.round} />
					</frame>
				))}
				{SPARKS.map(([x, y, size], index) => (
					<textlabel
						key={`spark_${index}`}
						AnchorPoint={new Vector2(0.5, 0.5)}
						Position={UDim2.fromScale(x, y)}
						Size={new UDim2(0, size, 0, size)}
						BackgroundTransparency={1}
						Font={FONTS.display}
						Text="✦"
						TextSize={size}
						TextColor3={look.glow.Lerp(COLORS.white, 0.45)}
						ZIndex={4}
					/>
				))}
				<frame
					AnchorPoint={new Vector2(0.5, 0.5)}
					Position={UDim2.fromScale(0.5, 0.5)}
					Size={UDim2.fromScale(0.94, 0.94)}
					BackgroundTransparency={1}
					ZIndex={5}
				>
					<uiaspectratioconstraint AspectRatio={1} />
					{props.art ?? (
						<Glyph
							icon={props.icon}
							size={UDim2.fromScale(1, 1)}
							textSize={layout.compact ? 64 : 120}
							zIndex={5}
						/>
					)}
				</frame>
			</frame>
			{props.effect !== undefined && (
				<textlabel
					BackgroundTransparency={1}
					Position={new UDim2(0, 10, 1, -artBottom)}
					Size={new UDim2(1, -20, 0, card.effectHeight)}
					Font={FONTS.body}
					Text={props.effect}
					TextColor3={rgb(214, 214, 240)}
					TextSize={card.effectText}
					TextWrapped={true}
					ZIndex={4}
				>
					<uistroke Color={COLORS.outline} Thickness={1.2} />
				</textlabel>
			)}
			<frame
				BackgroundTransparency={1}
				Position={new UDim2(0, 0, 1, -priceTop)}
				Size={new UDim2(1, 0, 0, card.priceHeight)}
				ZIndex={4}
			>
				<uilistlayout
					FillDirection={Enum.FillDirection.Horizontal}
					HorizontalAlignment={Enum.HorizontalAlignment.Center}
					VerticalAlignment={Enum.VerticalAlignment.Center}
					Padding={new UDim(0, 8)}
					SortOrder={Enum.SortOrder.LayoutOrder}
				/>
				{props.price.icon !== undefined && (
					<Glyph
						icon={props.price.icon}
						size={new UDim2(0, card.priceHeight - 4, 0, card.priceHeight - 4)}
						textSize={card.priceHeight - 12}
						zIndex={4}
					/>
				)}
				<textlabel
					BackgroundTransparency={1}
					AutomaticSize={Enum.AutomaticSize.X}
					Size={new UDim2(0, 0, 1, 0)}
					Font={FONTS.display}
					Text={props.price.text}
					TextColor3={props.price.color ?? COLORS.white}
					TextSize={card.priceText}
					LayoutOrder={2}
					ZIndex={4}
				>
					<uistroke Color={COLORS.outline} Thickness={2} />
				</textlabel>
			</frame>
			<frame
				AnchorPoint={new Vector2(0.5, 1)}
				BackgroundTransparency={1}
				Position={new UDim2(0.5, 0, 1, -(card.bottom - DEPTH.button))}
				Size={new UDim2(1, -card.buttonSide * 2, 0, buttons + DEPTH.button)}
				ZIndex={5}
			>
				<uilistlayout
					Padding={new UDim(0, 4)}
					VerticalAlignment={Enum.VerticalAlignment.Bottom}
					SortOrder={Enum.SortOrder.LayoutOrder}
				/>
				{props.buttons.map((button, index) => (
					<Button
						key={`button_${index}`}
						text={button.text}
						variant={button.variant}
						disabled={button.disabled}
						height={card.buttonHeight}
						textSize={card.buttonText}
						onClick={button.onClick}
						order={index}
					/>
				))}
			</frame>
		</frame>
	);
}

/** Sparks along the top of the card area, as in the mockup: x in the area's pixels, y above or on its top edge. */
const TOP_SPARKS: ReadonlyArray<readonly [number, number, number]> = [
	[80, 10, 24],
	[114, 6, 13],
	[216, 18, 14],
	[250, -8, 20],
	[438, 20, 18],
];

/** The cards side by side; they scroll left-right when they do not fit. */
export function ShopStrip(props: React.PropsWithChildren) {
	const layout = useContext(LayoutContext);
	const { strip, card } = layout;
	return (
		<>
			{TOP_SPARKS.map(([x, y, size], index) => (
				<textlabel
					key={`top_spark_${index}`}
					AnchorPoint={new Vector2(0.5, 0.5)}
					Position={new UDim2(0, x, 0, y)}
					Size={new UDim2(0, size, 0, size)}
					BackgroundTransparency={1}
					Font={FONTS.display}
					Text="✦"
					TextSize={size}
					TextColor3={rgb(255, 214, 140)}
					ZIndex={6}
				/>
			))}
			<scrollingframe
				BackgroundTransparency={1}
				BorderSizePixel={0}
				Position={new UDim2(0, strip.x, 0, strip.y - 4)}
				Size={new UDim2(1, -strip.x * 2 + 4, 0, card.height + 18)}
				CanvasSize={new UDim2(0, 0, 0, 0)}
				AutomaticCanvasSize={Enum.AutomaticSize.X}
				ScrollingDirection={Enum.ScrollingDirection.X}
				ScrollBarThickness={6}
				ScrollBarImageColor3={rgb(122, 110, 230)}
				ZIndex={3}
			>
				{/* Room for the outlines, which are drawn outside the cards. */}
				<uipadding PaddingTop={new UDim(0, 4)} PaddingLeft={new UDim(0, 4)} PaddingRight={new UDim(0, 4)} />
				<uilistlayout
					FillDirection={Enum.FillDirection.Horizontal}
					Padding={new UDim(0, strip.gap)}
					SortOrder={Enum.SortOrder.LayoutOrder}
				/>
				{props.children}
			</scrollingframe>
		</>
	);
}
