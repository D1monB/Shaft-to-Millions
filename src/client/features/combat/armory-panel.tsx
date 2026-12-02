// The armory: every weapon, what it takes to forge it, and the "next weapon" goal. A hint only: the server checks
// everything again when the player presses Forge.
import React, { useState } from "@rbxts/react";
import { contentIcon, CLASS_ART } from "shared/config/icons";
import { ORES, ORE_IDS } from "shared/config/ores";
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
import type { StringKey } from "shared/config/i18n";
import { TIER_WORLD } from "shared/config/weapon-tiers";
import { nameKeys } from "shared/features/i18n";
import { PlayerView } from "shared/features/profile";
import { formatCompact, formatMoney } from "shared/lib/format";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { BUTTON_HEIGHT, Button, COLORS, Card, FONTS, Label, ORNATE, TEXT_SIZES } from "client/lib/ui-kit";
import { ClassStrip, GoalCard, IconSocket, Plaque, RequirementRow, RequirementSpec, StatPills } from "./armory-parts";
import { className, elementName, skillName, weaponName } from "./names";

const RARITY: { readonly [K in WeaponRarity]: Color3 } = {
	common: Color3.fromRGB(190, 196, 210),
	rare: Color3.fromRGB(203, 134, 255),
	epic: Color3.fromRGB(196, 120, 255),
	legendary: Color3.fromRGB(255, 190, 60),
	mythic: Color3.fromRGB(255, 96, 150),
};

/** "20/25 Copper": what the recipe needs against what the player has. */
function need(key: string, have: number, wanted: number, label: string, color: Color3): RequirementSpec {
	return { key, have, wanted, color, text: `${formatCompact(have)}/${formatCompact(wanted)} ${label}` };
}

function recipeRows(weapon: WeaponDef, view: PlayerView): RequirementSpec[] {
	const recipe = weapon.recipe;
	if (recipe === undefined) {
		return [];
	}
	const rows: RequirementSpec[] = [
		{ key: "money", text: formatMoney(recipe.money), have: view.money, wanted: recipe.money, color: COLORS.gold },
		need("essence", view.combat.essence, recipe.essence, t("combat.essence"), COLORS.crystal),
	];
	for (const oreId of ORE_IDS) {
		const wanted = recipe.ores[oreId] ?? 0;
		if (wanted > 0) {
			const [r, g, b] = ORES[oreId].color;
			rows.push(need(oreId, view.bag[oreId] ?? 0, wanted, t(nameKeys.ore(oreId)), Color3.fromRGB(r, g, b)));
		}
	}
	if (recipe.wave > 0) {
		rows.push({
			key: "wave",
			text: t("combat.waveGate", { wave: recipe.wave }),
			have: view.combat.bestWave,
			wanted: recipe.wave,
			color: COLORS.glow,
		});
	}
	return rows;
}

const SOCKET_SIZE = 64;

/** The weapon's picture, its name in the rarity's colour and its numbers on small plates. */
function WeaponHeader(props: { weapon: WeaponDef; title: string; damage: number; dps: number; order: number }) {
	const { weapon } = props;
	const rarity = RARITY[weapon.rarity];
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(1, 0, 0, SOCKET_SIZE)} LayoutOrder={props.order}>
			<IconSocket
				icon={contentIcon("weapon", weapon.id, CLASS_ART[weapon.class] ?? WEAPON_CLASSES[weapon.class].icon)}
				color={rarity}
				size={SOCKET_SIZE}
			/>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, SOCKET_SIZE + 12, 0, 2)}
				Size={new UDim2(1, -(SOCKET_SIZE + 12), 0, 28)}
				Font={FONTS.display}
				Text={props.title}
				TextColor3={rarity}
				TextScaled={true}
				TextXAlignment={Enum.TextXAlignment.Left}
			>
				<uitextsizeconstraint MaxTextSize={23} MinTextSize={12} />
				<uistroke Color={COLORS.outline} Thickness={2} />
			</textlabel>
			<frame
				BackgroundTransparency={1}
				Position={new UDim2(0, SOCKET_SIZE + 14, 0, 35)}
				Size={new UDim2(1, -(SOCKET_SIZE + 16), 0, 26)}
			>
				<uilistlayout
					FillDirection={Enum.FillDirection.Horizontal}
					Padding={new UDim(0, 8)}
					SortOrder={Enum.SortOrder.LayoutOrder}
				/>
				<Plaque text={t(nameKeys.rarity(weapon.rarity))} color={rarity} order={1} />
				<Plaque text={t("combat.damage", { damage: props.damage, dps: props.dps })} order={2} />
				{weapon.element !== "none" && <Plaque text={elementName(weapon.element)} order={3} />}
			</frame>
		</frame>
	);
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
	const ready = !owned && checkForge({ money: view.money, bag: view.bag, combat: view.combat }, weapon.id) === "ok";
	return (
		<Card order={props.order} accent={RARITY[weapon.rarity]} gap={6}>
			<WeaponHeader
				weapon={weapon}
				title={`${weaponName(weapon)}${temper > 0 ? `  +${temper}` : ""}`}
				damage={damage}
				dps={dps}
				order={1}
			/>
			{!owned &&
				recipeRows(weapon, view).map((row, index) => (
					<RequirementRow
						key={row.key}
						text={row.text}
						have={row.have}
						wanted={row.wanted}
						color={row.color}
						order={2 + index}
					/>
				))}
			{held ? (
				<Label text={t("common.equipped")} color={ORNATE.gold} display={true} align="center" order={20} />
			) : owned ? (
				<Button
					text={t("common.equip")}
					variant="crystal"
					height={BUTTON_HEIGHT.regular}
					onClick={() => sendToServer(EQUIP_WEAPON_REMOTE, weapon.id)}
					order={20}
				/>
			) : (
				<Button
					text={t("combat.forge")}
					variant={ready ? "gold" : "success"}
					height={BUTTON_HEIGHT.primary}
					textSize={TEXT_SIZES.large}
					shine={ready}
					disabled={!ready}
					onClick={() => sendToServer(FORGE_WEAPON_REMOTE, weapon.id)}
					order={20}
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
					height={BUTTON_HEIGHT.regular}
					disabled={checkTemper(wallet, weapon.id) !== "ok"}
					onClick={() => sendToServer(TEMPER_WEAPON_REMOTE, weapon.id)}
					order={21}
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
			<StatPills
				pills={[
					{
						icon: "🔷",
						value: formatCompact(view.combat.essence),
						label: t("combat.essence"),
						tone: "cyan",
					},
					{ icon: "🏆", value: `${view.combat.bestWave}`, label: t("profile.bestWave"), tone: "gold" },
				]}
				order={1}
			/>
			{goal !== undefined && (
				<GoalCard
					icon={contentIcon("weapon", goal.id, CLASS_ART[goal.class] ?? WEAPON_CLASSES[goal.class].icon)}
					text={t("combat.nextWeapon", { weapon: weaponName(goal) })}
					order={2}
				/>
			)}
			<ClassStrip
				tiles={WEAPON_CLASS_IDS.map((id) => ({ key: id, icon: CLASS_ART[id] ?? WEAPON_CLASSES[id].icon }))}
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
			{WEAPONS.filter((weapon) => weapon.class === selected).map((weapon, index) => {
				// Each class lists its ten tiers in order, so a header goes where the world changes.
				const world = TIER_WORLD[index];
				const header = index === 0 || TIER_WORLD[index - 1] !== world;
				return (
					<React.Fragment key={weapon.id}>
						{header && (
							<Label
								text={t(`combat.world.${world}` as StringKey)}
								display={true}
								color={ORNATE.gold}
								order={5 + index * 2}
							/>
						)}
						<WeaponCard weapon={weapon} view={view} order={6 + index * 2} />
					</React.Fragment>
				);
			})}
		</>
	);
}
