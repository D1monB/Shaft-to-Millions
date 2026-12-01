// raids feature (client): the raid window and the relic shop. The fight itself uses the combat screen.
// Public API of this feature. Other code imports only from this file.
import React from "@rbxts/react";
import { RAID_RESULT_REMOTE, RAID_STATE_REMOTE, RaidLobbyView, RaidResult } from "shared/features/raids";
import { registerHudButton } from "client/features/hud";
import { t } from "client/lib/i18n";
import { openPanel } from "client/lib/panels";
import { onServerMessage } from "client/lib/remotes";
import { RaidPanel, RaidStartFooter } from "./raid-panel";
import { RaidResultPanel } from "./raid-result";
import { lobbyStore } from "./raid-store";

function openRaids(): void {
	openPanel({
		key: "raids",
		title: t("raid.title"),
		icon: "🐉",
		render: () => <RaidPanel />,
		footer: () => <RaidStartFooter />,
	});
}

function openResult(result: RaidResult): void {
	openPanel({
		key: "raid_result",
		title: t("raid.result.title"),
		icon: "🐉",
		render: () => <RaidResultPanel result={result} />,
	});
}

export function startRaidsController(): void {
	onServerMessage(RAID_STATE_REMOTE, (view) => lobbyStore.set(view as RaidLobbyView));
	onServerMessage(RAID_RESULT_REMOTE, (result) => openResult(result as RaidResult));
	registerHudButton("🐉", () => t("menu.raids"), openRaids, 3, "primary");
}
