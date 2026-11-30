import { useMotion } from "@rbxts/pretty-react-hooks";
import React, { useEffect, useRef, useState } from "@rbxts/react";
import {
	ACCENTS,
	Accent,
	COLORS,
	FONTS,
	GLASS_TRANSPARENCY,
	MIN_TOUCH,
	RADIUS,
	RAMPS,
	SPRINGS,
	STROKE,
	TEXT_SIZES,
	rampSequence,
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
const HEADER_HEIGHT = 46;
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
					{/* A faint halo of the accent around the board: reads as a neon glow without images. */}
					<frame
						AnchorPoint={new Vector2(0.5, 0.5)}
						Position={new UDim2(0.5, 0, 0.5, 0)}
						Size={new UDim2(1, 10, 1, 10)}
						BackgroundColor3={accent}
						BackgroundTransparency={0.85}
						BorderSizePixel={0}
					>
						<uicorner CornerRadius={new UDim(0, 22)} />
					</frame>
					{/* The glass. Separate from the outlined frame: a UIGradient also tints a sibling UIStroke. */}
					<frame
						BackgroundColor3={COLORS.white}
						BackgroundTransparency={GLASS_TRANSPARENCY}
						BorderSizePixel={0}
						Size={new UDim2(1, 0, 1, 0)}
					>
						<uicorner CornerRadius={RADIUS.xlarge} />
						<uigradient Rotation={90} Color={rampSequence(RAMPS.panel)} />
					</frame>
					<frame BackgroundTransparency={1} BorderSizePixel={0} Size={new UDim2(1, 0, 1, 0)}>
						<uicorner CornerRadius={RADIUS.xlarge} />
						<uistroke Color={COLORS.white} Thickness={STROKE.heavy}>
							<uigradient
								Rotation={25}
								Color={new ColorSequence(accent, accent.Lerp(COLORS.glowBlue, 0.7))}
							/>
						</uistroke>
						<uipadding
							PaddingTop={new UDim(0, 8)}
							PaddingBottom={new UDim(0, PADDING)}
							PaddingLeft={new UDim(0, PADDING)}
							PaddingRight={new UDim(0, PADDING)}
						/>
						<uilistlayout
							FillDirection={Enum.FillDirection.Vertical}
							Padding={new UDim(0, 8)}
							SortOrder={Enum.SortOrder.LayoutOrder}
						/>
						<Header title={title} accent={accent} onClose={props.onClose} />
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

/** Title on the left with an accent bar, close button on the right, a thin accent line under them. */
function Header(props: { title: string; accent: Color3; onClose: () => void }) {
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(1, 0, 0, HEADER_HEIGHT)} LayoutOrder={1}>
			<frame
				AnchorPoint={new Vector2(0, 0.5)}
				Position={new UDim2(0, 0, 0.5, -2)}
				Size={new UDim2(0, 4, 0, 24)}
				BackgroundColor3={props.accent}
				BorderSizePixel={0}
			>
				<uicorner CornerRadius={RADIUS.round} />
			</frame>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 14, 0, 0)}
				Size={new UDim2(1, -(14 + MIN_TOUCH + 8), 1, -4)}
				Font={FONTS.display}
				Text={props.title}
				TextSize={TEXT_SIZES.title + 2}
				TextColor3={COLORS.gold}
				TextXAlignment={Enum.TextXAlignment.Left}
				TextTruncate={Enum.TextTruncate.AtEnd}
			>
				<uistroke Color={COLORS.outline} Thickness={3} />
			</textlabel>
			<CloseButton onClose={props.onClose} />
			<frame
				AnchorPoint={new Vector2(0, 1)}
				Position={new UDim2(0, 0, 1, 0)}
				Size={new UDim2(1, 0, 0, 1)}
				BackgroundColor3={props.accent}
				BackgroundTransparency={0.6}
				BorderSizePixel={0}
			/>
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
			BackgroundColor3={COLORS.danger}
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
			<uistroke Color={COLORS.outline} Thickness={STROKE.thick} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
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
