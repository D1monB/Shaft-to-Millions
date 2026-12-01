import { useMotion } from "@rbxts/pretty-react-hooks";
import React, { useEffect, useRef, useState } from "@rbxts/react";
import { useWorldBlur } from "./mockup-window";
import { AMETHYST, Diamond, GlassLayers } from "./ornate";
import { DropShadow, GlassSheen } from "./slab";
import {
	ACCENTS,
	Accent,
	COLORS,
	FONTS,
	MIN_TOUCH,
	RADIUS,
	SPRINGS,
	STROKE,
	TEXT_SIZES,
	WINDOW_TRANSPARENCY,
} from "./theme";

export interface PanelProps extends React.PropsWithChildren {
	readonly title: string;
	readonly icon?: string;
	/** Neon colour of the outline and title bar; the section's colour (pets pink, auras violet/teal...). */
	readonly accent?: Accent;
	/** Pinned under the scrolling content, always visible: THE main action (buy, open). */
	readonly footer?: React.Element;
	readonly onClose: () => void;
}

/** Wider than tall: card lists scroll left-right, so a landscape phone shows a whole row. */
const MAX_SIZE = new Vector2(820, 520);
const CORNER = new UDim(0, 22);
const RIM = new ColorSequence([
	new ColorSequenceKeypoint(0, Color3.fromRGB(170, 136, 204)),
	new ColorSequenceKeypoint(0.5, Color3.fromRGB(92, 66, 128)),
	new ColorSequenceKeypoint(1, Color3.fromRGB(150, 116, 186)),
]);
const HEADER_HEIGHT = 56;
const TITLE_PLATE_HEIGHT = 44;
/** Gems beside the title plate: distance beyond its edge, and size. */
const HEADER_GEMS: ReadonlyArray<readonly [number, number]> = [
	[18, 13],
	[38, 9],
];
const PADDING = 14;
/** The board never gets shorter than this share of the space (a loading panel with one line). */
const MIN_FRACTION = 0.3;
/** Room under the content (the list's bottom padding and a little air), in screen pixels. */
const EXTRA_PIXELS = 12;

/**
 * A translucent graphite panel in the middle of the screen with a thin neon outline, a compact title on the left and
 * a small close button on the right. It pops in with a small spring. The dim backdrop closes it when tapped, the
 * gesture players expect on phones.
 */
export function Panel(props: PanelProps) {
	const accent = ACCENTS[props.accent ?? "orange"];
	const [scale, scaleMotion] = useMotion(0.9);
	const [fade, fadeMotion] = useMotion(1);
	useEffect(() => {
		scaleMotion.spring(1, SPRINGS.snappy);
		fadeMotion.spring(0.55, SPRINGS.smooth);
	}, [scaleMotion, fadeMotion]);

	const title = props.icon !== undefined ? `${props.icon}  ${props.title}` : props.title;

	// The board shrinks to its content (feedback 2026-11-26: short panels had a big empty bottom). Measured in absolute
	// pixels on both sides, so the UI scale does not matter: wanted = board - visible list + whole list.
	const boxRef = useRef<Frame>();
	const boardRef = useRef<Frame>();
	const listRef = useRef<ScrollingFrame>();
	const layoutRef = useRef<UIListLayout>();
	const [fraction, setFraction] = useState(1);
	useEffect(() => {
		const box = boxRef.current;
		const board = boardRef.current;
		const list = listRef.current;
		const layout = layoutRef.current;
		if (box === undefined || board === undefined || list === undefined || layout === undefined) {
			return;
		}
		const measure = () => {
			const boxHeight = box.AbsoluteSize.Y;
			if (boxHeight <= 0) {
				return;
			}
			// AbsoluteCanvasSize is never smaller than the list itself, so the content is measured on its layout.
			const wanted = board.AbsoluteSize.Y - list.AbsoluteSize.Y + layout.AbsoluteContentSize.Y + EXTRA_PIXELS;
			setFraction(math.clamp(wanted / boxHeight, MIN_FRACTION, 1));
		};
		const connections = [
			layout.GetPropertyChangedSignal("AbsoluteContentSize").Connect(measure),
			box.GetPropertyChangedSignal("AbsoluteSize").Connect(measure),
		];
		measure();
		return () => connections.forEach((connection) => connection.Disconnect());
	}, []);
	useWorldBlur();
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(1, 0, 1, 0)} ZIndex={10}>
			<textbutton
				Text=""
				AutoButtonColor={false}
				BackgroundColor3={COLORS.black}
				BackgroundTransparency={fade}
				Size={new UDim2(1, 0, 1, 0)}
				Event={{ Activated: props.onClose }}
			/>
			<frame
				AnchorPoint={new Vector2(0.5, 0.5)}
				Position={new UDim2(0.5, 0, 0.5, 0)}
				Size={new UDim2(0.92, 0, 0.86, 0)}
				BackgroundTransparency={1}
				ref={boxRef}
			>
				<uiscale Scale={scale} />
				<uisizeconstraint MaxSize={MAX_SIZE} />
				<frame
					AnchorPoint={new Vector2(0.5, 0.5)}
					Position={new UDim2(0.5, 0, 0.5, 0)}
					Size={new UDim2(1, 0, fraction, 0)}
					BackgroundTransparency={1}
					ref={boardRef}
				>
					<DropShadow radius={CORNER} lift={12} />
					{/* The same halo, board and double rim as the inventory's window. */}
					<frame
						AnchorPoint={new Vector2(0.5, 0.5)}
						Position={new UDim2(0.5, 0, 0.5, 0)}
						Size={new UDim2(1, 10, 1, 10)}
						BackgroundColor3={Color3.fromRGB(140, 84, 200)}
						BackgroundTransparency={0.88}
						BorderSizePixel={0}
					>
						<uicorner CornerRadius={new UDim(0, 26)} />
					</frame>
					{/* Separate from the outlined frames: a UIGradient also tints a sibling UIStroke. */}
					<frame
						BackgroundColor3={COLORS.white}
						BackgroundTransparency={WINDOW_TRANSPARENCY}
						BorderSizePixel={0}
						Size={new UDim2(1, 0, 1, 0)}
					>
						<uicorner CornerRadius={CORNER} />
						<uigradient Rotation={90} Color={new ColorSequence(AMETHYST.boardTop, AMETHYST.boardBottom)} />
					</frame>
					<GlassSheen radius={CORNER} wash={0.92} />
					<frame BackgroundTransparency={1} Position={new UDim2(0, 6, 0, 6)} Size={new UDim2(1, -12, 1, -12)}>
						<uicorner CornerRadius={new UDim(0, 17)} />
						<uistroke Color={Color3.fromRGB(150, 116, 186)} Thickness={1} Transparency={0.72} />
					</frame>
					<frame BackgroundTransparency={1} BorderSizePixel={0} Size={new UDim2(1, 0, 1, 0)}>
						<uicorner CornerRadius={CORNER} />
						<uistroke Color={COLORS.white} Thickness={2.5}>
							<uigradient Rotation={35} Color={RIM} />
						</uistroke>
					</frame>
					<frame BackgroundTransparency={1} BorderSizePixel={0} Size={new UDim2(1, 0, 1, 0)}>
						<uipadding
							PaddingTop={new UDim(0, 12)}
							PaddingBottom={new UDim(0, PADDING)}
							PaddingLeft={new UDim(0, PADDING)}
							PaddingRight={new UDim(0, PADDING)}
						/>
						<uilistlayout
							FillDirection={Enum.FillDirection.Vertical}
							Padding={new UDim(0, 8)}
							SortOrder={Enum.SortOrder.LayoutOrder}
						/>
						<Header title={title} onClose={props.onClose} />
						<scrollingframe
							BackgroundTransparency={1}
							BorderSizePixel={0}
							Size={new UDim2(1, 0, 0, 0)}
							CanvasSize={new UDim2(0, 0, 0, 0)}
							AutomaticCanvasSize={Enum.AutomaticSize.Y}
							ScrollingDirection={Enum.ScrollingDirection.Y}
							ScrollBarThickness={4}
							ScrollBarImageColor3={accent}
							LayoutOrder={2}
							ref={listRef}
						>
							{/* Takes all the height the header and the footer leave. */}
							<uiflexitem FlexMode={Enum.UIFlexMode.Fill} />
							<uipadding PaddingRight={new UDim(0, 8)} PaddingBottom={new UDim(0, 4)} />
							<uilistlayout
								Padding={new UDim(0, 10)}
								SortOrder={Enum.SortOrder.LayoutOrder}
								ref={layoutRef}
							/>
							{props.children}
						</scrollingframe>
						{props.footer !== undefined && (
							<frame
								BackgroundTransparency={1}
								Size={new UDim2(1, 0, 0, 0)}
								AutomaticSize={Enum.AutomaticSize.Y}
								LayoutOrder={3}
							>
								<uilistlayout Padding={new UDim(0, 6)} SortOrder={Enum.SortOrder.LayoutOrder} />
								{props.footer}
							</frame>
						)}
					</frame>
				</frame>
			</frame>
		</frame>
	);
}

/** The title on its own plate in the middle, framed with gems, and the close button on the right. */
function Header(props: { title: string; onClose: () => void }) {
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(1, 0, 0, HEADER_HEIGHT)} LayoutOrder={1}>
			<frame
				AnchorPoint={new Vector2(0.5, 0)}
				BackgroundTransparency={1}
				Position={new UDim2(0.5, -14, 0, 2)}
				Size={new UDim2(0.56, 0, 0, TITLE_PLATE_HEIGHT)}
			>
				<GlassLayers rim={0.25} top={AMETHYST.cellTop} bottom={AMETHYST.panelBottom} />
				{HEADER_GEMS.map(([away, size]) => (
					<React.Fragment key={`gems_${away}`}>
						<frame BackgroundTransparency={1} Position={new UDim2(0, -away, 0.5, 0)}>
							<Diamond x={0} y={0} size={size} />
						</frame>
						<frame BackgroundTransparency={1} Position={new UDim2(1, away, 0.5, 0)}>
							<Diamond x={0} y={0} size={size} />
						</frame>
					</React.Fragment>
				))}
				<textlabel
					BackgroundTransparency={1}
					Position={new UDim2(0, 12, 0, 6)}
					Size={new UDim2(1, -24, 1, -12)}
					Font={FONTS.display}
					Text={props.title}
					TextScaled={true}
					TextColor3={COLORS.white}
					ZIndex={3}
				>
					<uitextsizeconstraint MaxTextSize={TEXT_SIZES.title + 4} MinTextSize={12} />
					<uistroke Color={COLORS.outline} Thickness={2.2} />
				</textlabel>
			</frame>
			<CloseButton onClose={props.onClose} />
		</frame>
	);
}

function CloseButton(props: { onClose: () => void }) {
	const [scale, scaleMotion] = useMotion(1);
	const size = MIN_TOUCH - 6;
	return (
		<textbutton
			AnchorPoint={new Vector2(1, 0.5)}
			Position={new UDim2(1, 0, 0.5, -2)}
			Size={new UDim2(0, size, 0, size)}
			AutoButtonColor={false}
			BackgroundColor3={Color3.fromRGB(196, 34, 66)}
			BorderSizePixel={0}
			Text=""
			Event={{
				Activated: props.onClose,
				MouseEnter: () => scaleMotion.spring(1.08, SPRINGS.bouncy),
				MouseLeave: () => scaleMotion.spring(1, SPRINGS.bouncy),
			}}
		>
			<uiscale Scale={scale} />
			<uicorner CornerRadius={RADIUS.medium} />
			<uistroke
				Color={Color3.fromRGB(240, 104, 128)}
				Thickness={STROKE.heavy}
				ApplyStrokeMode={Enum.ApplyStrokeMode.Border}
			/>
			{/* The cross is drawn with two bars: BuilderSans has no "✕" glyph and showed an empty box. */}
			{[45, -45].map((angle) => (
				<frame
					key={`bar_${angle}`}
					AnchorPoint={new Vector2(0.5, 0.5)}
					Position={new UDim2(0.5, 0, 0.5, 0)}
					Size={new UDim2(0, 16, 0, 3)}
					Rotation={angle}
					BackgroundColor3={COLORS.text}
					BorderSizePixel={0}
				>
					<uicorner CornerRadius={RADIUS.round} />
				</frame>
			))}
		</textbutton>
	);
}
