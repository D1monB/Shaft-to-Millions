// The armory's own surfaces: stat pills, the next goal, class tiles and recipe rows. Only shows what it is given.
// Nothing here is rotated: the armory scrolls, and Roblox does not clip rotated frames.
import { useMotion } from "@rbxts/pretty-react-hooks";
import React from "@rbxts/react";
import {
	AMETHYST,
	BRUSHED_GOLD,
	COLORS,
	FONTS,
	GlassLayers,
	Glyph,
	ORNATE,
	ProgressBar,
	RADIUS,
} from "client/lib/ui-kit";

/** Room at the sides and under a surface, so the scrolling list does not cut its rim and shadow. */
const EDGE = 3;
const PILL_HEIGHT = 44;
const GOAL_HEIGHT = 60;
const TILE_HEIGHT = 54;
const TILE_GAP = 6;
const EMBLEM_SIZE = 26;
const ROW_HEIGHT = 28;
const DOT = 4;
/** The press of a class tile. */
const PRESS_SPRING = { tension: 500, friction: 24 };

function Row(props: React.PropsWithChildren<{ height: number; order: number; gap?: number }>) {
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(1, 0, 0, props.height + EDGE * 2)} LayoutOrder={props.order}>
			<uipadding
				PaddingTop={new UDim(0, EDGE)}
				PaddingBottom={new UDim(0, EDGE)}
				PaddingLeft={new UDim(0, EDGE)}
				PaddingRight={new UDim(0, EDGE)}
			/>
			<uilistlayout
				FillDirection={Enum.FillDirection.Horizontal}
				Padding={new UDim(0, props.gap ?? 10)}
				SortOrder={Enum.SortOrder.LayoutOrder}
			/>
			{props.children}
		</frame>
	);
}

export interface StatPillSpec {
	readonly icon: string;
	readonly value: string;
	readonly label: string;
	readonly tone: "cyan" | "gold";
}

/** Icon and big number first, the word after them. */
function StatPill(props: StatPillSpec & { order: number }) {
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(0, 210, 1, 0)} LayoutOrder={props.order}>
			<GlassLayers radius={RADIUS.round} tone={props.tone} rim={0.2} top={AMETHYST.cellTop} lift={3} />
			<Glyph
				icon={props.icon}
				position={new UDim2(0, 12, 0, 7)}
				size={new UDim2(0, 30, 0, 30)}
				textSize={22}
				textColor={ORNATE.text}
				zIndex={2}
			/>
			<frame
				BackgroundTransparency={1}
				Position={new UDim2(0, 50, 0, 0)}
				Size={new UDim2(1, -62, 1, 0)}
				ZIndex={2}
			>
				<uilistlayout
					FillDirection={Enum.FillDirection.Horizontal}
					VerticalAlignment={Enum.VerticalAlignment.Center}
					Padding={new UDim(0, 8)}
					SortOrder={Enum.SortOrder.LayoutOrder}
				/>
				<textlabel
					AutomaticSize={Enum.AutomaticSize.X}
					BackgroundTransparency={1}
					Size={new UDim2(0, 0, 1, 0)}
					Font={FONTS.display}
					Text={props.value}
					TextColor3={props.tone === "gold" ? ORNATE.gold : ORNATE.text}
					TextSize={25}
					LayoutOrder={1}
				>
					<uistroke Color={COLORS.outline} Thickness={2} />
				</textlabel>
				<textlabel
					BackgroundTransparency={1}
					Size={new UDim2(0, 0, 1, 0)}
					Font={FONTS.body}
					Text={props.label}
					TextColor3={ORNATE.muted}
					TextSize={14}
					TextTruncate={Enum.TextTruncate.AtEnd}
					TextXAlignment={Enum.TextXAlignment.Left}
					LayoutOrder={2}
				>
					<uiflexitem FlexMode={Enum.UIFlexMode.Fill} />
				</textlabel>
			</frame>
		</frame>
	);
}

export function StatPills(props: { pills: ReadonlyArray<StatPillSpec>; order: number }) {
	return (
		<Row height={PILL_HEIGHT} order={props.order}>
			{props.pills.map((pill, index) => (
				<StatPill
					key={pill.tone}
					icon={pill.icon}
					value={pill.value}
					label={pill.label}
					tone={pill.tone}
					order={index}
				/>
			))}
		</Row>
	);
}

/** A sunk square that holds a weapon's picture, rimmed in the given colour. */
export function IconSocket(props: { icon: string; color: Color3; size: number; position?: UDim2 }) {
	return (
		<frame
			BackgroundTransparency={1}
			Position={props.position}
			Size={new UDim2(0, props.size, 0, props.size)}
			ZIndex={2}
		>
			<GlassLayers top={AMETHYST.shade} bottom={AMETHYST.cellTop} lift={0} rim={0.7} radius={RADIUS.large} />
			{/* The rarity colour glows inside the socket; its rims have their own frames. */}
			<frame BackgroundTransparency={1} Position={new UDim2(0, 2, 0, 2)} Size={new UDim2(1, -4, 1, -4)}>
				<uicorner CornerRadius={RADIUS.medium} />
				<uistroke Color={props.color} Thickness={2} />
			</frame>
			<frame BackgroundTransparency={1} Position={new UDim2(0, 5, 0, 5)} Size={new UDim2(1, -10, 1, -10)}>
				<uicorner CornerRadius={RADIUS.medium} />
				<uistroke Color={props.color} Thickness={3} Transparency={0.75} />
			</frame>
			<Glyph
				icon={props.icon}
				position={new UDim2(0, 6, 0, 6)}
				size={new UDim2(1, -12, 1, -12)}
				textSize={math.floor(props.size * 0.55)}
				textColor={ORNATE.text}
				zIndex={3}
			/>
		</frame>
	);
}

/** The next weapon to forge: the one gold-trimmed card above the class strip. */
export function GoalCard(props: { icon: string; text: string; order: number }) {
	return (
		<Row height={GOAL_HEIGHT} order={props.order}>
			<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)}>
				<GlassLayers tone="gold" rim={0} thickness={2.5} top={AMETHYST.cellTop} lift={3} />
				<frame BackgroundTransparency={1} Position={new UDim2(0, -2, 0, -2)} Size={new UDim2(1, 4, 1, 4)}>
					<uicorner CornerRadius={RADIUS.xlarge} />
					<uistroke Color={ORNATE.gold} Thickness={3} Transparency={0.75} />
				</frame>
				<IconSocket icon={props.icon} color={ORNATE.gold} size={46} position={new UDim2(0, 10, 0, 7)} />
				<textlabel
					BackgroundTransparency={1}
					Position={new UDim2(0, 68, 0, 14)}
					Size={new UDim2(1, -82, 1, -28)}
					Font={FONTS.display}
					Text={props.text}
					TextColor3={ORNATE.gold}
					TextScaled={true}
					TextXAlignment={Enum.TextXAlignment.Left}
					ZIndex={2}
				>
					<uitextsizeconstraint MaxTextSize={22} MinTextSize={12} />
					<uistroke Color={COLORS.outline} Thickness={2} />
				</textlabel>
			</frame>
		</Row>
	);
}

export interface ClassTile {
	readonly key: string;
	readonly icon: string;
}

function Tile(props: { tile: ClassTile; chosen: boolean; width: UDim; order: number; onClick: () => void }) {
	const [scale, scaleMotion] = useMotion(1);
	return (
		<textbutton
			key={props.tile.key}
			AutoButtonColor={false}
			BackgroundTransparency={1}
			Size={new UDim2(props.width, new UDim(1, 0))}
			Text=""
			LayoutOrder={props.order}
			Event={{
				Activated: props.onClick,
				MouseButton1Down: () => scaleMotion.spring(0.94, PRESS_SPRING),
				MouseButton1Up: () => scaleMotion.spring(1, PRESS_SPRING),
				MouseLeave: () => scaleMotion.spring(1, PRESS_SPRING),
			}}
		>
			<uiscale Scale={scale} />
			{props.chosen ? (
				<GlassLayers
					tone="gold"
					radius={RADIUS.large}
					top={BRUSHED_GOLD.face.Keypoints[0].Value}
					bottom={BRUSHED_GOLD.face.Keypoints[1].Value}
					transparency={0}
					rim={0}
					thickness={2.5}
					lift={3}
				/>
			) : (
				<GlassLayers
					radius={RADIUS.large}
					top={AMETHYST.cellTop}
					bottom={AMETHYST.panelBottom}
					rim={0.35}
					lift={3}
				/>
			)}
			{/* A lit strip under the chosen tile, so the choice does not rest on colour alone. */}
			{props.chosen && (
				<frame
					AnchorPoint={new Vector2(0.5, 1)}
					BackgroundColor3={BRUSHED_GOLD.rim}
					BorderSizePixel={0}
					Position={new UDim2(0.5, 0, 1, -5)}
					Size={new UDim2(0.5, 0, 0, 3)}
					ZIndex={2}
				>
					<uicorner CornerRadius={RADIUS.round} />
				</frame>
			)}
			<Glyph
				icon={props.tile.icon}
				position={new UDim2(0, 4, 0, 8)}
				size={new UDim2(1, -8, 1, -18)}
				textSize={26}
				textColor={ORNATE.text}
				zIndex={2}
			/>
		</textbutton>
	);
}

/** All weapon classes in one strip of equal glass tiles. */
export function ClassStrip(props: {
	tiles: ReadonlyArray<ClassTile>;
	selected: string;
	onSelect: (key: string) => void;
	order: number;
}) {
	const count = math.max(1, props.tiles.size());
	const width = new UDim(1 / count, -(TILE_GAP * (count - 1)) / count);
	return (
		// A stable name lets automated UI checks find a tab by path (Tabs.<key>).
		<frame
			key="Tabs"
			BackgroundTransparency={1}
			Size={new UDim2(1, 0, 0, TILE_HEIGHT + EDGE * 3)}
			LayoutOrder={props.order}
		>
			<uipadding
				PaddingTop={new UDim(0, EDGE)}
				PaddingBottom={new UDim(0, EDGE * 2)}
				PaddingLeft={new UDim(0, EDGE)}
				PaddingRight={new UDim(0, EDGE)}
			/>
			<uilistlayout
				FillDirection={Enum.FillDirection.Horizontal}
				Padding={new UDim(0, TILE_GAP)}
				SortOrder={Enum.SortOrder.LayoutOrder}
			/>
			{props.tiles.map((tile, index) => (
				<Tile
					key={tile.key}
					tile={tile}
					chosen={tile.key === props.selected}
					width={width}
					order={index}
					onClick={() => props.onSelect(tile.key)}
				/>
			))}
		</frame>
	);
}

/** A small plate for one fact about a weapon. */
export function Plaque(props: { text: string; order: number; color?: Color3 }) {
	return (
		<textlabel
			AutomaticSize={Enum.AutomaticSize.X}
			BackgroundColor3={AMETHYST.shade}
			BorderSizePixel={0}
			Size={new UDim2(0, 0, 0, 26)}
			Font={FONTS.bodyBold}
			Text={props.text}
			TextColor3={props.color ?? ORNATE.text}
			TextSize={15}
			LayoutOrder={props.order}
		>
			<uicorner CornerRadius={RADIUS.small} />
			<uistroke ApplyStrokeMode={Enum.ApplyStrokeMode.Border} Color={AMETHYST.line} Thickness={1.5} />
			<uipadding PaddingLeft={new UDim(0, 10)} PaddingRight={new UDim(0, 10)} />
		</textlabel>
	);
}

type Point = readonly [number, number];
type Stroke = readonly [Point, Point];

/** Lines of the two marks, in the emblem's pixels. */
const CHECK: ReadonlyArray<Stroke> = [
	[
		[7, 13],
		[11, 18],
	],
	[
		[11, 18],
		[19, 8],
	],
];
const CROSS: ReadonlyArray<Stroke> = [
	[
		[8, 8],
		[18, 18],
	],
	[
		[18, 8],
		[8, 18],
	],
];

/** A slanted line as a run of round dots: a rotated bar would show outside the scrolling list. */
function dots([[fromX, fromY], [toX, toY]]: Stroke): Point[] {
	const steps = math.ceil(math.max(math.abs(toX - fromX), math.abs(toY - fromY)) / 1.5);
	const points: Point[] = [];
	for (let i = 0; i <= steps; i++) {
		points.push([fromX + ((toX - fromX) * i) / steps, fromY + ((toY - fromY) * i) / steps]);
	}
	return points;
}

/** Met or missing: a green gem with a check or a red one with a cross. */
function Emblem(props: { met: boolean }) {
	const light = props.met ? COLORS.success : COLORS.danger;
	const dark = props.met ? COLORS.successDark : COLORS.danger.Lerp(COLORS.black, 0.45);
	return (
		<frame
			BackgroundTransparency={1}
			Position={new UDim2(0, 0, 0.5, -EMBLEM_SIZE / 2)}
			Size={new UDim2(0, EMBLEM_SIZE, 0, EMBLEM_SIZE)}
		>
			<frame BackgroundColor3={COLORS.white} BorderSizePixel={0} Size={UDim2.fromScale(1, 1)}>
				<uicorner CornerRadius={RADIUS.medium} />
				<uigradient Rotation={90} Color={new ColorSequence(light, dark)} />
			</frame>
			<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)}>
				<uicorner CornerRadius={RADIUS.medium} />
				<uistroke Color={light.Lerp(COLORS.white, 0.4)} Thickness={1.5} />
			</frame>
			{(props.met ? CHECK : CROSS).map((line, lineIndex) =>
				dots(line).map(([x, y], index) => (
					<frame
						key={`dot_${lineIndex}_${index}`}
						AnchorPoint={new Vector2(0.5, 0.5)}
						BackgroundColor3={COLORS.white}
						BorderSizePixel={0}
						Position={new UDim2(0, x, 0, y)}
						Size={new UDim2(0, DOT, 0, DOT)}
						ZIndex={2}
					>
						<uicorner CornerRadius={RADIUS.round} />
					</frame>
				)),
			)}
		</frame>
	);
}

export interface RequirementSpec {
	readonly key: string;
	readonly text: string;
	readonly have: number;
	readonly wanted: number;
	/** Colour of the have/need bar: what is being collected. */
	readonly color: Color3;
}

export function RequirementRow(props: RequirementSpec & { order: number }) {
	const met = props.have >= props.wanted;
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(1, 0, 0, ROW_HEIGHT)} LayoutOrder={props.order}>
			<Emblem met={met} />
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, EMBLEM_SIZE + 10, 0, 4)}
				Size={new UDim2(0.55, -(EMBLEM_SIZE + 18), 1, -8)}
				Font={FONTS.bodyBold}
				Text={props.text}
				TextColor3={met ? ORNATE.text : ORNATE.muted}
				TextScaled={true}
				TextXAlignment={Enum.TextXAlignment.Left}
			>
				<uitextsizeconstraint MaxTextSize={17} MinTextSize={11} />
				<uistroke Color={COLORS.outline} Thickness={1.5} />
			</textlabel>
			<frame BackgroundTransparency={1} Position={new UDim2(0.55, 0, 0.5, -6)} Size={new UDim2(0.45, -4, 0, 12)}>
				<ProgressBar
					progress={props.wanted > 0 ? props.have / props.wanted : 1}
					color={props.color}
					height={12}
				/>
			</frame>
		</frame>
	);
}
