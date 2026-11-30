// Two tiles docked to the right end of the pickaxe tray: auto mining with a clear ON / OFF state, and (when there is a
// factory and ore in the bag) sending the bag up to it (decision 073). They are part of the hotbar, so nothing floats.
import React, { useEffect, useState } from "@rbxts/react";
import { Players } from "@rbxts/services";
import { bagCapacity, bagTotal } from "shared/features/bag";
import { baseEffects } from "shared/features/base";
import { SEND_UP_REMOTE } from "shared/features/line";
import { GUIDE_SPOTS } from "shared/features/progress";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { useStore } from "client/lib/store";
import { COLORS, FONTS, GLASS_TRANSPARENCY, GlassSheen, RADIUS, STROKE } from "client/lib/ui-kit";
import { autoMining, toggleAutoMining } from "./pickaxe-swing";

const TILE_WIDTH = 78;
const COMPACT_TILE_WIDTH = 66;

function rgb(r: number, g: number, b: number): Color3 {
	return Color3.fromRGB(r, g, b);
}

const NAVY = new ColorSequence(rgb(44, 38, 104), rgb(28, 24, 74));
const VIOLET_LINE = rgb(118, 100, 224);
const ON_COLOR = rgb(110, 240, 110);
const OFF_COLOR = rgb(255, 118, 92);
const UP_COLOR = rgb(140, 210, 255);

/** True once the player has claimed a factory plot (the server publishes its place for the guide). */
function plotClaimed(): boolean {
	return Players.LocalPlayer.GetAttribute(GUIDE_SPOTS.plot) !== undefined;
}

function useHasPlot(): boolean {
	const [has, setHas] = useState(plotClaimed);
	useEffect(() => {
		const signal = Players.LocalPlayer.GetAttributeChangedSignal(GUIDE_SPOTS.plot);
		const connection = signal.Connect(() => setHas(plotClaimed()));
		setHas(plotClaimed());
		return () => connection.Disconnect();
	}, []);
	return has;
}

/** The look every tile shares: a navy pill with a thin line and a soft glow in the line's colour. */
function Tile(
	props: React.PropsWithChildren<{
		line: Color3;
		width: number;
		height: number;
		order: number;
		onClick: () => void;
	}>,
) {
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundColor3={COLORS.white}
			BackgroundTransparency={GLASS_TRANSPARENCY}
			Size={new UDim2(0, props.width, 0, props.height)}
			LayoutOrder={props.order}
			Text=""
			Event={{ Activated: props.onClick }}
		>
			<uicorner CornerRadius={RADIUS.large} />
			<uigradient Rotation={90} Color={NAVY} />
			<GlassSheen radius={RADIUS.large} zIndex={1} />
			{/* The outline sits on its own frame: the button's gradient would also tint a stroke drawn on it. */}
			<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)}>
				<uicorner CornerRadius={RADIUS.large} />
				<uistroke Color={props.line} Thickness={STROKE.thick} />
			</frame>
			<frame BackgroundTransparency={1} Position={new UDim2(0, 3, 0, 3)} Size={new UDim2(1, -6, 1, -6)}>
				<uicorner CornerRadius={RADIUS.large} />
				<uistroke Color={props.line} Thickness={2} Transparency={0.78} />
			</frame>
			{props.children}
		</textbutton>
	);
}

/** One line of a tile; `y` and `height` are shares of the tile. */
function Words(props: { text: string; y: number; height: number; size: number; color?: Color3 }) {
	return (
		<textlabel
			BackgroundTransparency={1}
			Position={new UDim2(0, 4, props.y, 0)}
			Size={new UDim2(1, -8, props.height, 0)}
			Font={FONTS.display}
			Text={props.text}
			TextColor3={props.color ?? COLORS.white}
			TextScaled={true}
			ZIndex={2}
		>
			<uitextsizeconstraint MaxTextSize={props.size} MinTextSize={8} />
			<uistroke Color={COLORS.outline} Thickness={1.4} />
		</textlabel>
	);
}

/** A small switch: the knob sits right on a green track when on, left on a dark one when off. */
function Switch(props: { on: boolean }) {
	return (
		<frame
			AnchorPoint={new Vector2(0.5, 0.5)}
			Position={UDim2.fromScale(0.5, 0.5)}
			Size={new UDim2(0, 36, 0, 16)}
			BackgroundColor3={props.on ? rgb(40, 150, 62) : rgb(16, 12, 44)}
			ZIndex={2}
		>
			<uicorner CornerRadius={RADIUS.round} />
			<uistroke Color={props.on ? ON_COLOR : VIOLET_LINE} Thickness={1.5} />
			<frame
				AnchorPoint={new Vector2(props.on ? 1 : 0, 0.5)}
				Position={new UDim2(props.on ? 1 : 0, props.on ? -2 : 2, 0.5, 0)}
				Size={new UDim2(0, 12, 0, 12)}
				BackgroundColor3={props.on ? COLORS.white : rgb(150, 144, 196)}
				BorderSizePixel={0}
				ZIndex={3}
			>
				<uicorner CornerRadius={RADIUS.round} />
			</frame>
		</frame>
	);
}

/** The tiles themselves; the hotbar places them next to its tray. `height` is the tray's height. */
export function QuickActions(props: { height: number; compact: boolean }) {
	const width = props.compact ? COMPACT_TILE_WIDTH : TILE_WIDTH;
	const view = useView();
	const auto = useStore(autoMining);
	const hasPlot = useHasPlot();
	if (view === undefined) {
		return undefined;
	}
	const used = bagTotal(view.bag);
	const full = used >= bagCapacity(view.gear.equipped.bag, baseEffects(view.base).bagBonus);
	return (
		<>
			<Tile
				line={auto ? ON_COLOR : VIOLET_LINE}
				width={width}
				height={props.height}
				order={1}
				onClick={toggleAutoMining}
			>
				<Words text={t("hud.auto")} y={0.08} height={0.24} size={14} />
				<Switch on={auto} />
				<Words
					text={auto ? t("hud.on") : t("hud.off")}
					y={0.66}
					height={0.26}
					size={16}
					color={auto ? ON_COLOR : OFF_COLOR}
				/>
			</Tile>
			{hasPlot && used > 0 && (
				<Tile
					line={full ? ON_COLOR : VIOLET_LINE}
					width={width}
					height={props.height}
					order={2}
					onClick={() => sendToServer(SEND_UP_REMOTE)}
				>
					<Words text="🏭" y={0.12} height={0.44} size={26} />
					<Words text={t("hud.up")} y={0.64} height={0.28} size={15} color={full ? ON_COLOR : UP_COLOR} />
				</Tile>
			)}
		</>
	);
}
