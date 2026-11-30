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
import { COLORS, FONTS, RADIUS, STROKE } from "client/lib/ui-kit";
import { autoMining, toggleAutoMining } from "./pickaxe-swing";

const TILE_WIDTH = 78;

function rgb(r: number, g: number, b: number): Color3 {
	return Color3.fromRGB(r, g, b);
}

const NAVY = new ColorSequence(rgb(58, 50, 134), rgb(34, 28, 86));
const GREEN = new ColorSequence(rgb(72, 214, 76), rgb(28, 140, 48));
const BLUE = new ColorSequence(rgb(74, 170, 255), rgb(36, 98, 214));
const VIOLET_LINE = rgb(118, 100, 224);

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

/** One tile of the tray: a picture or word on top and a second line under it. */
function Tile(props: {
	top: string;
	bottom: string;
	colors: ColorSequence;
	line: Color3;
	height: number;
	order: number;
	onClick: () => void;
}) {
	const words = (text: string, y: number, share: number, size: number) => (
		<textlabel
			BackgroundTransparency={1}
			Position={UDim2.fromScale(0, y)}
			Size={UDim2.fromScale(1, share)}
			Font={FONTS.display}
			Text={text}
			TextColor3={COLORS.white}
			TextScaled={true}
			ZIndex={2}
		>
			<uitextsizeconstraint MaxTextSize={size} MinTextSize={9} />
			<uistroke Color={COLORS.outline} Thickness={1.6} />
		</textlabel>
	);
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundColor3={COLORS.white}
			Size={new UDim2(0, TILE_WIDTH, 0, props.height)}
			LayoutOrder={props.order}
			Text=""
			Event={{ Activated: props.onClick }}
		>
			<uicorner CornerRadius={RADIUS.large} />
			<uigradient Rotation={90} Color={props.colors} />
			<uistroke Color={props.line} Thickness={STROKE.thick + 0.5} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
			{words(props.top, 0.1, 0.38, 18)}
			{words(props.bottom, 0.5, 0.4, 22)}
		</textbutton>
	);
}

/** The tiles themselves; the hotbar places them next to its tray. `height` is the tray's height. */
export function QuickActions(props: { height: number }) {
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
				top={t("hud.auto")}
				bottom={auto ? t("hud.on") : t("hud.off")}
				colors={auto ? GREEN : NAVY}
				line={auto ? rgb(158, 255, 140) : VIOLET_LINE}
				height={props.height}
				order={1}
				onClick={toggleAutoMining}
			/>
			{hasPlot && used > 0 && (
				<Tile
					top="🏭"
					bottom={t("hud.up")}
					colors={full ? GREEN : BLUE}
					line={full ? rgb(158, 255, 140) : rgb(140, 200, 255)}
					height={props.height}
					order={2}
					onClick={() => sendToServer(SEND_UP_REMOTE)}
				/>
			)}
		</>
	);
}
