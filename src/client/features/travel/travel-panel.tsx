// Fast travel in the HUD: one tap home, and the world map with every place a player may travel to.
import React from "@rbxts/react";
import { t } from "client/lib/i18n";
import { HOME, TRAVEL_REMOTE } from "shared/features/travel";
import { registerHudButton, setHudAction } from "client/features/hud";
import { openPanel } from "client/lib/panels";
import { sendToServer } from "client/lib/remotes";
import { WorldMap } from "./world-map";

/** The map draws its own window, after its mockup. */
function openWorldMap(): void {
	openPanel({ key: "travel", title: t("travel.title"), ownWindow: true, render: () => <WorldMap /> });
}

export function startTravelController(): void {
	setHudAction("factory", () => sendToServer(TRAVEL_REMOTE, HOME));
	// One tap home (the developer's request, decision 053): the server checks the pause and finds the plot.
	registerHudButton(
		"🏭",
		() => t("menu.home"),
		() => sendToServer(TRAVEL_REMOTE, HOME),
		19,
		"crystal",
	);
	registerHudButton("🧭", () => t("menu.travel"), openWorldMap, 20, "crystal");
}
