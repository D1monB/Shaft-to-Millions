// The shop's weapon category. A weapon is forged for money, monster essence and ore, after its arena wave: nothing is
// random. The buttons send the same requests as the armory; the server checks the whole recipe again. Tempering and
// class skills stay in the armory.
import { contentIcon, CLASS_ART } from "shared/config/icons";
import React from "@rbxts/react";
import { ORE_IDS } from "shared/config/ores";
import { WEAPONS, WEAPON_CLASSES, WeaponDef, WeaponRarity } from "shared/config/weapons";
import { EQUIP_WEAPON_REMOTE, FORGE_WEAPON_REMOTE, ForgeCheck, checkForge, temperOf } from "shared/features/combat";
import { nameKeys } from "shared/features/i18n";
import { StringKey } from "shared/config/i18n";
import { PlayerView } from "shared/features/profile";
import { formatCompact, formatMoney } from "shared/lib/format";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { toast } from "client/lib/toasts";
import { COLORS, ShopButtonSpec, ShopCard, ShopCardProps, ShopCardTone } from "client/lib/ui-kit";
import { weaponName } from "./names";

const TONES: { readonly [K in WeaponRarity]: ShopCardTone } = {
	common: "grey",
	rare: "blue",
	epic: "purple",
	legendary: "gold",
	mythic: "purple",
};

const UNAFFORDABLE = Color3.fromRGB(255, 122, 122);

/** Why the forge would refuse, in the player's words. */
function refusal(check: ForgeCheck, weapon: WeaponDef): string {
	if (check === "wave") {
		return t("combat.needWave", { wave: weapon.recipe?.wave ?? 0 });
	}
	if (check === "essence") {
		return t("combat.needEssence");
	}
	return check === "ore" ? t("combat.needOre") : t("common.notEnoughMoney");
}

/** What the recipe asks for besides money: "🔷 12 · Copper 20 · Arena wave 5". */
function recipeText(weapon: WeaponDef): string {
	const recipe = weapon.recipe;
	if (recipe === undefined) {
		return "";
	}
	const parts: string[] = [];
	if (recipe.essence > 0) {
		parts.push(`🔷 ${formatCompact(recipe.essence)}`);
	}
	for (const ore of ORE_IDS) {
		const count = recipe.ores[ore] ?? 0;
		if (count > 0) {
			parts.push(`${t(nameKeys.ore(ore))} ${formatCompact(count)}`);
		}
	}
	if (recipe.wave > 0) {
		parts.push(t("combat.waveGate", { wave: recipe.wave }));
	}
	return parts.join(" · ");
}

function offerOf(weapon: WeaponDef, view: PlayerView): { price: ShopCardProps["price"]; button: ShopButtonSpec } {
	if (view.combat.equipped === weapon.id) {
		return {
			price: { text: t("shop.current"), color: COLORS.success },
			button: { text: t("common.equipped"), variant: "slate", disabled: true, onClick: () => {} },
		};
	}
	if (view.combat.weapons.includes(weapon.id)) {
		return {
			price: { text: t("common.owned") },
			button: {
				text: t("common.equip"),
				variant: "success",
				onClick: () => sendToServer(EQUIP_WEAPON_REMOTE, weapon.id),
			},
		};
	}
	const money = weapon.recipe?.money ?? 0;
	const check = checkForge({ money: view.money, bag: view.bag, combat: view.combat }, weapon.id);
	return {
		price: { icon: "$", text: formatMoney(money), color: view.money >= money ? undefined : UNAFFORDABLE },
		button: {
			text: t("combat.forge"),
			variant: "gold",
			onClick: () => {
				if (check === "ok") {
					sendToServer(FORGE_WEAPON_REMOTE, weapon.id);
				} else {
					toast(refusal(check, weapon), "error");
				}
			},
		},
	};
}

export function weaponCards(view: PlayerView): React.Element[] {
	return WEAPONS.map((weapon, index) => {
		const offer = offerOf(weapon, view);
		const owned = view.combat.weapons.includes(weapon.id);
		const temper = temperOf(view.combat, weapon.id);
		return (
			<ShopCard
				key={weapon.id}
				tone={TONES[weapon.rarity]}
				name={temper > 0 ? `${weaponName(weapon)} +${temper}` : weaponName(weapon)}
				icon={contentIcon("weapon", weapon.id, CLASS_ART[weapon.class] ?? WEAPON_CLASSES[weapon.class].icon)}
				effect={
					owned
						? `${t(nameKeys.rarity(weapon.rarity))} · ${t(`class.${weapon.class}` as StringKey)}`
						: recipeText(weapon)
				}
				price={offer.price}
				buttons={[offer.button]}
				rows={1}
				active={view.combat.equipped === weapon.id}
				order={index}
			/>
		);
	});
}
