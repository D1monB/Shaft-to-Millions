// What every window drawn after a mockup shares: the blurred world and dim backdrop, the navy board with the glowing
// purple-to-blue border, the red close button with a drawn cross, and scaling the whole thing to the screen.
import { useMotion } from "@rbxts/pretty-react-hooks";
import React, { useEffect, useState } from "@rbxts/react";
import { Lighting, Workspace } from "@rbxts/services";
import { UI_ART } from "shared/config/ui/ui-art";
import { frameArt } from "./frame-art";
import { DropShadow, GlassSheen } from "./slab";
import { COLORS, MIN_TOUCH, SPRINGS, WINDOW_TRANSPARENCY } from "./theme";

function rgb(r: number, g: number, b: number): Color3 {
	return Color3.fromRGB(r, g, b);
}

/** Kept free above and below a window, in UI units, so it never sits against the top of the screen. */
export const WINDOW_SPACE = 14;
/** Roblox's top bar, which the UI keeps clear of, in screen pixels. */
export const TOP_BAR = 58;

/** The free room for a window in UI units. */
export function windowRoom(): Vector2 {
	const screen = Workspace.CurrentCamera?.ViewportSize ?? new Vector2(1376, 768);
	// The same scale rule as the UI root (ui-root.tsx): designed 760 high, between 0.7x and 1.5x.
	const uiScale = math.clamp(screen.Y / 760, 0.7, 1.5);
	return new Vector2(screen.X / uiScale - 24, (screen.Y - TOP_BAR) / uiScale - WINDOW_SPACE * 2);
}

/** A value computed from the screen; follows rotation and window resizing. */
export function useFromScreen<T>(compute: () => T): T {
	const [value, setValue] = useState(compute);
	useEffect(() => {
		const camera = Workspace.CurrentCamera;
		const connection = camera?.GetPropertyChangedSignal("ViewportSize").Connect(() => setValue(() => compute()));
		return () => connection?.Disconnect();
	}, [compute]);
	return value;
}

/**
 * The windows sit below Roblox's top bar, but their dim backdrop must reach the very top of the screen, or a bright
 * strip is left there. The backdrop grows upward by this much; whatever leaves the screen is simply not drawn.
 */
export const BACKDROP_OVERSCAN = 200;

/** The mockups show the world out of focus behind the window. */
export function useWorldBlur() {
	useEffect(() => {
		const blur = new Instance("BlurEffect");
		blur.Name = "WindowBlur";
		blur.Size = 18;
		blur.Parent = Lighting;
		return () => blur.Destroy();
	}, []);
}

export interface CloseSquareProps {
	readonly size: number;
	/** Distance from the window's right and top edges. */
	readonly right: number;
	readonly y: number;
	readonly onClose: () => void;
}

/** The red square close button, our painted one. The tap area never goes under a finger's size, even when the window is shrunk. */
export function CloseSquare(props: CloseSquareProps) {
	const hit = math.max(props.size, MIN_TOUCH + 20);
	const extra = (hit - props.size) / 2;
	return (
		<textbutton
			AnchorPoint={new Vector2(1, 0)}
			Position={new UDim2(1, -(props.right - extra), 0, props.y - extra)}
			Size={new UDim2(0, hit, 0, hit)}
			BackgroundTransparency={1}
			Text=""
			ZIndex={8}
			Event={{ Activated: props.onClose }}
		>
			<imagelabel
				AnchorPoint={new Vector2(0.5, 0.5)}
				Position={UDim2.fromScale(0.5, 0.5)}
				Size={new UDim2(0, props.size, 0, props.size)}
				BackgroundTransparency={1}
				Image={UI_ART.button_close}
				ScaleType={Enum.ScaleType.Fit}
				ZIndex={8}
			/>
		</textbutton>
	);
}

export interface MockupWindowProps extends React.PropsWithChildren {
	/** The window's size in the mockup's pixels; children are placed in the same pixels. */
	readonly size: Vector2;
	readonly corner?: number;
	readonly scale: number;
	readonly onClose: () => void;
}

/** How far the painted frame reaches outside the window, so its corner gems stay clear of what is inside. */
const ART_OUTSET = 20;

/** Backdrop and board. Everything inside is scaled together, so the mockup's proportions never drift. */
export function MockupWindow(props: MockupWindowProps) {
	const [pop, popMotion] = useMotion(0.9);
	useEffect(() => {
		popMotion.spring(1, SPRINGS.snappy);
	}, [popMotion]);
	useWorldBlur();
	const corner = new UDim(0, props.corner ?? 22);
	const art = frameArt("window_frame");
	const fade = new ColorSequence([
		new ColorSequenceKeypoint(0, rgb(170, 136, 204)),
		new ColorSequenceKeypoint(0.5, rgb(92, 66, 128)),
		new ColorSequenceKeypoint(1, rgb(150, 116, 186)),
	]);
	return (
		<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} ZIndex={10}>
			<frame
				Active={true}
				BorderSizePixel={0}
				BackgroundColor3={rgb(23, 13, 30)}
				BackgroundTransparency={0.5}
				Position={new UDim2(0, 0, 0, -BACKDROP_OVERSCAN)}
				Size={new UDim2(1, 0, 1, BACKDROP_OVERSCAN)}
				Event={{
					// A plain frame, not a button: the cursor stays an arrow. A press outside the window closes it.
					InputBegan: (_, input) => {
						if (
							input.UserInputType === Enum.UserInputType.MouseButton1 ||
							input.UserInputType === Enum.UserInputType.Touch
						) {
							props.onClose();
						}
					},
				}}
			/>
			<frame
				AnchorPoint={new Vector2(0.5, 0.5)}
				Position={UDim2.fromScale(0.5, 0.5)}
				Size={new UDim2(0, props.size.X, 0, props.size.Y)}
				BackgroundTransparency={1}
			>
				<uiscale Scale={pop.map((value) => value * props.scale)} />
				{art === undefined && <DropShadow radius={corner} lift={12} />}
				{(art === undefined ? [18, 9] : []).map((spread) => (
					<frame
						key={`halo_${spread}`}
						AnchorPoint={new Vector2(0.5, 0.5)}
						Position={UDim2.fromScale(0.5, 0.5)}
						Size={new UDim2(1, spread, 1, spread)}
						BackgroundColor3={rgb(140, 84, 200)}
						BackgroundTransparency={spread > 10 ? 0.95 : 0.88}
						BorderSizePixel={0}
					>
						<uicorner CornerRadius={new UDim(0, corner.Offset + 6)} />
					</frame>
				))}
				{/* Active, so a press on the window itself does not fall through to the backdrop. Not a button: no hand cursor. */}
				<frame
					Active={true}
					BorderSizePixel={0}
					BackgroundColor3={COLORS.white}
					BackgroundTransparency={art === undefined ? WINDOW_TRANSPARENCY : 1}
					Size={UDim2.fromScale(1, 1)}
				>
					<uicorner CornerRadius={corner} />
					<uigradient Rotation={90} Color={new ColorSequence(rgb(38, 23, 56), rgb(14, 9, 24))} />
				</frame>
				{art !== undefined && (
					<frame
						BackgroundTransparency={1}
						Position={new UDim2(0, -ART_OUTSET, 0, -ART_OUTSET)}
						Size={new UDim2(1, ART_OUTSET * 2, 1, ART_OUTSET * 2)}
					>
						{art}
					</frame>
				)}
				{art === undefined && (
					<>
						<GlassSheen radius={corner} wash={0.92} />
						{/* The border on its own frame: a UIGradient would also tint a sibling UIStroke. */}
						<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)}>
							<uicorner CornerRadius={corner} />
							<uistroke Color={COLORS.white} Thickness={2.5}>
								<uigradient Rotation={35} Color={fade} />
							</uistroke>
						</frame>
						<frame
							BackgroundTransparency={1}
							Position={new UDim2(0, 6, 0, 6)}
							Size={new UDim2(1, -12, 1, -12)}
						>
							<uicorner CornerRadius={new UDim(0, math.max(2, corner.Offset - 5))} />
							<uistroke Color={rgb(150, 116, 186)} Thickness={1} Transparency={0.72} />
						</frame>
					</>
				)}
				{props.children}
			</frame>
		</frame>
	);
}
