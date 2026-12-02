// raids feature (client): the raid window and the relic shop. The fight itself uses the combat screen.
// Public API of this feature. Other code imports only from this file.
import React from "@rbxts/react";
import { RAID_RESULT_REMOTE, RAID_STATE_REMOTE, RaidLobbyView, RaidResult } from "shared/features/raids";
import { arenaStore } from "client/features/combat";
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

/** A raid result that arrived while the player was already fighting in the arena. */
let held: RaidResult | undefined;

/** A fallen raider may be in the arena when the raid ends: the window would cover the attack buttons there. */
function showResult(result: RaidResult): void {
	const fight = arenaStore.get();
	if (fight.inside && fight.raid === undefined) {
		held = result;
	} else {
		openResult(result);
	}
}

export function startRaidsController(): void {
	arenaStore.subscribe((fight) => {
		if (!fight.inside && held !== undefined) {
			const result = held;
			held = undefined;
			openResult(result);
		}
	});
	onServerMessage(RAID_STATE_REMOTE, (view) => lobbyStore.set(view as RaidLobbyView));
	onServerMessage(RAID_RESULT_REMOTE, (result) => showResult(result as RaidResult));
	registerHudButton("🐉", () => t("menu.raids"), openRaids, 102, "primary");
}
