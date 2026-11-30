// Two big buttons beside the health bar (decision 073): send the bag up to the factory, and auto mining. They stay
// near the bottom centre, away from the phone's jump button in the bottom-right corner.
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
const WIDTH = 132;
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

function Slot(props: React.PropsWithChildren<{ side: -1 | 1 }>) {
	return (
		<frame
			AnchorPoint={new Vector2(props.side === 1 ? 0 : 1, 1)}
			Position={new UDim2(0.5, props.side * (HEALTH_HALF_WIDTH + GAP), 1, -BOTTOM + 10)}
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
				<Slot side={-1}>
					<Button
						text={t("hud.sendUp")}
						variant={full ? "primary" : "crystal"}
						shine={full}
						height={HEIGHT}
						onClick={() => sendToServer(SEND_UP_REMOTE)}
					/>
				</Slot>
			)}
			<Slot side={1}>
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
