// One of the big touch buttons of a fight: a layered glass slot with its icon, cooldown shade and keyboard key.
import React, { useEffect, useState } from "@rbxts/react";
import { UserInputService } from "@rbxts/services";
import { AMETHYST, BRUSHED_GOLD, COLORS, Diamond, FONTS, GlassLayers, Glyph, ORNATE, RADIUS } from "client/lib/ui-kit";
import { Wait } from "./combat-controller";

export interface AbilityButtonProps {
	readonly icon: string;
	readonly size: number;
	/** Offset of the button's bottom-right corner from the screen's bottom-right corner. */
	readonly right: number;
	readonly bottom: number;
	readonly accent: Color3;
	/** The main attack: gold trim and gems, so the thumb finds it at once. */
	readonly main?: boolean;
	/** The keyboard key, shown only on a computer. */
	readonly keyName?: string;
	readonly wait?: Wait;
	readonly onDown: (input: InputObject) => void;
}

/**
 * The dark cover that drains while a skill recharges. Only this part re-renders, and only while it is counting: the
 * buttons themselves are many layers and must not be rebuilt ten times a second.
 */
function CooldownShade(props: { wait?: Wait; size: number }) {
	const endsAt = props.wait?.until ?? 0;
	const [now, setNow] = useState(os.clock());
	useEffect(() => {
		let running = true;
		setNow(os.clock());
		task.spawn(() => {
			while (running && os.clock() < endsAt) {
				task.wait(0.1);
				if (running) {
					setNow(os.clock());
				}
			}
		});
		return () => {
			running = false;
		};
	}, [endsAt]);
	const left = math.max(0, endsAt - now);
	if (left <= 0.05 || props.wait === undefined) {
		return undefined;
	}
	const share = math.clamp(left / props.wait.total, 0, 1);
	const top = share >= 0.99 ? 0 : 1;
	return (
		<frame BackgroundColor3={COLORS.black} BackgroundTransparency={0.3} Size={UDim2.fromScale(1, 1)} ZIndex={3}>
			<uicorner CornerRadius={RADIUS.xlarge} />
			{/* The shade drains from the top as the cooldown runs out. */}
			<uigradient
				Rotation={90}
				Transparency={
					new NumberSequence([
						new NumberSequenceKeypoint(0, top),
						new NumberSequenceKeypoint(math.clamp(1 - share - 0.001, 0.001, 0.998), top),
						new NumberSequenceKeypoint(math.clamp(1 - share, 0.002, 0.999), 0),
						new NumberSequenceKeypoint(1, 0),
					])
				}
			/>
			<textlabel
				BackgroundTransparency={1}
				Size={UDim2.fromScale(1, 1)}
				Font={FONTS.number}
				Text={left >= 1 ? `${math.ceil(left)}` : ""}
				TextSize={props.size * 0.4}
				TextColor3={COLORS.white}
			>
				<uistroke Color={COLORS.outline} Thickness={2} />
			</textlabel>
		</frame>
	);
}

export function AbilityButton(props: AbilityButtonProps) {
	const keyboard = UserInputService.PreferredInput === Enum.PreferredInput.KeyboardAndMouse;
	const main = props.main === true;
	const half = props.size / 2;
	return (
		<textbutton
			AnchorPoint={new Vector2(1, 1)}
			Position={new UDim2(1, -props.right, 1, -props.bottom)}
			Size={new UDim2(0, props.size, 0, props.size)}
			BackgroundTransparency={1}
			AutoButtonColor={false}
			Text=""
			Event={{
				// InputBegan fires the moment the finger touches: a fight cannot wait for the finger to lift.
				InputBegan: (_, input) => {
					if (
						input.UserInputType === Enum.UserInputType.Touch ||
						input.UserInputType === Enum.UserInputType.MouseButton1
					) {
						props.onDown(input);
					}
				},
			}}
		>
			{/* The coloured halo around the slot. */}
			<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} ZIndex={0}>
				<uicorner CornerRadius={RADIUS.xlarge} />
				<uistroke Color={props.accent} Thickness={main ? 7 : 5} Transparency={0.75} />
			</frame>
			<GlassLayers
				tone={main ? "gold" : "violet"}
				top={AMETHYST.cellTop}
				bottom={AMETHYST.boardBottom}
				thickness={main ? 3.5 : 2.5}
				rim={0}
			/>
			{/* The socket sunk into the slot, with a glow behind the icon. */}
			<frame
				BackgroundColor3={AMETHYST.shade}
				BackgroundTransparency={0.45}
				BorderSizePixel={0}
				Position={new UDim2(0, 7, 0, 7)}
				Size={new UDim2(1, -14, 1, -14)}
				ZIndex={1}
			>
				<uicorner CornerRadius={RADIUS.large} />
				<uistroke
					Color={main ? BRUSHED_GOLD.rim : props.accent}
					Thickness={1}
					Transparency={main ? 0.25 : 0.5}
				/>
			</frame>
			<frame
				AnchorPoint={new Vector2(0.5, 0.5)}
				BackgroundColor3={props.accent}
				BackgroundTransparency={0.84}
				BorderSizePixel={0}
				Position={UDim2.fromScale(0.5, 0.5)}
				Size={UDim2.fromScale(0.66, 0.66)}
				ZIndex={1}
			>
				<uicorner CornerRadius={RADIUS.round} />
			</frame>
			<Glyph
				icon={props.icon}
				position={UDim2.fromScale(0.12, 0.12)}
				size={UDim2.fromScale(0.76, 0.76)}
				textSize={props.size * 0.48}
				zIndex={2}
			/>
			{main && (
				<>
					<Diamond x={half} y={1} size={13} tone="gold" zIndex={2} />
					<Diamond x={half} y={props.size - 1} size={13} tone="gold" zIndex={2} />
					<Diamond x={1} y={half} size={9} tone="gold" zIndex={2} />
					<Diamond x={props.size - 1} y={half} size={9} tone="gold" zIndex={2} />
				</>
			)}
			<CooldownShade wait={props.wait} size={props.size} />
			{keyboard && props.keyName !== undefined && (
				<textlabel
					AnchorPoint={new Vector2(0.5, 0.5)}
					Position={new UDim2(0.5, 0, 1, 0)}
					Size={new UDim2(0, 24, 0, 20)}
					BackgroundColor3={COLORS.outline}
					Font={FONTS.display}
					Text={props.keyName}
					TextSize={14}
					TextColor3={ORNATE.gold}
					ZIndex={4}
				>
					<uicorner CornerRadius={RADIUS.small} />
					<uistroke Color={BRUSHED_GOLD.rim} Thickness={1.5} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
				</textlabel>
			)}
		</textbutton>
	);
}
