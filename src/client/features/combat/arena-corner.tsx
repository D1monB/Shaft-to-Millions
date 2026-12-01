// The top-left corner of the fight screen: the way out and how much essence the player has.
import React, { useState } from "@rbxts/react";
import { t } from "client/lib/i18n";
import { AMETHYST, COLORS, Diamond, FONTS, GlassLayers, ORNATE, RADIUS, frameArt } from "client/lib/ui-kit";

const WIDTH = 176;
const HEIGHT = 48;
/** The painted ends of the button, which the cross and the word stay inside of. */
const END = 28;
/** The cross, between the left end and the word. */
const CROSS_X = END + 8;
const TEXT_X = CROSS_X + 14;

/** The red button with a cross keeps it unmistakably the way out. */
export function ExitButton(props: { onClick: () => void }) {
	const [hovered, setHovered] = useState(false);
	const [pressed, setPressed] = useState(false);
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundTransparency={1}
			Size={new UDim2(0, WIDTH, 0, HEIGHT)}
			Text=""
			Event={{
				Activated: () => props.onClick(),
				MouseButton1Down: () => setPressed(true),
				MouseButton1Up: () => setPressed(false),
				MouseEnter: () => setHovered(true),
				MouseLeave: () => {
					setPressed(false);
					setHovered(false);
				},
			}}
		>
			<uiscale Scale={pressed ? 0.95 : hovered ? 1.03 : 1} />
			{frameArt("btn_red", 0, HEIGHT)}
			{/* The cross is drawn, so it does not depend on a font having the sign. */}
			{[45, -45].map((turn) => (
				<frame
					key={`cross_${turn}`}
					AnchorPoint={new Vector2(0.5, 0.5)}
					BackgroundColor3={COLORS.white}
					BorderSizePixel={0}
					Position={new UDim2(0, CROSS_X, 0, HEIGHT / 2)}
					Rotation={turn}
					Size={new UDim2(0, 18, 0, 4)}
					ZIndex={2}
				>
					<uicorner CornerRadius={RADIUS.round} />
				</frame>
			))}
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, TEXT_X, 0, 10)}
				Size={new UDim2(1, -(TEXT_X + END), 1, -20)}
				Font={FONTS.display}
				Text={t("arena.leave")}
				TextColor3={ORNATE.text}
				TextScaled={true}
				ZIndex={2}
			>
				<uitextsizeconstraint MaxTextSize={19} MinTextSize={11} />
				<uistroke Color={COLORS.outline} Thickness={2} />
			</textlabel>
		</textbutton>
	);
}

export function EssencePill(props: { text: string; y: number }) {
	return (
		<frame BackgroundTransparency={1} Position={new UDim2(0, 0, 0, props.y)} Size={new UDim2(0, 112, 0, 32)}>
			<GlassLayers
				radius={RADIUS.round}
				rim={0.2}
				lift={3}
				top={AMETHYST.cellTop}
				bottom={AMETHYST.boardBottom}
			/>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 14, 0, 0)}
				Size={new UDim2(1, -28, 1, 0)}
				Font={FONTS.display}
				Text={props.text}
				TextColor3={ORNATE.text}
				TextSize={18}
				ZIndex={2}
			>
				<uistroke Color={COLORS.outline} Thickness={2} />
			</textlabel>
			<Diamond x={2} y={16} size={11} tone="gold" />
			<Diamond x={110} y={16} size={9} />
		</frame>
	);
}
