// Two tiles docked to the right end of the pickaxe tray: auto mining with a clear ON / OFF state, and (when there is a
// factory and ore in the bag) sending the bag up to it (decision 073). They are part of the hotbar, so nothing floats.
import React, { useEffect, useState } from "@rbxts/react";
import { Players } from "@rbxts/services";
import { bagTotal } from "shared/features/bag";
import { SEND_UP_REMOTE } from "shared/features/line";
import { GUIDE_SPOTS, playerBagCapacity } from "shared/features/progress";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { useStore } from "client/lib/store";
import { AMETHYST, BRUSHED_GOLD, COLORS, Diamond, FONTS, GlassLayers, ORNATE, RADIUS } from "client/lib/ui-kit";
import { autoMining, toggleAutoMining } from "./pickaxe-swing";

const TILE_WIDTH = 78;
const COMPACT_TILE_WIDTH = 66;

function rgb(r: number, g: number, b: number): Color3 {
	return Color3.fromRGB(r, g, b);
}

const VIOLET_LINE = rgb(183, 130, 224);
const ON_COLOR = rgb(110, 240, 110);
const OFF_COLOR = rgb(255, 118, 92);
const UP_COLOR = rgb(217, 168, 255);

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

/** The look every tile shares: raised amethyst glass; an active tile gets a gold rim and gem. */
function Tile(
	props: React.PropsWithChildren<{
		active: boolean;
		width: number;
		height: number;
		order: number;
		onClick: () => void;
	}>,
) {
	const tone = props.active ? "gold" : "violet";
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundTransparency={1}
			Size={new UDim2(0, props.width, 0, props.height)}
			LayoutOrder={props.order}
			Text=""
			Event={{ Activated: props.onClick }}
		>
			<GlassLayers
				radius={RADIUS.large}
				tone={tone}
				top={AMETHYST.cellTop}
				bottom={AMETHYST.cellBottom}
				rim={props.active ? 0 : 0.35}
				thickness={props.active ? 3 : 2}
			/>
			<Diamond x={props.width / 2} y={0} size={9} tone={tone} />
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

/** A small switch: the knob sits right on a gold track when on, left on a dark one when off. */
function Switch(props: { on: boolean }) {
	return (
		<frame
			AnchorPoint={new Vector2(0.5, 0.5)}
			Position={UDim2.fromScale(0.5, 0.5)}
			Size={new UDim2(0, 36, 0, 16)}
			BackgroundColor3={rgb(33, 20, 44)}
			ZIndex={2}
		>
			<uicorner CornerRadius={RADIUS.round} />
			<uistroke Color={props.on ? BRUSHED_GOLD.rim : VIOLET_LINE} Thickness={1.5} />
			{/* The gold sits on its own frame: a gradient on the track would also tint its outline. */}
			{props.on && (
				<frame BackgroundColor3={COLORS.white} BorderSizePixel={0} Size={UDim2.fromScale(1, 1)} ZIndex={2}>
					<uicorner CornerRadius={RADIUS.round} />
					<uigradient Rotation={90} Color={BRUSHED_GOLD.face} />
				</frame>
			)}
			<frame
				AnchorPoint={new Vector2(props.on ? 1 : 0, 0.5)}
				Position={new UDim2(props.on ? 1 : 0, props.on ? -2 : 2, 0.5, 0)}
				Size={new UDim2(0, 12, 0, 12)}
				BackgroundColor3={props.on ? rgb(255, 248, 220) : rgb(179, 156, 196)}
				BorderSizePixel={0}
				ZIndex={3}
			>
				<uicorner CornerRadius={RADIUS.round} />
				{props.on && <uistroke Color={ORNATE.gold} Thickness={3} Transparency={0.55} />}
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
	const full = used >= playerBagCapacity(view);
	return (
		<>
			<Tile active={auto} width={width} height={props.height} order={1} onClick={toggleAutoMining}>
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
					active={full}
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
