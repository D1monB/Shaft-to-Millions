// The game's signature surface, taken from the developer's concept art: a dark slab with a neon outline that fades
// from purple to blue and a faint glow around it. Menu tiles, currency, messages, boss bar and panels are all slabs.
import React from "@rbxts/react";
import { COLORS, RADIUS, RAMPS, STROKE, rampSequence } from "./theme";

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
	const accent = props.accent ?? COLORS.glow;
	const radius = props.radius ?? RADIUS.medium;
	return (
		<>
			{props.glow !== false && (
				<frame
					AnchorPoint={new Vector2(0.5, 0.5)}
					Position={new UDim2(0.5, 0, 0.5, 0)}
					Size={new UDim2(1, 7, 1, 7)}
					BackgroundColor3={accent}
					BackgroundTransparency={0.82}
					BorderSizePixel={0}
					ZIndex={0}
				>
					<uicorner CornerRadius={radius} />
				</frame>
			)}
			<frame
				BackgroundColor3={COLORS.white}
				BackgroundTransparency={props.transparency ?? 0.08}
				BorderSizePixel={0}
				Size={UDim2.fromScale(1, 1)}
				ZIndex={0}
			>
				<uicorner CornerRadius={radius} />
				<uigradient Rotation={90} Color={rampSequence(RAMPS.panel)} />
			</frame>
			{/* The outline sits on its own frame: a UIGradient would also tint a sibling UIStroke. */}
			<frame BackgroundTransparency={1} BorderSizePixel={0} Size={UDim2.fromScale(1, 1)} ZIndex={0}>
				<uicorner CornerRadius={radius} />
				<uistroke Color={COLORS.white} Thickness={props.thickness ?? STROKE.thick}>
					<uigradient Rotation={20} Color={new ColorSequence(accent, accent.Lerp(COLORS.glowBlue, 0.7))} />
				</uistroke>
			</frame>
		</>
	);
}
