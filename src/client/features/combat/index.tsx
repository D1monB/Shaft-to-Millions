// combat feature (client): fight input and effects, the arena screen and the armory (decision 074).
// Public API of this feature. Other code imports only from this file.
import React from "@rbxts/react";
import { Workspace } from "@rbxts/services";
import { ARENA_ENTER_REMOTE, checkForge, modifierAt, nextWeapon } from "shared/features/combat";
import { nameKeys } from "shared/features/i18n";
import { registerGoalSource } from "client/features/goals";
import { registerHudButton } from "client/features/hud";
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
	// The "next weapon" goal, only for players who have tried the arena: new miners keep one simple goal.
	registerGoalSource((view) => {
		const weapon = view.combat.bestWave > 0 ? nextWeapon(view.combat) : undefined;
		const recipe = weapon?.recipe;
		if (weapon === undefined || recipe === undefined) {
			return [];
		}
		const check = checkForge({ money: view.money, bag: view.bag, combat: view.combat }, weapon.id);
		const missing =
			check === "wave"
				? "combat.goalWave"
				: check === "essence"
					? "combat.goalEssence"
					: check === "ore"
						? "combat.goalOre"
						: undefined;
		return [{ label: nameKeys.weapon(weapon.id), price: recipe.money, priority: 40, missing }];
	});
	registerHudButton(
		"⚔️",
		() => t("menu.arena"),
		() =>
			openPanel({
				key: "arena",
				title: t("arena.title"),
				icon: "⚔️",
				render: () => <ArenaPanel />,
			}),
		2,
		"primary",
	);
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
