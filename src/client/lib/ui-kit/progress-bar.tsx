import { UI_ART } from "shared/config/ui/ui-art";
import { useMotion } from "@rbxts/pretty-react-hooks";
import React, { useEffect } from "@rbxts/react";
import { clampFraction } from "shared/lib/format";
import { COLORS, FONTS, SPRINGS } from "./theme";

export interface ProgressBarProps {
	/** 0..1; NaN and out-of-range values are clamped. */
	readonly progress: number;
	readonly color?: Color3;
	/** The colour at the far end, for a two-colour fill (a title, a rank). */
	readonly colorTo?: Color3;
	readonly order?: number;
	readonly height?: number;
	/** Optional text drawn on top of the bar (e.g. "12/25"). */
	readonly text?: string;
}

/** A bar picture of this source height, its round ends kept in proportion; two colours tint it left to right. */
function slice(image: string, sourceHeight: number, height: number, from?: Color3, to?: Color3) {
	return (
		<imagelabel
			BackgroundTransparency={1}
			Size={UDim2.fromScale(1, 1)}
			Image={image}
			ScaleType={Enum.ScaleType.Slice}
			SliceCenter={new Rect(24, 0, 488, sourceHeight)}
			SliceScale={height / sourceHeight}
		>
			{from !== undefined && to !== undefined && <uigradient Color={new ColorSequence(from, to)} />}
		</imagelabel>
	);
}

/** A bar that slides smoothly to the new value instead of jumping. */
export function ProgressBar(props: ProgressBarProps) {
	const target = clampFraction(props.progress);
	const [fill, fillMotion] = useMotion(target);
	useEffect(() => {
		fillMotion.spring(target, SPRINGS.smooth);
	}, [target, fillMotion]);

	const height = props.height ?? 16;
	const color = props.color ?? COLORS.success;
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(1, 0, 0, height)} LayoutOrder={props.order ?? 0}>
			{slice(UI_ART.progress_track, 41, height)}
			<frame
				BackgroundTransparency={1}
				Size={fill.map((value) => new UDim2(value, 0, 1, 0))}
				Visible={fill.map((value) => value > 0.001)}
				ClipsDescendants={true}
			>
				{/* The white picture takes the bar's colour. */}
				{slice(UI_ART.progress_fill, 45, height, color, props.colorTo ?? color.Lerp(COLORS.white, 0.25))}
			</frame>
			{props.text !== undefined && (
				<textlabel
					BackgroundTransparency={1}
					Size={new UDim2(1, 0, 1, 0)}
					Font={FONTS.display}
					Text={props.text}
					TextColor3={COLORS.white}
					TextSize={math.max(14, height - 4)}
					ZIndex={2}
				>
					<uistroke Color={COLORS.outline} Thickness={2} />
				</textlabel>
			)}
		</frame>
	);
}
