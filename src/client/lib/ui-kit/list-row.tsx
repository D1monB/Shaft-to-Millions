// One entry of a menu or a settings list: a glass card with its picture in a socket, the name, and a drawn arrow. It
// takes the place of the wide bright bands, so a list reads as a list.
import { useMotion } from "@rbxts/pretty-react-hooks";
import React from "@rbxts/react";
import { Glyph } from "./glyph";
import { AMETHYST, GlassLayers, ORNATE } from "./ornate";
import { COLORS, FONTS, RADIUS } from "./theme";

const HEIGHT = 58;
const SOCKET = 42;

export function ListRow(props: { icon: string; text: string; onClick: () => void; order: number }) {
	const [scale, scaleMotion] = useMotion(1);
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundTransparency={1}
			Size={new UDim2(1, -4, 0, HEIGHT)}
			LayoutOrder={props.order}
			Text=""
			Event={{
				Activated: props.onClick,
				MouseEnter: () => scaleMotion.spring(1.015, { tension: 400, friction: 20 }),
				MouseLeave: () => scaleMotion.spring(1, { tension: 400, friction: 20 }),
				MouseButton1Down: () => scaleMotion.spring(0.98, { tension: 500, friction: 26 }),
				MouseButton1Up: () => scaleMotion.spring(1.015, { tension: 400, friction: 20 }),
			}}
		>
			<uiscale Scale={scale} />
			<GlassLayers
				radius={RADIUS.large}
				rim={0.35}
				thickness={1.5}
				top={AMETHYST.cellTop}
				bottom={AMETHYST.cellBottom}
				art="row_frame"
			/>
			<frame
				BackgroundColor3={AMETHYST.shade}
				BackgroundTransparency={0.2}
				BorderSizePixel={0}
				Position={new UDim2(0, 9, 0.5, -SOCKET / 2)}
				Size={new UDim2(0, SOCKET, 0, SOCKET)}
				ZIndex={2}
			>
				<uicorner CornerRadius={RADIUS.medium} />
				<uistroke Color={AMETHYST.line} Thickness={1} />
			</frame>
			<Glyph
				icon={props.icon}
				position={new UDim2(0, 13, 0.5, -17)}
				size={new UDim2(0, 34, 0, 34)}
				textSize={25}
				zIndex={3}
			/>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, SOCKET + 22, 0, 8)}
				Size={new UDim2(1, -(SOCKET + 68), 1, -16)}
				Font={FONTS.display}
				Text={props.text}
				TextColor3={ORNATE.text}
				TextScaled={true}
				TextXAlignment={Enum.TextXAlignment.Left}
				ZIndex={3}
			>
				<uitextsizeconstraint MaxTextSize={21} MinTextSize={11} />
				<uistroke Color={COLORS.outline} Thickness={1.4} />
			</textlabel>
			{/* The arrow is drawn from two bars: the font may lack the sign. */}
			{[45, -45].map((angle) => (
				<frame
					key={`arrow_${angle}`}
					AnchorPoint={new Vector2(0.5, 0.5)}
					BackgroundColor3={ORNATE.gold}
					BorderSizePixel={0}
					Position={new UDim2(1, -26, 0.5, angle > 0 ? -4 : 4)}
					Rotation={angle}
					Size={new UDim2(0, 13, 0, 3)}
					ZIndex={3}
				>
					<uicorner CornerRadius={RADIUS.round} />
				</frame>
			))}
		</textbutton>
	);
}
