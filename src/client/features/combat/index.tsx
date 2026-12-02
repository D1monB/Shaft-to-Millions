// combat feature (client): fight input and effects, the arena screen and the armory (decision 074).
// Public API of this feature. Other code imports only from this file.
import React from "@rbxts/react";
import { Workspace } from "@rbxts/services";
import { ARENA_ENTER_REMOTE, modifierAt, nextBossAfter } from "shared/features/combat";
import { ENEMIES } from "shared/config/enemies";
import { StringKey } from "shared/config/i18n";
import { MAX_BOSS_CORES, coreBonuses, nextCoreWave } from "shared/features/progress";
import { formatPercent } from "shared/lib/format";
import { registerHudButton, setHudAction } from "client/features/hud";
import { useView } from "client/features/profile";
import { registerShopCategory } from "client/features/store";
import { t } from "client/lib/i18n";
import { openPanel } from "client/lib/panels";
import { sendToServer } from "client/lib/remotes";
import { useStore } from "client/lib/store";
import { BUTTON_HEIGHT, Button, Label } from "client/lib/ui-kit";
import { ArmoryPanel } from "./armory-panel";
import { arenaStore, startCombatInput } from "./combat-controller";
import { modifierName, modifierText } from "./names";
import { weaponCards } from "./weapon-shop";

export { CombatHud } from "./combat-hud";
/** What the server says about this player's fight; for features that must not cover the fight buttons. */
export { arenaStore } from "./combat-controller";
/** Plays the overhead pickaxe chop on a character (a visual only; the server decides the mining). */
export { playPickaxePose } from "./pickaxe-pose";

/** True while the player is in the arena: the rest of the HUD steps aside. */
export function useInArena(): boolean {
	return useStore(arenaStore).inside;
}

/** Who waits at the next boss wave and what to watch for, so the fight can be prepared. */
function bossPreview(bestWave: number): string {
	const upcoming = nextBossAfter(bestWave);
	const name = t(`enemy.${upcoming.boss}` as StringKey);
	const def = ENEMIES[upcoming.boss];
	const trick = t(
		def.summons !== undefined
			? "arena.trick.brood"
			: def.pattern === "safeField"
				? "arena.trick.safeField"
				: "arena.trick.slam",
	);
	return `👑 ${t("arena.nextBoss", { wave: upcoming.wave, name })}\n${trick}`;
}

/** What the boss waves have lit on the plot so far, and the wave that lights the next core. */
function coreStatus(bestWave: number): string {
	const bonuses = coreBonuses(bestWave);
	const upcoming = nextCoreWave(bestWave);
	const lit = t("cores.status", {
		n: bonuses.cores,
		total: MAX_BOSS_CORES,
		line: formatPercent(bonuses.lineSpeed - 1),
		bag: formatPercent(bonuses.bagBonus),
	});
	return `💠 ${lit}\n${upcoming === undefined ? t("cores.all") : t("cores.next", { wave: upcoming })}`;
}

function ArenaPanel() {
	const view = useView();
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
			{view !== undefined && <Label text={bossPreview(view.combat.bestWave)} order={2} />}
			{view !== undefined && <Label text={coreStatus(view.combat.bestWave)} tone="gold" order={3} />}
			<Button
				text={t("arena.enter")}
				variant="primary"
				height={BUTTON_HEIGHT.primary}
				shine={true}
				onClick={() => sendToServer(ARENA_ENTER_REMOTE)}
				order={4}
			/>
			<Button
				text={t("arena.armory")}
				variant="crystal"
				height={BUTTON_HEIGHT.regular}
				onClick={openArmory}
				order={5}
			/>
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
	registerHudButton("⚔️", () => t("menu.arena"), openArena, 101, "primary");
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
