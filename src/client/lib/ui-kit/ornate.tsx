// The premium glass of the reference: layers of amethyst and obsidian, a bright edge along the top, shade toward the
// bottom, a gradient rim with a fine second line inside it, drawn diamonds and currency pills. Roblox has no image
// assets here, so all of it is built from frames and gradients.
import React from "@rbxts/react";
import { UI_FRAMES, UiFrameName } from "shared/config/ui/ui-frames";
import { frameArt } from "./frame-art";
import { Glyph } from "./glyph";
import { DropShadow } from "./slab";
import { COLORS, FONTS, RADIUS } from "./theme";

function rgb(r: number, g: number, b: number): Color3 {
	return Color3.fromRGB(r, g, b);
}

export type OrnateTone = "violet" | "gold" | "cyan";

/** The two ends of a rim and of the fine line inside it. */
const RIMS: { readonly [K in OrnateTone]: readonly [Color3, Color3] } = {
	violet: [rgb(186, 150, 216), rgb(84, 56, 122)],
	gold: [rgb(255, 232, 176), rgb(188, 140, 74)],
	cyan: [rgb(176, 214, 255), rgb(128, 92, 190)],
};

/** The fills of the dark amethyst design, top and bottom of each surface. */
export const AMETHYST = {
	boardTop: rgb(38, 23, 56),
	boardBottom: rgb(15, 9, 25),
	panelTop: rgb(38, 24, 57),
	panelBottom: rgb(16, 10, 28),
	cellTop: rgb(60, 40, 86),
	cellBottom: rgb(27, 17, 44),
	buttonTop: rgb(88, 60, 120),
	buttonBottom: rgb(42, 26, 64),
	/** The one button that does something now. */
	actionTop: rgb(178, 130, 220),
	actionBottom: rgb(96, 60, 146),
	offTop: rgb(54, 42, 70),
	offBottom: rgb(30, 22, 42),
	shade: rgb(11, 6, 20),
	line: rgb(106, 78, 142),
};

export const ORNATE = {
	gold: rgb(255, 214, 128),
	text: rgb(248, 240, 255),
	muted: rgb(212, 192, 232),
};

/** Brushed gold: the chosen tab and the button that gives or upgrades something. */
export const BRUSHED_GOLD = {
	face: new ColorSequence(rgb(222, 178, 96), rgb(126, 86, 36)),
	rim: rgb(255, 232, 176),
};

export interface GlassLayersProps {
	readonly tone?: OrnateTone;
	readonly radius?: UDim;
	readonly zIndex?: number;
	/** The fill from top to bottom. */
	readonly top?: Color3;
	readonly bottom?: Color3;
	readonly transparency?: number;
	/** How high the surface stands, in pixels of shadow under it; 0 lies flat. */
	readonly lift?: number;
	/** 0 = a solid bright rim; closer to 1 fades it away. */
	readonly rim?: number;
	readonly thickness?: number;
	/** The painted frame that replaces all these layers once its picture is set. */
	readonly art?: UiFrameName;
	/** The height it is shown at, for a picture whose ends scale with it (buttons). */
	readonly artHeight?: number;
}

/** Put FIRST inside a frame or button: it fills the parent and never takes input. */
export function GlassLayers(props: GlassLayersProps) {
	const radius = props.radius ?? RADIUS.xlarge;
	const zIndex = props.zIndex ?? 0;
	const [from, to] = RIMS[props.tone ?? "violet"];
	const rim = props.rim ?? 0.15;
	// A see-through surface casts no shadow: the dark shape would show through it.
	const lift = (props.transparency ?? 0) > 0.1 ? 0 : (props.lift ?? 4);
	const painted = frameArt(props.art, zIndex, props.artHeight);
	if (painted !== undefined) {
		return painted;
	}
	return (
		<>
			{lift > 0 && <DropShadow radius={radius} lift={lift} zIndex={zIndex} />}
			<frame
				BackgroundColor3={COLORS.white}
				BackgroundTransparency={props.transparency ?? 0.04}
				BorderSizePixel={0}
				Size={UDim2.fromScale(1, 1)}
				ZIndex={zIndex}
			>
				<uicorner CornerRadius={radius} />
				<uigradient
					Rotation={90}
					Color={new ColorSequence(props.top ?? AMETHYST.panelTop, props.bottom ?? AMETHYST.panelBottom)}
				/>
			</frame>
			{/* Light from above, shade toward the bottom: the surface reads as deep, not flat. */}
			<frame BackgroundColor3={COLORS.white} BorderSizePixel={0} Size={UDim2.fromScale(1, 1)} ZIndex={zIndex}>
				<uicorner CornerRadius={radius} />
				<uigradient
					Rotation={90}
					Transparency={
						new NumberSequence([
							new NumberSequenceKeypoint(0, 0.93),
							new NumberSequenceKeypoint(0.28, 0.99),
							new NumberSequenceKeypoint(1, 1),
						])
					}
				/>
			</frame>
			<frame BackgroundColor3={COLORS.black} BorderSizePixel={0} Size={UDim2.fromScale(1, 1)} ZIndex={zIndex}>
				<uicorner CornerRadius={radius} />
				<uigradient
					Rotation={90}
					Transparency={
						new NumberSequence([
							new NumberSequenceKeypoint(0, 1),
							new NumberSequenceKeypoint(0.65, 0.96),
							new NumberSequenceKeypoint(1, 0.76),
						])
					}
				/>
			</frame>
			{/* The glow inside the rim, as light caught in thick glass. Only on surfaces that stand up. */}
			{lift > 0 && (
				<frame
					BackgroundTransparency={1}
					Position={new UDim2(0, 3, 0, 3)}
					Size={new UDim2(1, -6, 1, -6)}
					ZIndex={zIndex}
				>
					<uicorner CornerRadius={radius.Scale > 0 ? radius : new UDim(0, math.max(2, radius.Offset - 3))} />
					<uistroke Color={from} Thickness={4} Transparency={0.88} />
				</frame>
			)}
			{/* The lower edge in shade, as the underside of a slab that has thickness. */}
			<frame
				AnchorPoint={new Vector2(0.5, 1)}
				BackgroundColor3={COLORS.black}
				BorderSizePixel={0}
				Position={new UDim2(0.5, 0, 1, -2)}
				Size={new UDim2(0.9, 0, 0, 2)}
				ZIndex={zIndex}
			>
				<uigradient
					Transparency={
						new NumberSequence([
							new NumberSequenceKeypoint(0, 1),
							new NumberSequenceKeypoint(0.5, 0.4),
							new NumberSequenceKeypoint(1, 1),
						])
					}
				/>
			</frame>
			{/* The specular line along the top edge, fading out toward the corners. */}
			<frame
				AnchorPoint={new Vector2(0.5, 0)}
				BackgroundColor3={COLORS.white}
				BorderSizePixel={0}
				Position={new UDim2(0.5, 0, 0, 2)}
				Size={new UDim2(0.86, 0, 0, 1)}
				ZIndex={zIndex}
			>
				<uigradient
					Transparency={
						new NumberSequence([
							new NumberSequenceKeypoint(0, 1),
							new NumberSequenceKeypoint(0.5, 0.35),
							new NumberSequenceKeypoint(1, 1),
						])
					}
				/>
			</frame>
			{/* Each line has its own frame: a UIGradient would also tint a sibling UIStroke. */}
			<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} ZIndex={zIndex}>
				<uicorner CornerRadius={radius} />
				<uistroke Color={COLORS.white} Thickness={props.thickness ?? 2} Transparency={rim}>
					<uigradient Rotation={55} Color={new ColorSequence(from, to)} />
				</uistroke>
			</frame>
			<frame
				BackgroundTransparency={1}
				Position={new UDim2(0, 4, 0, 4)}
				Size={new UDim2(1, -8, 1, -8)}
				ZIndex={zIndex}
			>
				{/* A round pill's radius is a share, not pixels: taking pixels off it drew a square line inside. */}
				<uicorner CornerRadius={radius.Scale > 0 ? radius : new UDim(0, math.max(2, radius.Offset - 4))} />
				<uistroke Color={from} Thickness={1} Transparency={math.min(0.92, rim + 0.62)} />
			</frame>
		</>
	);
}

/** A small cut gem: two squares on their corners. */
export function Diamond(props: { x: number; y: number; size: number; tone?: OrnateTone; zIndex?: number }) {
	const [from, to] = RIMS[props.tone ?? "violet"];
	const zIndex = props.zIndex ?? 4;
	return (
		<frame
			AnchorPoint={new Vector2(0.5, 0.5)}
			BackgroundColor3={COLORS.white}
			BorderSizePixel={0}
			Position={new UDim2(0, props.x, 0, props.y)}
			Rotation={45}
			Size={new UDim2(0, props.size, 0, props.size)}
			ZIndex={zIndex}
		>
			<uigradient Rotation={45} Color={new ColorSequence(from, to)} />
			<frame
				AnchorPoint={new Vector2(0.5, 0.5)}
				BackgroundColor3={COLORS.white}
				BackgroundTransparency={0.45}
				BorderSizePixel={0}
				Position={UDim2.fromScale(0.5, 0.5)}
				Size={UDim2.fromScale(0.42, 0.42)}
				ZIndex={zIndex}
			/>
		</frame>
	);
}

/** A counter of one currency: its picture, its name and how much the player has. Only shows, never buys. */
export function CurrencyPill(props: {
	x: number;
	y: number;
	width: number;
	height: number;
	icon: string;
	label: string;
	value: string;
	tone: OrnateTone;
}) {
	return (
		<frame
			BackgroundTransparency={1}
			Position={new UDim2(0, props.x, 0, props.y)}
			Size={new UDim2(0, props.width, 0, props.height)}
			ZIndex={4}
		>
			<GlassLayers radius={RADIUS.round} tone={props.tone} rim={0.3} art="pill_frame" />
			<Glyph
				icon={props.icon}
				position={new UDim2(0, 10, 0, 7)}
				size={new UDim2(0, props.height - 14, 0, props.height - 14)}
				textSize={props.height - 20}
				zIndex={2}
			/>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, props.height + 2, 0, 6)}
				Size={new UDim2(1, -(props.height + 16), 0, 16)}
				Font={FONTS.body}
				Text={props.label}
				TextColor3={ORNATE.muted}
				TextScaled={true}
				ZIndex={2}
			>
				<uitextsizeconstraint MaxTextSize={15} MinTextSize={9} />
			</textlabel>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, props.height + 2, 0, 22)}
				Size={new UDim2(1, -(props.height + 16), 1, -27)}
				Font={FONTS.display}
				Text={props.value}
				TextColor3={props.tone === "gold" ? ORNATE.gold : ORNATE.text}
				TextScaled={true}
				ZIndex={2}
			>
				<uitextsizeconstraint MaxTextSize={27} MinTextSize={11} />
				<uistroke Color={COLORS.outline} Thickness={1.6} />
			</textlabel>
		</frame>
	);
}

/** The little gems on each side of a title: distance beyond the plate's edge, and size. */
const TITLE_GEMS: ReadonlyArray<readonly [number, number]> = [
	[26, 17],
	[54, 11],
	[75, 7],
];
const TITLE_HEIGHT = 52;

/**
 * The header every window shares: the title on its own plate in the middle, framed with gems. `centre` and `top` are in
 * the window's design pixels; the gems reach 79 pixels beyond each side of the plate.
 */
export function WindowTitle(props: { text: string; centre: number; top: number; width: number; height?: number }) {
	const art = frameArt("title_plate") !== undefined;
	// The painted plate is shown close to its own proportions, a little taller than the drawn one.
	const height = art ? math.max(props.height ?? TITLE_HEIGHT, TITLE_HEIGHT) : (props.height ?? TITLE_HEIGHT);
	const [pictureWidth, pictureHeight] = UI_FRAMES.title_plate.size;
	const width = art ? math.max(props.width, math.floor((height * pictureWidth) / pictureHeight)) : props.width;
	// The painted ends are wider than the drawn rim, so the text keeps further from them.
	const inset = art ? math.floor(width * 0.23) : 14;
	const half = width / 2;
	const middle = props.top + height / 2;
	return (
		<>
			<frame
				BackgroundTransparency={1}
				Position={new UDim2(0, props.centre - half, 0, props.top)}
				Size={new UDim2(0, width, 0, height)}
				ZIndex={3}
			>
				<GlassLayers
					rim={0.25}
					top={AMETHYST.cellTop}
					bottom={AMETHYST.panelBottom}
					art={art ? "title_plate" : undefined}
				/>
			</frame>
			{(art ? [] : TITLE_GEMS).map(([away, size]) => (
				<React.Fragment key={`gems_${away}`}>
					<Diamond x={props.centre - half - away} y={middle} size={size} />
					<Diamond x={props.centre + half + away} y={middle} size={size} />
				</React.Fragment>
			))}
			{!art && <Diamond x={props.centre} y={props.top} size={11} zIndex={5} />}
			{!art && <Diamond x={props.centre} y={props.top + height} size={9} zIndex={5} />}
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, props.centre - half + inset, 0, props.top + 6)}
				Size={new UDim2(0, width - inset * 2, 0, height - 12)}
				Font={FONTS.display}
				Text={props.text}
				TextColor3={COLORS.white}
				TextScaled={true}
				ZIndex={4}
			>
				<uitextsizeconstraint MaxTextSize={math.min(art ? 28 : 38, height - 14)} MinTextSize={14} />
				<uistroke Color={COLORS.outline} Thickness={2.2} />
				{/* Warm light from above. */}
				<uigradient Rotation={90} Color={new ColorSequence(rgb(255, 252, 244), rgb(236, 206, 196))} />
			</textlabel>
		</>
	);
}
