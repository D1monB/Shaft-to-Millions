// The scrolling backpack: six equal columns of squares, with the name of the thing under the pointer.
import React from "@rbxts/react";
import { AMETHYST, COLORS, FONTS, RADIUS } from "client/lib/ui-kit";
import type { Entry } from "./inventory-entries";
import { ItemFace } from "./item-face";

const CELL = 82;
const GAP = 8;
const COLUMNS = 6;
const MIN_ROWS = 5;
const PADDING = 6;
export const GRID_WIDTH = 546;
const FIRST_X = (GRID_WIDTH - 8 - (COLUMNS * CELL + (COLUMNS - 1) * GAP)) / 2;
const TOOLTIP_WIDTH = 184;

/** The name of the thing under the pointer, along the bottom of its square (never clipped by the scrolling grid). */
function Tooltip(props: { text: string; color: Color3; centre: number; bottom: number }) {
	const half = TOOLTIP_WIDTH / 2;
	return (
		<textlabel
			AnchorPoint={new Vector2(0.5, 1)}
			BackgroundColor3={AMETHYST.shade}
			BackgroundTransparency={0.06}
			Position={new UDim2(0, math.clamp(props.centre, half + 2, GRID_WIDTH - half - 10), 0, props.bottom)}
			Size={new UDim2(0, TOOLTIP_WIDTH, 0, 26)}
			Font={FONTS.display}
			Text={props.text}
			TextColor3={COLORS.white}
			TextScaled={true}
			ZIndex={12}
		>
			<uicorner CornerRadius={RADIUS.medium} />
			<uistroke Color={props.color} Thickness={1.5} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
			<uipadding
				PaddingTop={new UDim(0, 5)}
				PaddingBottom={new UDim(0, 5)}
				PaddingLeft={new UDim(0, 8)}
				PaddingRight={new UDim(0, 8)}
			/>
			<uitextsizeconstraint MaxTextSize={16} MinTextSize={9} />
		</textlabel>
	);
}

export interface BackpackGridProps {
	readonly entries: ReadonlyArray<Entry>;
	readonly top: number;
	readonly height: number;
	readonly chosen?: string;
	readonly hovered?: string;
	readonly onPick: (key: string) => void;
	readonly onHover: (key: string | undefined) => void;
	readonly onPress: (entry: Entry, input: InputObject) => void;
	/** While something is carried the list stands still, so a finger does not scroll it away. */
	readonly carrying: boolean;
	/** The carried thing would be taken off here. */
	readonly takesOff: boolean;
}

export function BackpackGrid(props: BackpackGridProps) {
	let tooltip: React.Element | undefined;
	const rows = math.max(MIN_ROWS, math.ceil(props.entries.size() / COLUMNS));
	const cells: React.Element[] = [];
	for (let index = 0; index < rows * COLUMNS; index++) {
		const entry = index < props.entries.size() ? props.entries[index] : undefined;
		const x = FIRST_X + (index % COLUMNS) * (CELL + GAP);
		const y = PADDING + math.floor(index / COLUMNS) * (CELL + GAP);
		if (entry !== undefined && entry.key === props.hovered) {
			tooltip = (
				<Tooltip
					key="tooltip"
					text={entry.name}
					color={entry.line ?? AMETHYST.line}
					centre={x + CELL / 2}
					bottom={y + CELL - 10}
				/>
			);
		}
		cells.push(
			<textbutton
				key={`cell_${index}`}
				AutoButtonColor={false}
				Active={entry !== undefined}
				BackgroundTransparency={1}
				Position={new UDim2(0, x, 0, y)}
				Size={new UDim2(0, CELL, 0, CELL)}
				Text=""
				ZIndex={3}
				Event={{
					Activated: () => {
						if (entry !== undefined) {
							props.onPick(entry.key);
						}
					},
					InputBegan: (_, input) => {
						if (entry !== undefined && entry.slot !== undefined) {
							props.onPress(entry, input);
						}
					},
					MouseEnter: () => props.onHover(entry?.key),
					MouseLeave: () => props.onHover(undefined),
				}}
			>
				<ItemFace entry={entry} size={CELL} chosen={entry !== undefined && entry.key === props.chosen} />
			</textbutton>,
		);
	}
	return (
		<scrollingframe
			BackgroundColor3={COLORS.success}
			BackgroundTransparency={props.takesOff ? 0.86 : 1}
			BorderSizePixel={0}
			Position={new UDim2(0, 18, 0, props.top)}
			Size={new UDim2(0, GRID_WIDTH, 0, props.height)}
			CanvasSize={new UDim2(0, 0, 0, PADDING * 2 + rows * (CELL + GAP) - GAP)}
			ScrollingDirection={Enum.ScrollingDirection.Y}
			ScrollingEnabled={!props.carrying}
			ScrollBarThickness={5}
			ScrollBarImageColor3={AMETHYST.line}
			ZIndex={3}
		>
			{cells}
			{tooltip}
		</scrollingframe>
	);
}
