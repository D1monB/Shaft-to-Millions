// HUD building blocks: square stat tiles, coloured dock buttons and the round badges that stick out of capsules.
import { useMotion } from "@rbxts/pretty-react-hooks";
import React, { useState } from "@rbxts/react";
import { Gloss } from "./effects";
import { Glyph } from "./glyph";
import { SlabFace } from "./slab";
import {
	BUTTON_RAMPS,
	ButtonVariant,
	COLORS,
	DEPTH,
	FONTS,
	RADIUS,
	Ramp,
	SPRINGS,
	STROKE,
	TEXT_SIZES,
	Tone,
	rampSequence,
	toneColor,
} from "./theme";

export const STAT_TILE_SIZE = 48;

export interface StatTileProps {
	readonly icon: string;
	/** Short value under the icon, e.g. "16" or "1/3". */
	readonly value: string;
	/** Full explanation shown on hover (PC) or tap (phone). */
	readonly tooltip: string;
	readonly tone?: Tone;
	readonly order?: number;
}

/** A small square slab: an icon and a short value. The full text opens under it on hover or tap. */
export function StatTile(props: StatTileProps) {
	const [open, setOpen] = useState(false);
	const [scale, scaleMotion] = useMotion(1);
	const show = (value: boolean) => {
		setOpen(value);
		scaleMotion.spring(value ? 1.07 : 1, SPRINGS.bouncy);
	};
	const size = STAT_TILE_SIZE;
	return (
		<frame
			BackgroundTransparency={1}
			Size={new UDim2(0, size, 0, size)}
			LayoutOrder={props.order ?? 0}
			// Raised while the tooltip is open, so it is drawn over the neighbouring tiles.
			ZIndex={open ? 5 : 1}
		>
			<uiscale Scale={scale} />
			<textbutton
				AutoButtonColor={false}
				BackgroundTransparency={1}
				Size={UDim2.fromScale(1, 1)}
				Text=""
				Event={{
					MouseEnter: () => show(true),
					MouseLeave: () => show(false),
					// Phones have no hover: a tap toggles the explanation.
					Activated: () => show(!open),
				}}
			>
				<SlabFace glow={open} />
				<Glyph
					icon={props.icon}
					position={new UDim2(0, 0, 0, 2)}
					size={new UDim2(1, 0, 0, 28)}
					textSize={21}
					zIndex={2}
				/>
				<textlabel
					BackgroundTransparency={1}
					Position={new UDim2(0, 3, 1, -20)}
					Size={new UDim2(1, -6, 0, 18)}
					Font={FONTS.display}
					Text={props.value}
					TextColor3={toneColor(props.tone ?? "normal")}
					TextScaled={true}
					ZIndex={3}
				>
					<uitextsizeconstraint MaxTextSize={14} MinTextSize={9} />
					<uistroke Color={COLORS.outline} Thickness={2} />
				</textlabel>
			</textbutton>
			{open && (
				<frame
					AnchorPoint={new Vector2(1, 0)}
					Position={new UDim2(1, 0, 1, 10)}
					Size={new UDim2(0, 0, 0, 0)}
					AutomaticSize={Enum.AutomaticSize.XY}
					BackgroundColor3={COLORS.outline}
					BackgroundTransparency={0.05}
					ZIndex={6}
				>
					<uicorner CornerRadius={RADIUS.medium} />
					<uistroke Color={COLORS.gold} Thickness={STROKE.thin} />
					<uipadding
						PaddingLeft={new UDim(0, 12)}
						PaddingRight={new UDim(0, 12)}
						PaddingTop={new UDim(0, 7)}
						PaddingBottom={new UDim(0, 7)}
					/>
					<textlabel
						BackgroundTransparency={1}
						Size={new UDim2(0, 0, 0, 0)}
						AutomaticSize={Enum.AutomaticSize.XY}
						Font={FONTS.body}
						Text={`${props.icon}  ${props.tooltip}`}
						TextSize={TEXT_SIZES.body}
						TextColor3={COLORS.text}
						TextXAlignment={Enum.TextXAlignment.Right}
						ZIndex={7}
					/>
				</frame>
			)}
		</frame>
	);
}

export const MENU_BUTTON_SIZE = 64;

export interface MenuButtonProps {
	readonly icon: string;
	readonly label: string;
	readonly onClick: () => void;
	readonly order?: number;
	readonly variant?: ButtonVariant;
	/** Side of the square in design units. */
	readonly size?: number;
}

/**
 * A menu tile from the concept art: a dark slab whose neon outline has the section's colour, a big icon and a short
 * caption inside.
 */
export function MenuButton(props: MenuButtonProps) {
	const [scale, scaleMotion] = useMotion(1);
	const size = props.size ?? MENU_BUTTON_SIZE;
	const ramp = BUTTON_RAMPS[props.variant ?? "secondary"];
	// Quiet tools keep the plain purple outline; the others glow in their own colour.
	const accent = props.variant === "secondary" || props.variant === "slate" ? COLORS.glow : ramp.top;
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(0, size, 0, size)} LayoutOrder={props.order ?? 0}>
			<uiscale Scale={scale} />
			<textbutton
				AutoButtonColor={false}
				BackgroundTransparency={1}
				Size={UDim2.fromScale(1, 1)}
				Text=""
				Event={{
					Activated: props.onClick,
					MouseEnter: () => scaleMotion.spring(1.07, SPRINGS.bouncy),
					MouseLeave: () => scaleMotion.spring(1, SPRINGS.bouncy),
					MouseButton1Down: () => scaleMotion.spring(0.92, SPRINGS.snappy),
					MouseButton1Up: () => scaleMotion.spring(1, SPRINGS.bouncy),
				}}
			>
				<SlabFace accent={accent} radius={RADIUS.large} />
				<Glyph
					icon={props.icon}
					position={new UDim2(0, 0, 0, 3)}
					size={new UDim2(1, 0, 1, -22)}
					textSize={math.floor(size * 0.46)}
					zIndex={2}
				/>
				<textlabel
					BackgroundTransparency={1}
					Position={new UDim2(0, 2, 1, -21)}
					Size={new UDim2(1, -4, 0, 19)}
					Font={FONTS.display}
					Text={props.label}
					TextColor3={COLORS.white}
					TextScaled={true}
					ZIndex={3}
				>
					<uitextsizeconstraint MaxTextSize={14} MinTextSize={9} />
					<uistroke Color={COLORS.outline} Thickness={2} />
				</textlabel>
			</textbutton>
		</frame>
	);
}

export const MENU_PILL_WIDTH = 176;
const MENU_PILL_HEIGHT = 42;

/** A wide menu button from the mockup: the section's colour, an icon on the left and its name. */
export function MenuPill(props: MenuButtonProps) {
	const [scale, scaleMotion] = useMotion(1);
	const [press, pressMotion] = useMotion(0);
	const height = MENU_PILL_HEIGHT;
	return (
		<frame
			BackgroundTransparency={1}
			Size={new UDim2(0, MENU_PILL_WIDTH, 0, height + DEPTH.button)}
			LayoutOrder={props.order ?? 0}
		>
			<uiscale Scale={scale} />
			<frame
				BackgroundColor3={COLORS.outline}
				BorderSizePixel={0}
				Position={new UDim2(0, 0, 0, DEPTH.button)}
				Size={new UDim2(1, 0, 0, height)}
			>
				<uicorner CornerRadius={RADIUS.medium} />
			</frame>
			<textbutton
				AutoButtonColor={false}
				BackgroundColor3={COLORS.white}
				BorderSizePixel={0}
				Position={press.map((p) => new UDim2(0, 0, 0, p * (DEPTH.button - 1)))}
				Size={new UDim2(1, 0, 0, height)}
				Text=""
				Event={{
					Activated: props.onClick,
					MouseEnter: () => scaleMotion.spring(1.04, SPRINGS.bouncy),
					MouseLeave: () => {
						scaleMotion.spring(1, SPRINGS.bouncy);
						pressMotion.spring(0, SPRINGS.snappy);
					},
					MouseButton1Down: () => pressMotion.spring(1, SPRINGS.snappy),
					MouseButton1Up: () => pressMotion.spring(0, SPRINGS.snappy),
				}}
			>
				<uicorner CornerRadius={RADIUS.medium} />
				<uistroke
					Color={COLORS.outline}
					Thickness={STROKE.thick}
					ApplyStrokeMode={Enum.ApplyStrokeMode.Border}
				/>
				<uigradient Rotation={90} Color={rampSequence(BUTTON_RAMPS[props.variant ?? "secondary"])} />
				<Gloss zIndex={2} />
				<Glyph
					icon={props.icon}
					position={new UDim2(0, 6, 0, 0)}
					size={new UDim2(0, 36, 1, 0)}
					textSize={24}
					zIndex={3}
				/>
				<textlabel
					BackgroundTransparency={1}
					Position={new UDim2(0, 46, 0, 0)}
					Size={new UDim2(1, -52, 1, 0)}
					Font={FONTS.display}
					Text={props.label}
					TextColor3={COLORS.white}
					TextSize={TEXT_SIZES.large - 2}
					TextXAlignment={Enum.TextXAlignment.Left}
					TextTruncate={Enum.TextTruncate.AtEnd}
					ZIndex={3}
				>
					<uistroke Color={COLORS.outline} Thickness={2} />
				</textlabel>
			</textbutton>
		</frame>
	);
}

/** A round or rounded-square badge that sticks out of the left end of a capsule (coin, backpack, target). */
export function CapsuleBadge(props: { icon: string; ramp: Ramp; size: number; round?: boolean; rotation?: number }) {
	const radius = props.round === true ? RADIUS.round : RADIUS.large;
	return (
		<frame
			AnchorPoint={new Vector2(0, 0.5)}
			Position={new UDim2(0, -16, 0.5, 0)}
			Size={new UDim2(0, props.size, 0, props.size + 4)}
			BackgroundTransparency={1}
			Rotation={props.rotation ?? 0}
			ZIndex={4}
		>
			<frame
				BackgroundColor3={COLORS.outline}
				BorderSizePixel={0}
				Position={new UDim2(0, 0, 0, 4)}
				Size={new UDim2(1, 0, 0, props.size)}
			>
				<uicorner CornerRadius={radius} />
			</frame>
			<frame BackgroundColor3={COLORS.white} BorderSizePixel={0} Size={new UDim2(1, 0, 0, props.size)}>
				<uicorner CornerRadius={radius} />
				<uistroke Color={COLORS.outline} Thickness={STROKE.thick} />
				<uigradient Rotation={90} Color={rampSequence(props.ramp)} />
				<Glyph
					icon={props.icon}
					size={new UDim2(1, 0, 1, 0)}
					font={FONTS.display}
					textSize={math.floor(props.size * 0.5)}
					textColor={Color3.fromRGB(69, 26, 3)}
					zIndex={2}
				/>
			</frame>
		</frame>
	);
}
