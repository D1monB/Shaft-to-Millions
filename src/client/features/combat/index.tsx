// combat feature (client): fight input and effects, the arena screen and the armory (decision 074).
// Public API of this feature. Other code imports only from this file.
import React from "@rbxts/react";
import { Workspace } from "@rbxts/services";
import { ARENA_ENTER_REMOTE, modifierAt } from "shared/features/combat";
import { registerHudButton, setHudAction } from "client/features/hud";
import { registerShopCategory } from "client/features/store";
import { t } from "client/lib/i18n";
import { openPanel } from "client/lib/panels";
import { sendToServer } from "client/lib/remotes";
import { useStore } from "client/lib/store";
import { Button, Label } from "client/lib/ui-kit";
import { ArmoryPanel } from "./armory-panel";
import { arenaStore, startCombatInput } from "./combat-controller";
import { modifierName, modifierText } from "./names";
import { weaponCards } from "./weapon-shop";

export { CombatHud } from "./combat-hud";

/** True while the player is in the arena: the rest of the HUD steps aside. */
export function useInArena(): boolean {
	return useStore(arenaStore).inside;
}

function ArenaPanel() {
	const rule = modifierAt(Workspace.GetServerTimeNow());
	return (
		<>
			<Label
				text={`${rule.icon} ${t("arena.today", { name: modifierName(rule.id) })}\n${modifierText(rule.id)}`}
				tone="gold"
				display={true}
				order={0}
			/>
			<Label text={t("arena.info")} order={1} />
			<Button
				text={t("arena.enter")}
				variant="primary"
				height={56}
				shine={true}
				onClick={() => sendToServer(ARENA_ENTER_REMOTE)}
				order={2}
			/>
			<Button text={t("arena.armory")} variant="crystal" height={48} onClick={openArmory} order={3} />
		</>
	);
}

export function startCombatController(): void {
	registerShopCategory({
		key: "weapons",
		order: 40,
		icon: "⚔️",
		label: () => t("shop.tab.weapons"),
		cards: weaponCards,
	});
	startCombatInput();
	// The compass opens these two when its step is a first fight or a weapon ready to forge.
	setHudAction("arena", openArena);
	setHudAction("armory", openArmory);
	registerHudButton("⚔️", () => t("menu.arena"), openArena, 2, "primary");
}

function openArena(): void {
	openPanel({
		key: "arena",
		title: t("arena.title"),
		icon: "⚔️",
		render: () => <ArenaPanel />,
	});
}

function openArmory(): void {
	openPanel({
		key: "armory",
		title: t("combat.title"),
		icon: "⚔️",
		accent: "pickaxeAura",
		render: () => <ArmoryPanel />,
	});
}
