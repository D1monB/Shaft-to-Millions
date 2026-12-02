// A centred line of outlined display text, shared by the pieces of the fight screen.
import React from "@rbxts/react";
import { COLORS, FONTS } from "client/lib/ui-kit";

export function Words(props: { text: string; size: number; color?: Color3; y: number; height?: number }) {
	return (
		<textlabel
			BackgroundTransparency={1}
			Position={new UDim2(0, 0, 0, props.y)}
			Size={new UDim2(1, 0, 0, props.height ?? props.size + 6)}
			Font={FONTS.display}
			Text={props.text}
			TextSize={props.size}
			TextColor3={props.color ?? COLORS.white}
			ZIndex={2}
		>
			<uistroke Color={COLORS.outline} Thickness={2} />
		</textlabel>
	);
}
