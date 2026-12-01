// raids feature (client): the raid window and the relic shop. The fight itself uses the combat screen.
// Public API of this feature. Other code imports only from this file.
import React from "@rbxts/react";
import { RAID_STATE_REMOTE, RaidLobbyView } from "shared/features/raids";
import { registerHudButton } from "client/features/hud";
import { t } from "client/lib/i18n";
import { openPanel } from "client/lib/panels";
import { onServerMessage } from "client/lib/remotes";
import { RaidPanel } from "./raid-panel";
import { lobbyStore } from "./raid-store";

function openRaids(): void {
	openPanel({ key: "raids", title: t("raid.title"), icon: "🐉", render: () => <RaidPanel /> });
}

export function startRaidsController(): void {
	onServerMessage(RAID_STATE_REMOTE, (view) => lobbyStore.set(view as RaidLobbyView));
	registerHudButton("🐉", () => t("menu.raids"), openRaids, 3, "primary");
}
