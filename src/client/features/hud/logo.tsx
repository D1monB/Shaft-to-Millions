// The game's logo at the top centre, built from text (no uploaded image yet): silver "SHAFT", small "TO", gold
// "MILLIONS", a pickaxe and gems around them. Purely decoration: it never takes input.
import { useViewport } from "@rbxts/pretty-react-hooks";
import React from "@rbxts/react";
import { ART } from "shared/config/icons";
import { Glyph } from "client/lib/ui-kit";

const NAVY = Color3.fromRGB(28, 20, 74);

function gradient(top: Color3, middle: Color3, bottom: Color3): ColorSequence {
	return new ColorSequence([
		new ColorSequenceKeypoint(0, top),
		new ColorSequenceKeypoint(0.5, middle),
		new ColorSequenceKeypoint(1, bottom),
	]);
}

const SILVER = gradient(Color3.fromRGB(255, 255, 255), Color3.fromRGB(226, 234, 255), Color3.fromRGB(150, 168, 224));
const GOLD = gradient(Color3.fromRGB(255, 244, 150), Color3.fromRGB(255, 196, 40), Color3.fromRGB(230, 118, 12));

interface WordProps {
	readonly text: string;
	readonly y: number;
	readonly size: number;
	readonly colors: ColorSequence;
}

/**
 * Two layers: a navy one underneath with a thick outline and depth, the coloured one on top. A single label cannot do
 * both, because its UIGradient would tint the outline too.
 */
function Word(props: WordProps) {
	const depth = math.ceil(props.size * 0.08);
	return (
		<>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 0, 0, props.y + depth)}
				Size={new UDim2(1, 0, 0, props.size)}
				Font={Enum.Font.LuckiestGuy}
				Text={props.text}
				TextSize={props.size}
				TextColor3={NAVY}
				ZIndex={2}
			>
				<uistroke Color={NAVY} Thickness={math.ceil(props.size * 0.1)} />
			</textlabel>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 0, 0, props.y)}
				Size={new UDim2(1, 0, 0, props.size)}
				Font={Enum.Font.LuckiestGuy}
				Text={props.text}
				TextSize={props.size}
				TextColor3={Color3.fromRGB(255, 255, 255)}
				ZIndex={3}
			>
				<uigradient Rotation={90} Color={props.colors} />
			</textlabel>
		</>
	);
}

function Decor(props: { icon: string; x: number; y: number; size: number; rotation?: number }) {
	return (
		<frame
			AnchorPoint={new Vector2(0.5, 0.5)}
			Position={new UDim2(0, props.x, 0, props.y)}
			Size={new UDim2(0, props.size, 0, props.size)}
			Rotation={props.rotation ?? 0}
			BackgroundTransparency={1}
			ZIndex={1}
		>
			<Glyph icon={props.icon} size={UDim2.fromScale(1, 1)} textSize={props.size * 0.8} />
		</frame>
	);
}

/** In UI units. A narrower screen has no room for the logo between the level badge and the currency. */
const MIN_ROOM = 1300;

/** The same scale rule as the UI root (ui-root.tsx): designed 760 high, between 0.7x and 1.5x. */
function uiWidth(viewport: Vector2): number {
	return viewport.X / math.clamp(viewport.Y / 760, 0.7, 1.5);
}

export function Logo() {
	const viewport = useViewport();
	return (
		<frame
			Visible={viewport.map((size) => uiWidth(size) >= MIN_ROOM)}
			AnchorPoint={new Vector2(0.5, 0)}
			Position={new UDim2(0.5, 0, 0, 4)}
			Size={new UDim2(0, 360, 0, 156)}
			BackgroundTransparency={1}
		>
			<Decor icon={ART.gemPile} x={34} y={96} size={70} rotation={-12} />
			<Decor icon={ART.gem} x={326} y={104} size={52} rotation={14} />
			<Decor icon="⛏️" x={296} y={30} size={74} rotation={12} />
			<Word text="SHAFT" y={4} size={64} colors={SILVER} />
			<Word text="— TO —" y={64} size={24} colors={SILVER} />
			<Word text="MILLIONS" y={86} size={68} colors={GOLD} />
		</frame>
	);
}
