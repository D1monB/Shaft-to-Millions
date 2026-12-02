// One pickaxe card of the hotbar (redesigned, decision 068): the 3D pickaxe on a gradient in its tier's colour, the
// number key, a tier badge; the chosen one rises with a glowing gold frame.
import React from "@rbxts/react";
import { PickaxeDef } from "shared/config/gear/pickaxes";
import { ModelIcon, pickaxeTemplate } from "client/lib/model-icon";
import {
	BRUSHED_GOLD,
	COLORS,
	Diamond,
	FONTS,
	GlassLayers,
	RADIUS,
	TEXT_SIZES,
	useHoverScale,
} from "client/lib/ui-kit";

/** Tier 1..5: brown, green, blue, purple, gold. */
const TIER_COLORS: ReadonlyArray<Color3> = [
	Color3.fromRGB(150, 105, 70),
	Color3.fromRGB(70, 170, 90),
	Color3.fromRGB(177, 108, 230),
	Color3.fromRGB(160, 90, 230),
	Color3.fromRGB(235, 170, 40),
];
/** How far the chosen card rises above the others. */
export const CHOSEN_LIFT = 8;

export interface HotbarSlotProps {
	readonly def: PickaxeDef;
	readonly index: number;
	readonly size: number;
	readonly keyLabel: string | undefined;
	readonly chosen: boolean;
	readonly onClick: () => void;
}

export function HotbarSlot(props: HotbarSlotProps) {
	const tier = TIER_COLORS[math.clamp(props.def.tier, 1, TIER_COLORS.size()) - 1];
	const template = pickaxeTemplate(props.def.tool);
	const size = props.size;
	const [hoverScale, hoverEvents] = useHoverScale();
	return (
		<frame BackgroundTransparency={1} Size={UDim2.fromOffset(size, size + CHOSEN_LIFT)} LayoutOrder={props.index}>
			<textbutton
				Text=""
				AutoButtonColor={false}
				Position={UDim2.fromOffset(0, props.chosen ? 0 : CHOSEN_LIFT)}
				Size={UDim2.fromOffset(size, size)}
				BackgroundTransparency={1}
				Event={{ ...hoverEvents, Activated: props.onClick }}
			>
				<uiscale Scale={hoverScale} />
				<GlassLayers
					radius={RADIUS.medium}
					tone={props.chosen ? "gold" : "violet"}
					top={tier}
					bottom={tier.Lerp(Color3.fromRGB(19, 16, 22), 0.75)}
					transparency={0}
					rim={props.chosen ? 0 : 0.4}
					thickness={props.chosen ? 3.5 : 2}
				/>
				{props.chosen && <Diamond x={size / 2} y={0} size={10} tone="gold" />}
				{template !== undefined ? (
					<ModelIcon template={template} size={new UDim2(1, -6, 1, -6)} position={UDim2.fromOffset(3, 3)} />
				) : (
					<textlabel
						BackgroundTransparency={1}
						Size={UDim2.fromScale(1, 1)}
						Text="⛏"
						TextScaled={true}
						ZIndex={2}
					/>
				)}
				{props.keyLabel !== undefined && (
					<textlabel
						BackgroundColor3={COLORS.outline}
						BackgroundTransparency={0.2}
						Position={UDim2.fromOffset(3, 3)}
						Size={UDim2.fromOffset(16, 16)}
						Font={FONTS.display}
						Text={props.keyLabel}
						TextSize={TEXT_SIZES.small - 1}
						TextColor3={props.chosen ? BRUSHED_GOLD.rim : COLORS.white}
						ZIndex={5}
					>
						<uicorner CornerRadius={RADIUS.small} />
					</textlabel>
				)}
				<textlabel
					AnchorPoint={new Vector2(1, 1)}
					BackgroundColor3={tier}
					Position={new UDim2(1, -3, 1, -3)}
					Size={UDim2.fromOffset(22, 14)}
					Font={FONTS.display}
					Text={`T${props.def.tier}`}
					TextSize={11}
					TextColor3={COLORS.white}
					ZIndex={3}
				>
					<uicorner CornerRadius={RADIUS.small} />
					<uistroke Color={COLORS.outline} Thickness={1} />
				</textlabel>
			</textbutton>
		</frame>
	);
}
