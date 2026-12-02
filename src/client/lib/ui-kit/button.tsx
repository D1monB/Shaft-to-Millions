import { useMotion } from "@rbxts/pretty-react-hooks";
import React, { useState } from "@rbxts/react";
import { UiFrameName } from "shared/config/ui/ui-frames";
import { Gloss, Shine } from "./effects";
import { frameArt } from "./frame-art";
import { GlassSheen } from "./slab";
import {
	BUTTON_MAX_WIDTH,
	BUTTON_RAMPS,
	ButtonVariant,
	COLORS,
	DEPTH,
	DISABLED_RAMP,
	DISABLED_TEXT,
	FONTS,
	MIN_TOUCH,
	RADIUS,
	SPRINGS,
	STROKE,
	TEXT_SIZES,
	rampSequence,
} from "./theme";

export interface ButtonProps {
	readonly text: string;
	readonly onClick: () => void;
	readonly variant?: ButtonVariant;
	readonly disabled?: boolean;
	readonly order?: number;
	/** Width; defaults to the full width of the parent. */
	readonly width?: UDim;
	readonly height?: number;
	readonly textSize?: number;
	/** A light band sweeps across now and then: only for THE main action of a panel (buy, open). */
	readonly shine?: boolean;
	/** A picture other than the variant's own, e.g. a tab. */
	readonly art?: UiFrameName;
	/** Extra tap area above and below the painted button, for a window that is shrunk on a phone. */
	readonly hitSlop?: number;
}

/** The painted picture of each colour; a disabled button wears the dark one. */
const BUTTON_ART: { readonly [K in ButtonVariant]: UiFrameName } = {
	primary: "btn_green",
	success: "btn_green",
	danger: "btn_red",
	gold: "btn_gold",
	orange: "btn_gold",
	secondary: "btn_purple",
	crystal: "btn_cyan",
	slate: "btn_purple",
};

/**
 * Chunky 3D button: a gradient face with a gloss on top, a dark block under it, white outlined text.
 * The face springs down onto the block when pressed and the whole button grows a little on hover,
 * so every press feels physical. A disabled button stays visible (slate) so the player sees what exists.
 */
export function Button(props: ButtonProps) {
	const disabled = props.disabled === true;
	const ramp = disabled ? DISABLED_RAMP : BUTTON_RAMPS[props.variant ?? "primary"];
	const height = math.max(props.height ?? MIN_TOUCH, MIN_TOUCH);
	const picture = props.art ?? (disabled ? "btn_dark" : BUTTON_ART[props.variant ?? "primary"]);
	const art = frameArt(picture, 0, height);
	// The painted ends of a long button reach about a third of its height inwards; a tab's ends are plain.
	const inset = string.find(picture, "btn_tab")[0] !== undefined ? 8 : math.floor(height * 0.35);
	const [hovered, setHovered] = useState(false);
	const [press, pressMotion] = useMotion(0);
	const [scale, scaleMotion] = useMotion(1);

	const slop = props.hitSlop ?? 0;
	const activate = () => {
		if (!disabled) {
			props.onClick();
		}
	};

	const setPressed = (pressed: boolean) => {
		pressMotion.spring(pressed && !disabled ? 1 : 0, SPRINGS.snappy);
	};
	const setHover = (value: boolean) => {
		setHovered(value);
		scaleMotion.spring(value && !disabled ? 1.03 : 1, SPRINGS.bouncy);
	};

	return (
		<frame
			BackgroundTransparency={1}
			Size={new UDim2(props.width ?? new UDim(1, 0), new UDim(0, height + DEPTH.button))}
			LayoutOrder={props.order ?? 0}
		>
			<uiscale Scale={scale} />
			{slop > 0 && (
				<textbutton
					AutoButtonColor={false}
					Active={!disabled}
					BackgroundTransparency={1}
					Position={new UDim2(0, 0, 0, -slop)}
					Size={new UDim2(1, 0, 0, height + slop * 2)}
					Text=""
					ZIndex={0}
					Event={{ Activated: activate }}
				/>
			)}
			<frame
				AnchorPoint={new Vector2(0.5, 0)}
				BackgroundTransparency={1}
				Position={UDim2.fromScale(0.5, 0)}
				Size={UDim2.fromScale(1, 1)}
			>
				{props.width === undefined && <uisizeconstraint MaxSize={new Vector2(BUTTON_MAX_WIDTH, math.huge)} />}
				{/* The dark block under the face. */}
				<frame
					BackgroundColor3={COLORS.outline}
					BackgroundTransparency={art === undefined ? 0 : 1}
					BorderSizePixel={0}
					Position={new UDim2(0, 0, 0, DEPTH.button)}
					Size={new UDim2(1, 0, 0, height)}
				>
					<uicorner CornerRadius={RADIUS.medium} />
				</frame>
				<textbutton
					AutoButtonColor={false}
					BackgroundColor3={COLORS.white}
					BackgroundTransparency={art === undefined ? 0.07 : 1}
					BorderSizePixel={0}
					Position={press.map((p) => new UDim2(0, 0, 0, p * (DEPTH.button - 1)))}
					Size={new UDim2(1, 0, 0, height)}
					Text=""
					ClipsDescendants={props.shine === true && !disabled}
					Active={!disabled}
					Event={{
						Activated: activate,
						MouseButton1Down: () => setPressed(true),
						MouseButton1Up: () => setPressed(false),
						MouseEnter: () => setHover(true),
						MouseLeave: () => {
							setPressed(false);
							setHover(false);
						},
					}}
				>
					<uicorner CornerRadius={RADIUS.medium} />
					{art ?? (
						<>
							<uistroke
								Color={COLORS.outline}
								Thickness={STROKE.thick}
								ApplyStrokeMode={Enum.ApplyStrokeMode.Border}
							/>
							{/* A white face times the gradient shows the ramp exactly; hover lifts it toward white. */}
							<uigradient Rotation={90} Color={rampSequence(ramp, hovered && !disabled ? 0.12 : 0)} />
							<Gloss zIndex={2} />
							<GlassSheen radius={RADIUS.medium} zIndex={2} wash={0.92} />
						</>
					)}
					{props.shine === true && !disabled && <Shine zIndex={2} />}
					<textlabel
						BackgroundTransparency={1}
						Size={new UDim2(1, -inset * 2, 1, -8)}
						Position={new UDim2(0, inset, 0, 4)}
						Font={FONTS.display}
						Text={props.text}
						TextColor3={disabled ? DISABLED_TEXT : COLORS.white}
						TextScaled={true}
						TextWrapped={true}
						ZIndex={3}
					>
						<uitextsizeconstraint MaxTextSize={props.textSize ?? TEXT_SIZES.body} MinTextSize={10} />
						<uistroke Color={COLORS.outline} Thickness={2} />
					</textlabel>
				</textbutton>
			</frame>
		</frame>
	);
}
