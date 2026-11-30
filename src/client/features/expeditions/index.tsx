// Client side of expeditions: only the preview window for now (see expeditions-panel.tsx).
import React from "@rbxts/react";
import { registerHudButton } from "client/features/hud";
import { t } from "client/lib/i18n";
import { openPanel } from "client/lib/panels";
import { ExpeditionsPanel } from "./expeditions-panel";

export function startExpeditionsController(): void {
	registerHudButton(
		"🗺",
		() => t("menu.expeditions"),
		() =>
			openPanel({
				key: "expeditions",
				title: t("expeditions.title"),
				icon: "🗺",
				render: () => <ExpeditionsPanel />,
			}),
		16,
		"secondary",
		true,
	);
}
