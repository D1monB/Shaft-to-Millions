// What a square of the inventory looks like, the same for a slot of the character and a square of the backpack:
// framed glass, the rarity's glow and bar, the picture, the level, the count and the worn mark.
import React from "@rbxts/react";
import { formatCompact } from "shared/lib/format";
import { ModelIcon } from "client/lib/model-icon";
import { AMETHYST, COLORS, Diamond, FONTS, GlassLayers, Glyph, ORNATE, RADIUS, rampSequence } from "client/lib/ui-kit";
import type { Entry } from "./inventory-entries";

/** Where the little gems of a framed slot sit: the middle of each edge. */
const GEMS: ReadonlyArray<readonly [number, number]> = [
	[0.5, 0],
	[1, 0.5],
	[0.5, 1],
	[0, 0.5],
];

export interface ItemFaceProps {
	readonly entry?: Entry;
	/** The faded picture of an empty slot, saying what goes there. */
	readonly ghost?: string;
	readonly size: number;
	readonly chosen: boolean;
	/** The carried thing belongs here. */
	readonly target?: boolean;
	/** The slots of the character carry the rune framing of the design. */
	readonly framed?: boolean;
	/** Worn things in the backpack get a mark; the slots of the character do not need it. */
	readonly showWorn?: boolean;
}

/** Put inside a button of `size` by `size` design pixels; it draws, the button takes the input. */
export function ItemFace(props: ItemFaceProps) {
	const entry = props.entry;
	// The level mark takes the top corner, so a marked picture is smaller and sits lower.
	const tagged = entry?.tag !== undefined;
	const art = math.floor(props.size * (tagged ? 0.62 : 0.74));
	// An empty square of the backpack is only a quiet socket: thirty framed glass squares drowned the real items.
	if (entry === undefined && props.ghost === undefined && !props.chosen && props.target !== true) {
		return (
			<frame
				BackgroundColor3={AMETHYST.shade}
				BackgroundTransparency={0.45}
				BorderSizePixel={0}
				Size={UDim2.fromScale(1, 1)}
				ZIndex={4}
			>
				<uicorner CornerRadius={RADIUS.xlarge} />
				<uistroke Color={AMETHYST.line} Thickness={1} Transparency={0.7} />
				<frame BackgroundColor3={COLORS.black} BorderSizePixel={0} Size={UDim2.fromScale(1, 1)} ZIndex={4}>
					<uicorner CornerRadius={RADIUS.xlarge} />
					<uigradient
						Rotation={90}
						Transparency={
							new NumberSequence([
								new NumberSequenceKeypoint(0, 0.55),
								new NumberSequenceKeypoint(0.35, 0.92),
								new NumberSequenceKeypoint(1, 1),
							])
						}
					/>
				</frame>
			</frame>
		);
	}
	const glow = props.target === true ? COLORS.success : props.chosen ? ORNATE.gold : entry?.line;
	return (
		<>
			<GlassLayers
				zIndex={4}
				tone={props.chosen ? "gold" : "violet"}
				top={AMETHYST.cellTop}
				bottom={AMETHYST.cellBottom}
				transparency={entry === undefined ? 0.25 : 0}
				rim={props.chosen ? 0 : entry === undefined ? 0.65 : 0.45}
				thickness={1.5}
			/>
			{entry?.ramp !== undefined && (
				<frame BackgroundColor3={COLORS.white} BorderSizePixel={0} Size={UDim2.fromScale(1, 1)} ZIndex={4}>
					<uicorner CornerRadius={RADIUS.xlarge} />
					<uigradient
						Rotation={90}
						Color={rampSequence(entry.ramp)}
						Transparency={
							new NumberSequence([
								new NumberSequenceKeypoint(0, 0.97),
								new NumberSequenceKeypoint(0.55, 0.86),
								new NumberSequenceKeypoint(1, 0.55),
							])
						}
					/>
				</frame>
			)}
			{/* The rim in the colour of what matters now: where to drop, what is chosen, or the rarity. */}
			{glow !== undefined && (
				<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} ZIndex={5}>
					<uicorner CornerRadius={RADIUS.xlarge} />
					<uistroke
						Color={glow}
						Thickness={props.target === true ? 4 : props.chosen ? 3 : 1.5}
						Transparency={props.chosen || props.target === true ? 0 : 0.25}
					/>
				</frame>
			)}
			{(entry !== undefined || props.ghost !== undefined) && (
				<frame
					AnchorPoint={new Vector2(0.5, 0.5)}
					BackgroundTransparency={1}
					Position={new UDim2(0.5, 0, 0.5, tagged ? 6 : -2)}
					Size={new UDim2(0, art, 0, art)}
					ZIndex={6}
				>
					{entry?.model !== undefined ? (
						<ModelIcon template={entry.model} size={UDim2.fromScale(1, 1)} zIndex={6} />
					) : (
						<Glyph
							icon={entry?.icon ?? props.ghost ?? ""}
							size={UDim2.fromScale(1, 1)}
							textSize={art * 0.72}
							zIndex={6}
						/>
					)}
				</frame>
			)}
			{entry === undefined && props.ghost !== undefined && (
				<frame
					BackgroundColor3={AMETHYST.cellBottom}
					BackgroundTransparency={0.32}
					BorderSizePixel={0}
					Position={new UDim2(0, 5, 0, 5)}
					Size={new UDim2(1, -10, 1, -10)}
					ZIndex={7}
				>
					<uicorner CornerRadius={RADIUS.large} />
				</frame>
			)}
			{entry?.tag !== undefined && (
				<textlabel
					BackgroundColor3={AMETHYST.shade}
					BackgroundTransparency={0.3}
					Position={new UDim2(0, 4, 0, 4)}
					Size={new UDim2(0, 36, 0, 16)}
					Font={FONTS.display}
					Text={entry.tag}
					TextColor3={ORNATE.text}
					TextScaled={true}
					ZIndex={8}
				>
					<uicorner CornerRadius={RADIUS.small} />
					<uipadding
						PaddingLeft={new UDim(0, 3)}
						PaddingRight={new UDim(0, 3)}
						PaddingTop={new UDim(0, 2)}
						PaddingBottom={new UDim(0, 2)}
					/>
					<uitextsizeconstraint MaxTextSize={13} MinTextSize={9} />
				</textlabel>
			)}
			{entry !== undefined && entry.count > 1 && (
				<textlabel
					AnchorPoint={new Vector2(1, 1)}
					BackgroundTransparency={1}
					Position={new UDim2(1, -7, 1, -7)}
					Size={new UDim2(1, -10, 0, 22)}
					Font={FONTS.display}
					Text={formatCompact(entry.count)}
					TextColor3={COLORS.white}
					TextSize={20}
					TextXAlignment={Enum.TextXAlignment.Right}
					ZIndex={8}
				>
					<uistroke Color={COLORS.outline} Thickness={2.2} />
				</textlabel>
			)}
			{props.framed === true &&
				GEMS.map(([x, y], index) => (
					<Diamond
						key={`gem_${index}`}
						x={x * props.size}
						y={y * props.size}
						size={index % 2 === 0 ? 8 : 7}
						tone={props.chosen ? "gold" : "violet"}
						zIndex={9}
					/>
				))}
			{entry?.line !== undefined && (
				<frame
					AnchorPoint={new Vector2(0.5, 1)}
					BackgroundColor3={entry.equipped && props.showWorn !== false ? COLORS.success : entry.line}
					BorderSizePixel={0}
					Position={new UDim2(0.5, 0, 1, -6)}
					Size={new UDim2(0.44, 0, 0, 4)}
					ZIndex={8}
				>
					<uicorner CornerRadius={RADIUS.round} />
				</frame>
			)}
		</>
	);
}
