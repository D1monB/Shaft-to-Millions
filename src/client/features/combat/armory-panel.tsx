// The armory: every weapon, what it takes to forge it, and the "next weapon" goal. A hint only: the server checks
// everything again when the player presses Forge.
import React, { useState } from "@rbxts/react";
import { ORE_IDS } from "shared/config/ores";
import {
	WEAPONS,
	WEAPON_CLASSES,
	WEAPON_CLASS_IDS,
	TEMPER_DAMAGE_PER_LEVEL,
	WeaponClassId,
	WeaponDef,
	WeaponRarity,
} from "shared/config/weapons";
import {
	EQUIP_WEAPON_REMOTE,
	FORGE_WEAPON_REMOTE,
	TEMPER_WEAPON_REMOTE,
	checkTemper,
	temperCost,
	temperOf,
	checkForge,
	masteryLevel,
	masteryToNext,
	nextWeapon,
} from "shared/features/combat";
import { nameKeys } from "shared/features/i18n";
import { PlayerView } from "shared/features/profile";
import { formatCompact, formatMoney } from "shared/lib/format";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { Button, Card, Label, Tabs } from "client/lib/ui-kit";
import { className, elementName, skillName, weaponName } from "./names";

const RARITY: { readonly [K in WeaponRarity]: Color3 } = {
	common: Color3.fromRGB(190, 196, 210),
	rare: Color3.fromRGB(203, 134, 255),
	epic: Color3.fromRGB(196, 120, 255),
	legendary: Color3.fromRGB(255, 190, 60),
	mythic: Color3.fromRGB(255, 96, 150),
};

/** "✅ 20/25 Copper": what the recipe needs against what the player has. */
function need(have: number, wanted: number, label: string): string {
	return `${have >= wanted ? "✅" : "❌"} ${formatCompact(have)}/${formatCompact(wanted)} ${label}`;
}

function recipeLines(weapon: WeaponDef, view: PlayerView): string {
	const recipe = weapon.recipe;
	if (recipe === undefined) {
		return "";
	}
	const lines = [
		`${view.money >= recipe.money ? "✅" : "❌"} ${formatMoney(recipe.money)}`,
		need(view.combat.essence, recipe.essence, t("combat.essence")),
	];
	for (const oreId of ORE_IDS) {
		const wanted = recipe.ores[oreId] ?? 0;
		if (wanted > 0) {
			lines.push(need(view.bag[oreId] ?? 0, wanted, t(nameKeys.ore(oreId))));
		}
	}
	if (recipe.wave > 0) {
		lines.push(
			`${view.combat.bestWave >= recipe.wave ? "✅" : "❌"} ${t("combat.waveGate", { wave: recipe.wave })}`,
		);
	}
	return lines.join("\n");
}

function WeaponCard(props: { weapon: WeaponDef; view: PlayerView; order: number }) {
	const { weapon, view } = props;
	const weaponClass = WEAPON_CLASSES[weapon.class];
	const owned = view.combat.weapons.includes(weapon.id);
	const held = view.combat.equipped === weapon.id;
	const temper = temperOf(view.combat, weapon.id);
	const damage = math.floor(weapon.damage * (1 + temper * TEMPER_DAMAGE_PER_LEVEL) + 0.5);
	const dps = math.floor((damage / weaponClass.swingSeconds) * 10) / 10;
	const price = owned ? temperCost(view.combat, weapon.id) : undefined;
	const wallet = { money: view.money, bag: view.bag, combat: view.combat };
	const element = weapon.element === "none" ? "" : `  ·  ${elementName(weapon.element)}`;
	const ready = !owned && checkForge({ money: view.money, bag: view.bag, combat: view.combat }, weapon.id) === "ok";
	return (
		<Card order={props.order} accent={RARITY[weapon.rarity]} gap={6}>
			<Label
				text={`${weaponClass.icon} ${weaponName(weapon)}${temper > 0 ? `  +${temper}` : ""}`}
				display={true}
				color={RARITY[weapon.rarity]}
				size={21}
				order={1}
			/>
			<Label
				text={`${t(nameKeys.rarity(weapon.rarity))}  ·  ${t("combat.damage", { damage, dps })}${element}`}
				tone="muted"
				order={2}
			/>
			{!owned && <Label text={recipeLines(weapon, view)} order={3} />}
			{held ? (
				<Label text={t("common.equipped")} tone="success" order={4} />
			) : owned ? (
				<Button
					text={t("common.equip")}
					variant="crystal"
					height={44}
					onClick={() => sendToServer(EQUIP_WEAPON_REMOTE, weapon.id)}
					order={4}
				/>
			) : (
				<Button
					text={t("combat.forge")}
					variant="success"
					height={44}
					shine={ready}
					disabled={!ready}
					onClick={() => sendToServer(FORGE_WEAPON_REMOTE, weapon.id)}
					order={4}
				/>
			)}
			{price !== undefined && (
				<Button
					text={t("combat.temper", {
						level: temper + 1,
						money: formatMoney(price.money),
						essence: formatCompact(price.essence),
					})}
					variant="primary"
					height={48}
					disabled={checkTemper(wallet, weapon.id) !== "ok"}
					onClick={() => sendToServer(TEMPER_WEAPON_REMOTE, weapon.id)}
					order={5}
				/>
			)}
		</Card>
	);
}

export function ArmoryPanel() {
	const view = useView();
	const [chosen, setChosen] = useState<WeaponClassId | undefined>(undefined);
	if (view === undefined) {
		return <Label text={t("common.loading")} />;
	}
	const goal = nextWeapon(view.combat);
	const selected = chosen ?? goal?.class ?? "sword";
	const xp = view.combat.mastery[selected] ?? 0;
	const toNext = masteryToNext(xp);
	const skills = WEAPON_CLASSES[selected].skills;
	return (
		<>
			<Label
				text={t("combat.summary", { essence: formatCompact(view.combat.essence), wave: view.combat.bestWave })}
				tone="crystal"
				order={1}
			/>
			{goal !== undefined && (
				<Label
					text={t("combat.nextWeapon", { weapon: `${WEAPON_CLASSES[goal.class].icon} ${weaponName(goal)}` })}
					tone="gold"
					display={true}
					order={2}
				/>
			)}
			<Tabs
				items={WEAPON_CLASS_IDS.map((id) => ({ key: id, label: WEAPON_CLASSES[id].icon }))}
				selected={selected}
				onSelect={(key) => setChosen(key as WeaponClassId)}
				order={3}
			/>
			<Label
				text={`${className(selected)}: ${skillName(skills[0])}, ${skillName(skills[1])}\n${
					toNext === undefined
						? t("combat.masteryMax", { level: masteryLevel(xp) })
						: t("combat.mastery", { level: masteryLevel(xp), left: toNext })
				}`}
				order={4}
			/>
			{WEAPONS.filter((weapon) => weapon.class === selected).map((weapon, index) => (
				<WeaponCard key={weapon.id} weapon={weapon} view={view} order={5 + index} />
			))}
		</>
	);
}
