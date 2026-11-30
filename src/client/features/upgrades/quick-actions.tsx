// Two big buttons right of the health bar (decision 073): send the bag up to the factory, and auto mining. Right of
// centre, because the left side belongs to the phone's thumbstick; not as far right as the jump button.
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
import { Button, MIN_TOUCH } from "client/lib/ui-kit";
import { autoMining, toggleAutoMining } from "./pickaxe-swing";

/** Matches the health bar: its distance from the bottom edge and half its width. */
const BOTTOM = 128;
const HEALTH_HALF_WIDTH = 130;
const GAP = 22;
const WIDTH = 140;
const ROW_GAP = 12;
const HEIGHT = math.max(MIN_TOUCH, 46);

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

/** Row 0 sits level with the health bar, row 1 above it. */
function Slot(props: React.PropsWithChildren<{ row: 0 | 1 }>) {
	return (
		<frame
			AnchorPoint={new Vector2(0, 1)}
			Position={new UDim2(0.5, HEALTH_HALF_WIDTH + GAP, 1, -BOTTOM + 10 - props.row * (HEIGHT + ROW_GAP))}
			Size={new UDim2(0, WIDTH, 0, HEIGHT + 6)}
			BackgroundTransparency={1}
		>
			{props.children}
		</frame>
	);
}

export function QuickActions() {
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
			{hasPlot && used > 0 && (
				<Slot row={1}>
					<Button
						text={t("hud.sendUp")}
						variant={full ? "primary" : "crystal"}
						shine={full}
						height={HEIGHT}
						onClick={() => sendToServer(SEND_UP_REMOTE)}
					/>
				</Slot>
			)}
			<Slot row={0}>
				<Button
					text={auto ? t("hud.autoOn") : t("hud.autoOff")}
					variant={auto ? "success" : "slate"}
					height={HEIGHT}
					onClick={toggleAutoMining}
				/>
			</Slot>
		</>
	);
}
