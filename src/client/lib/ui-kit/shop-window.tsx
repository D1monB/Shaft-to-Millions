// The shop screen of the developer's mockup (docs/concept/shop.png): a dark navy window with a glowing purple-to-blue
// border, a big title, category tabs on the left and tall cards with their own colour, a price and a button at the
// bottom. Only the looks: the shops pass real items, prices and actions.
import { useMotion } from "@rbxts/pretty-react-hooks";
import React, { useEffect, useState } from "@rbxts/react";
import { Workspace } from "@rbxts/services";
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

/** The window's size in the mockup's own pixels. A smaller screen shrinks it. */
const MAX_SIZE = new Vector2(950, 650);
/** Below this height (in UI units) the window uses smaller parts: a phone in landscape. */
const COMPACT_BELOW = 600;

function isShortScreen(): boolean {
	const height = Workspace.CurrentCamera?.ViewportSize.Y ?? 760;
	// The same scale rule as the UI root (ui-root.tsx): designed 760 high, between 0.7x and 1.5x.
	return height / math.clamp(height / 760, 0.7, 1.5) < COMPACT_BELOW;
}

/** True on a short screen; follows rotation and window resizing. */
function useShortScreen(): boolean {
	const [short, setShort] = useState(isShortScreen);
	useEffect(() => {
		const camera = Workspace.CurrentCamera;
		const connection = camera?.GetPropertyChangedSignal("ViewportSize").Connect(() => setShort(isShortScreen()));
		return () => connection?.Disconnect();
	}, []);
	return short;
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

function CloseButton(props: { size: number; onClose: () => void }) {
	return (
		<textbutton
			AnchorPoint={new Vector2(1, 0)}
			Position={new UDim2(1, -18, 0, 14)}
			Size={new UDim2(0, props.size, 0, props.size)}
			AutoButtonColor={false}
			BackgroundColor3={COLORS.white}
			Text=""
			ZIndex={5}
			Event={{ Activated: props.onClose }}
		>
			<uicorner CornerRadius={RADIUS.large} />
			<uigradient Rotation={90} Color={new ColorSequence(rgb(236, 56, 84), rgb(164, 20, 52))} />
			<uistroke Color={rgb(255, 128, 150)} Thickness={2} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
			<textlabel
				BackgroundTransparency={1}
				Size={UDim2.fromScale(1, 1)}
				Font={FONTS.display}
				Text="✕"
				TextSize={props.size * 0.62}
				TextColor3={COLORS.white}
				ZIndex={6}
			/>
		</textbutton>
	);
}

function TabButton(props: { tab: ShopTab; chosen: boolean; height: number; order: number; onClick: () => void }) {
	const icon = props.height - 16;
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundColor3={COLORS.white}
			BackgroundTransparency={props.chosen ? 0 : 0.25}
			Size={new UDim2(1, 0, 0, props.height)}
			LayoutOrder={props.order}
			Text=""
			Event={{ Activated: props.onClick }}
		>
			<uicorner CornerRadius={RADIUS.large} />
			<uigradient
				Rotation={90}
				Color={
					props.chosen
						? new ColorSequence(rgb(246, 170, 54), rgb(196, 110, 22))
						: new ColorSequence(rgb(44, 40, 108), rgb(32, 28, 84))
				}
			/>
			<uistroke
				Color={props.chosen ? rgb(255, 206, 100) : rgb(60, 54, 136)}
				Thickness={props.chosen ? 2.5 : 1.5}
				ApplyStrokeMode={Enum.ApplyStrokeMode.Border}
			/>
			<Glyph
				icon={props.tab.icon}
				position={new UDim2(0, 12, 0, 8)}
				size={new UDim2(0, icon, 0, icon)}
				textSize={icon - 6}
				zIndex={2}
			/>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, icon + 22, 0, 0)}
				Size={new UDim2(1, -(icon + 28), 1, 0)}
				Font={FONTS.display}
				Text={props.tab.label}
				TextColor3={props.chosen ? COLORS.white : rgb(198, 200, 244)}
				TextScaled={true}
				TextXAlignment={Enum.TextXAlignment.Left}
				ZIndex={2}
			>
				<uitextsizeconstraint MaxTextSize={props.height > 56 ? 24 : 18} MinTextSize={11} />
				<uistroke Color={COLORS.outline} Thickness={1.5} />
			</textlabel>
		</textbutton>
	);
}

/** The whole shop screen: dim backdrop, window, tabs and a left-right strip of cards (the children). */
export function ShopWindow(props: ShopWindowProps) {
	const short = useShortScreen();
	const [scale, scaleMotion] = useMotion(0.9);
	useEffect(() => {
		scaleMotion.spring(1, SPRINGS.snappy);
	}, [scaleMotion]);
	const header = short ? 64 : 100;
	const side = short ? 150 : 196;
	const tabHeight = short ? MIN_TOUCH + 4 : 70;
	const edge = short ? 12 : 22;
	return (
		<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} ZIndex={10}>
			<textbutton
				Text=""
				AutoButtonColor={false}
				BackgroundColor3={COLORS.black}
				BackgroundTransparency={0.55}
				Size={UDim2.fromScale(1, 1)}
				Event={{ Activated: props.onClose }}
			/>
			<frame
				AnchorPoint={new Vector2(0.5, 0.5)}
				Position={UDim2.fromScale(0.5, 0.5)}
				Size={UDim2.fromScale(0.94, 0.94)}
				BackgroundTransparency={1}
			>
				<uiscale Scale={scale} />
				<uisizeconstraint MaxSize={MAX_SIZE} />
				{/* Two soft halos make the border glow without images. */}
				{[16, 8].map((spread) => (
					<frame
						key={`halo_${spread}`}
						AnchorPoint={new Vector2(0.5, 0.5)}
						Position={UDim2.fromScale(0.5, 0.5)}
						Size={new UDim2(1, spread, 1, spread)}
						BackgroundColor3={rgb(128, 84, 255)}
						BackgroundTransparency={spread > 10 ? 0.9 : 0.78}
						BorderSizePixel={0}
					>
						<uicorner CornerRadius={new UDim(0, 30)} />
					</frame>
				))}
				{/* A button, so a tap on the window itself does not fall through to the backdrop. */}
				<textbutton
					Text=""
					AutoButtonColor={false}
					BackgroundColor3={COLORS.white}
					BackgroundTransparency={0.04}
					Size={UDim2.fromScale(1, 1)}
				>
					<uicorner CornerRadius={new UDim(0, 24)} />
					<uigradient Rotation={90} Color={fade(rgb(34, 28, 88), rgb(28, 23, 74), rgb(22, 18, 60))} />
				</textbutton>
				{/* The border on its own frame: a UIGradient would also tint a sibling UIStroke. */}
				<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)}>
					<uicorner CornerRadius={new UDim(0, 24)} />
					<uistroke Color={COLORS.white} Thickness={4}>
						<uigradient
							Rotation={35}
							Color={fade(rgb(168, 98, 255), rgb(108, 92, 232), rgb(74, 148, 255))}
						/>
					</uistroke>
				</frame>
				<Glyph
					icon="👑"
					position={new UDim2(0, edge + 6, 0, 8)}
					size={new UDim2(0, header - 18, 0, header - 18)}
					textSize={header - 36}
					zIndex={2}
				/>
				<textlabel
					BackgroundTransparency={1}
					Position={new UDim2(0, edge + header, 0, 4)}
					Size={new UDim2(1, -(edge + header + 90), 0, header - 8)}
					Font={FONTS.display}
					Text={props.title}
					TextColor3={COLORS.white}
					TextSize={short ? 30 : 50}
					TextXAlignment={Enum.TextXAlignment.Left}
					TextTruncate={Enum.TextTruncate.AtEnd}
					ZIndex={2}
				>
					<uistroke Color={rgb(58, 62, 168)} Thickness={3} />
				</textlabel>
				<CloseButton size={short ? MIN_TOUCH + 2 : 62} onClose={props.onClose} />
				<frame
					BackgroundTransparency={1}
					Position={new UDim2(0, edge, 0, header + 8)}
					Size={new UDim2(0, side, 1, -(header + 8 + edge))}
					ZIndex={2}
				>
					<uilistlayout Padding={new UDim(0, short ? 6 : 10)} SortOrder={Enum.SortOrder.LayoutOrder} />
					{props.tabs.map((tab, index) => (
						<TabButton
							key={tab.key}
							tab={tab}
							chosen={tab.key === props.selected}
							height={tabHeight}
							order={index}
							onClick={() => props.onSelect(tab.key)}
						/>
					))}
				</frame>
				<frame
					BackgroundColor3={rgb(16, 12, 48)}
					BackgroundTransparency={0.35}
					Position={new UDim2(0, edge + side + 14, 0, header + 8)}
					Size={new UDim2(1, -(edge * 2 + side + 14), 1, -(header + 8 + edge))}
					ZIndex={2}
				>
					<uicorner CornerRadius={new UDim(0, 20)} />
					<uistroke Color={rgb(54, 46, 128)} Thickness={1.5} />
					{props.children}
				</frame>
			</frame>
		</frame>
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

export const SHOP_CARD_WIDTH = 212;
const SHORT_CARD_WIDTH = 176;

/** Little sparks around the picture, as in the mockup: x and y as shares of the art area, and a size. */
const SPARKS: ReadonlyArray<readonly [number, number, number]> = [
	[0.12, 0.08, 18],
	[0.86, 0.2, 14],
	[0.07, 0.66, 12],
	[0.9, 0.74, 17],
	[0.72, 0.04, 10],
	[0.26, 0.92, 10],
];

export function ShopCard(props: ShopCardProps) {
	const short = useShortScreen();
	const look = TONES[props.tone];
	const nameHeight = short ? 46 : 70;
	const effectHeight = short ? 28 : 38;
	const priceHeight = short ? 26 : 40;
	const buttonHeight = short ? MIN_TOUCH : 58;
	const row = buttonHeight + DEPTH.button + 4;
	const buttons = props.rows * row;
	const bottom = effectHeight + priceHeight + buttons + 12;
	return (
		<frame
			BackgroundTransparency={1}
			Size={new UDim2(0, short ? SHORT_CARD_WIDTH : SHOP_CARD_WIDTH, 1, 0)}
			LayoutOrder={props.order}
		>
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
				Position={new UDim2(0, 8, 0, 8)}
				Size={new UDim2(1, -16, 0, nameHeight)}
				Font={FONTS.display}
				Text={props.name}
				TextColor3={rgb(255, 246, 228)}
				TextSize={short ? 18 : 27}
				TextWrapped={true}
				ZIndex={4}
			>
				<uistroke Color={COLORS.outline} Thickness={2} />
			</textlabel>
			<frame
				BackgroundTransparency={1}
				Position={new UDim2(0, 6, 0, nameHeight + 10)}
				Size={new UDim2(1, -12, 1, -(nameHeight + 10 + bottom))}
				ZIndex={3}
			>
				{/* Three rings of light, one inside another, read as a soft glow behind the picture. */}
				{[1, 0.76, 0.52].map((share) => (
					<frame
						key={`glow_${share}`}
						AnchorPoint={new Vector2(0.5, 0.5)}
						Position={UDim2.fromScale(0.5, 0.5)}
						Size={UDim2.fromScale(share, share)}
						BackgroundColor3={look.glow}
						BackgroundTransparency={0.86}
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
						TextColor3={look.glow.Lerp(COLORS.white, 0.4)}
						ZIndex={4}
					/>
				))}
				<frame
					AnchorPoint={new Vector2(0.5, 0.5)}
					Position={UDim2.fromScale(0.5, 0.5)}
					Size={UDim2.fromScale(0.86, 0.86)}
					BackgroundTransparency={1}
					ZIndex={5}
				>
					<uiaspectratioconstraint AspectRatio={1} />
					{props.art ?? (
						<Glyph icon={props.icon} size={UDim2.fromScale(1, 1)} textSize={short ? 64 : 100} zIndex={5} />
					)}
				</frame>
			</frame>
			{props.effect !== undefined && (
				<textlabel
					BackgroundTransparency={1}
					Position={new UDim2(0, 8, 1, -bottom)}
					Size={new UDim2(1, -16, 0, effectHeight)}
					Font={FONTS.body}
					Text={props.effect}
					TextColor3={rgb(222, 222, 246)}
					TextSize={short ? 12 : 15}
					TextWrapped={true}
					ZIndex={4}
				>
					<uistroke Color={COLORS.outline} Thickness={1.2} />
				</textlabel>
			)}
			<frame
				BackgroundTransparency={1}
				Position={new UDim2(0, 0, 1, -(priceHeight + buttons + 10))}
				Size={new UDim2(1, 0, 0, priceHeight)}
				ZIndex={4}
			>
				<uilistlayout
					FillDirection={Enum.FillDirection.Horizontal}
					HorizontalAlignment={Enum.HorizontalAlignment.Center}
					VerticalAlignment={Enum.VerticalAlignment.Center}
					Padding={new UDim(0, 6)}
					SortOrder={Enum.SortOrder.LayoutOrder}
				/>
				{props.price.icon !== undefined && (
					<Glyph
						icon={props.price.icon}
						size={new UDim2(0, priceHeight - 4, 0, priceHeight - 4)}
						textSize={priceHeight - 10}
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
					TextSize={short ? 19 : 29}
					LayoutOrder={2}
					ZIndex={4}
				>
					<uistroke Color={COLORS.outline} Thickness={2} />
				</textlabel>
			</frame>
			<frame
				AnchorPoint={new Vector2(0.5, 1)}
				BackgroundTransparency={1}
				Position={new UDim2(0.5, 0, 1, -8)}
				Size={new UDim2(1, -28, 0, buttons - 4)}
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
						height={buttonHeight}
						textSize={short ? 16 : 26}
						onClick={button.onClick}
						order={index}
					/>
				))}
			</frame>
		</frame>
	);
}

/** The cards side by side; they scroll left-right when they do not fit. */
export function ShopStrip(props: React.PropsWithChildren) {
	return (
		<scrollingframe
			BackgroundTransparency={1}
			BorderSizePixel={0}
			Position={new UDim2(0, 14, 0, 14)}
			Size={new UDim2(1, -28, 1, -22)}
			CanvasSize={new UDim2(0, 0, 0, 0)}
			AutomaticCanvasSize={Enum.AutomaticSize.X}
			ScrollingDirection={Enum.ScrollingDirection.X}
			ScrollBarThickness={6}
			ScrollBarImageColor3={rgb(122, 110, 230)}
			ZIndex={3}
		>
			{/* Room for the outlines, which are drawn outside the cards. */}
			<uipadding
				PaddingTop={new UDim(0, 4)}
				PaddingBottom={new UDim(0, 10)}
				PaddingLeft={new UDim(0, 4)}
				PaddingRight={new UDim(0, 4)}
			/>
			<uilistlayout
				FillDirection={Enum.FillDirection.Horizontal}
				Padding={new UDim(0, 16)}
				SortOrder={Enum.SortOrder.LayoutOrder}
			/>
			{props.children}
		</scrollingframe>
	);
}
