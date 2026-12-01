// The game's signature surface, taken from the developer's concept art: a dark slab with a neon outline that fades
// from purple to blue and a faint glow around it. Menu tiles, currency, messages, boss bar and panels are all slabs.
import React from "@rbxts/react";
import { COLORS, GLASS_TRANSPARENCY, RADIUS, RAMPS, STROKE, rampSequence } from "./theme";

export interface GlassSheenProps {
	readonly radius?: UDim;
	readonly zIndex?: number;
	/** Transparency of the wash of light at the very top; closer to 1 is fainter. */
	readonly wash?: number;
}

/**
 * What makes a surface read as glass: a wash of light over the upper half and a thin bright line along the top edge.
 * It fills its parent and never takes input. Roblox cannot blur behind one panel, so the light does that work.
 */
export function GlassSheen(props: GlassSheenProps) {
	const radius = props.radius ?? RADIUS.medium;
	const zIndex = props.zIndex ?? 0;
	const wash = props.wash ?? 0.93;
	return (
		<>
			<frame BackgroundColor3={COLORS.white} BorderSizePixel={0} Size={UDim2.fromScale(1, 1)} ZIndex={zIndex}>
				<uicorner CornerRadius={radius} />
				<uigradient
					Rotation={90}
					Transparency={
						new NumberSequence([
							new NumberSequenceKeypoint(0, wash),
							new NumberSequenceKeypoint(0.45, 0.97),
							new NumberSequenceKeypoint(0.55, 1),
							new NumberSequenceKeypoint(1, 1),
						])
					}
				/>
			</frame>
			<frame
				BackgroundTransparency={1}
				Position={new UDim2(0, 2, 0, 2)}
				Size={new UDim2(1, -4, 1, -4)}
				ZIndex={zIndex}
			>
				<uicorner CornerRadius={radius} />
				<uistroke Color={COLORS.white} Thickness={1}>
					<uigradient
						Rotation={90}
						Transparency={
							new NumberSequence([
								new NumberSequenceKeypoint(0, 0.5),
								new NumberSequenceKeypoint(0.35, 0.92),
								new NumberSequenceKeypoint(1, 0.92),
							])
						}
					/>
				</uistroke>
			</frame>
		</>
	);
}

/** The two parts of a shadow: how far below the surface, how much wider on each side, how see-through. */
const SHADOW_LAYERS: ReadonlyArray<readonly [number, number, number]> = [
	[1.6, 2, 0.84],
	[0.8, 0, 0.62],
];

/**
 * What lifts a surface off what is behind it: a soft dark shape under it, wider and fainter at the bottom. Black only,
 * so no colour of the design changes. Put it BEFORE the surface's own layers.
 */
export function DropShadow(props: { radius: UDim; lift: number; zIndex?: number }) {
	return (
		<>
			{SHADOW_LAYERS.map(([drop, spread, transparency], index) => (
				<frame
					key={`shadow_${index}`}
					BackgroundColor3={COLORS.black}
					BackgroundTransparency={transparency}
					BorderSizePixel={0}
					Position={new UDim2(0, -spread, 0, math.floor(props.lift * drop))}
					Size={new UDim2(1, spread * 2, 1, 0)}
					ZIndex={props.zIndex ?? 0}
				>
					<uicorner CornerRadius={props.radius} />
				</frame>
			))}
		</>
	);
}

export interface SlabFaceProps {
	/** Colour of the outline and the glow. Default: the game's neon purple. */
	readonly accent?: Color3;
	readonly radius?: UDim;
	/** 0 = solid. */
	readonly transparency?: number;
	/** The soft glow around the slab. Off for small things that sit close together. */
	readonly glow?: boolean;
	readonly thickness?: number;
}

/** The look of a slab, to put FIRST inside any frame or button; it fills its parent and never takes input. */
export function SlabFace(props: SlabFaceProps) {
	const accent = props.accent ?? COLORS.frame;
	const radius = props.radius ?? RADIUS.medium;
	return (
		<>
			{/* Not under a see-through slab: the dark shape would show through its face. */}
			{(props.transparency ?? 0) <= 0.1 && <DropShadow radius={radius} lift={3} />}
			{/* The glow is a wide faint line outside the edge: a filled backing would tint the see-through fill. */}
			{props.glow !== false && (
				<frame BackgroundTransparency={1} BorderSizePixel={0} Size={UDim2.fromScale(1, 1)} ZIndex={0}>
					<uicorner CornerRadius={radius} />
					<uistroke Color={accent} Thickness={5} Transparency={0.8} />
				</frame>
			)}
			<frame
				BackgroundColor3={COLORS.white}
				BackgroundTransparency={props.transparency ?? GLASS_TRANSPARENCY}
				BorderSizePixel={0}
				Size={UDim2.fromScale(1, 1)}
				ZIndex={0}
			>
				<uicorner CornerRadius={radius} />
				<uigradient Rotation={90} Color={rampSequence(RAMPS.panel)} />
			</frame>
			<GlassSheen radius={radius} />
			{/* Shade toward the bottom gives the glass its depth. */}
			<frame BackgroundColor3={COLORS.black} BorderSizePixel={0} Size={UDim2.fromScale(1, 1)} ZIndex={0}>
				<uicorner CornerRadius={radius} />
				<uigradient
					Rotation={90}
					Transparency={
						new NumberSequence([
							new NumberSequenceKeypoint(0, 1),
							new NumberSequenceKeypoint(0.6, 0.96),
							new NumberSequenceKeypoint(1, 0.8),
						])
					}
				/>
			</frame>
			{/* The outline sits on its own frame: a UIGradient would also tint a sibling UIStroke. */}
			<frame BackgroundTransparency={1} BorderSizePixel={0} Size={UDim2.fromScale(1, 1)} ZIndex={0}>
				<uicorner CornerRadius={radius} />
				<uistroke Color={COLORS.white} Thickness={props.thickness ?? STROKE.thick}>
					<uigradient Rotation={20} Color={new ColorSequence(accent, accent.Lerp(COLORS.white, 0.2))} />
				</uistroke>
			</frame>
		</>
	);
}
