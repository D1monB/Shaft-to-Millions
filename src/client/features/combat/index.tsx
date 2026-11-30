// combat feature (client): fight input and effects, the arena screen and the armory (decision 074).
// Public API of this feature. Other code imports only from this file.
import React from "@rbxts/react";
import { ARENA_ENTER_REMOTE } from "shared/features/combat";
import { registerHudButton } from "client/features/hud";
import { t } from "client/lib/i18n";
import { openPanel } from "client/lib/panels";
import { sendToServer } from "client/lib/remotes";
import { useStore } from "client/lib/store";
import { Button, Label } from "client/lib/ui-kit";
import { ArmoryPanel } from "./armory-panel";
import { arenaStore, startCombatInput } from "./combat-controller";

export { CombatHud } from "./combat-hud";

/** True while the player is in the arena: the rest of the HUD steps aside. */
export function useInArena(): boolean {
	return useStore(arenaStore).inside;
}

function ArenaPanel() {
	return (
		<>
			<Label text={t("arena.info")} order={1} />
			<Button
				text={t("arena.enter")}
				variant="primary"
				height={56}
				shine={true}
				onClick={() => sendToServer(ARENA_ENTER_REMOTE)}
				order={2}
			/>
		</>
	);
}

export function startCombatController(): void {
	startCombatInput();
	registerHudButton(
		"🏟️",
		() => t("menu.arena"),
		() =>
			openPanel({
				key: "arena",
				title: t("arena.title"),
				icon: "🏟️",
				render: () => <ArenaPanel />,
			}),
		2,
		"primary",
	);
	registerHudButton(
		"⚔️",
		() => t("menu.weapons"),
		() =>
			openPanel({
				key: "armory",
				title: t("combat.title"),
				icon: "⚔️",
				accent: "pickaxeAura",
				render: () => <ArmoryPanel />,
			}),
		3,
		"secondary",
	);
}
