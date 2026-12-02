// Kits panel: one row per place with a short summary of the saved kit, "Save what I wear" and "Put on".
// A kit only NAMES things the player already owns, so there is no storeroom here. The server checks every request and
// sends its own toast (kits.saved / kits.applied), so the panel shows none.
import React from "@rbxts/react";
import type { StringKey } from "shared/config/i18n";
import { Kit, KIT_APPLY_REMOTE, KIT_SAVE_REMOTE, KitPlace } from "shared/features/kits";
import { nameKeys } from "shared/features/i18n";
import { registerHudButton } from "client/features/hud";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { openPanel } from "client/lib/panels";
import { sendToServer } from "client/lib/remotes";
import { Button, ButtonRow, Card, Label, Stack, rowItemWidth } from "client/lib/ui-kit";

/** The places shown in the panel. Add "pvp" here when the PvP arena exists: it is the only change needed. */
const VISIBLE_PLACES: ReadonlyArray<KitPlace> = ["mine", "arena"];

const PLACE_NAME_KEYS: { readonly [P in KitPlace]: StringKey } = {
	mine: "kits.place.mine",
	arena: "kits.place.arena",
	pvp: "kits.place.pvp",
};

const hasGear = (kit: Kit): boolean => kit.pickaxe !== undefined || kit.bag !== undefined || kit.shoes !== undefined;

const isEmptyKit = (kit: Kit): boolean =>
	kit.weapon === undefined && !hasGear(kit) && kit.armor.size() === 0 && kit.items.size() === 0;

/** A short line about what is saved, e.g. "Lanternbrand, tools, armor: 3". Names come from the player's language. */
function summaryOf(kit: Kit): string {
	if (isEmptyKit(kit)) {
		return t("kits.empty");
	}
	const parts: string[] = [];
	if (kit.weapon !== undefined) {
		parts.push(t(nameKeys.weapon(kit.weapon)));
	}
	if (hasGear(kit)) {
		parts.push(t("kits.gear"));
	}
	if (kit.armor.size() > 0) {
		parts.push(t("kits.armorCount", { count: kit.armor.size() }));
	}
	if (kit.items.size() > 0) {
		parts.push(t("kits.itemCount", { count: kit.items.size() }));
	}
	return parts.join(", ");
}

/** How long the "tap again to replace" question stays open. */
const CONFIRM_SECONDS = 3;

function KitRow(props: { place: KitPlace; kit: Kit; order: number }) {
	const empty = isEmptyKit(props.kit);
	const [asking, setAsking] = React.useState(false);
	// Saving over a kit that already has things is a two-tap action: a slip next to "Put on" must not wipe a kit.
	const save = () => {
		if (empty || asking) {
			setAsking(false);
			sendToServer(KIT_SAVE_REMOTE, props.place);
			return;
		}
		setAsking(true);
		task.delay(CONFIRM_SECONDS, () => setAsking(false));
	};
	return (
		<Card order={props.order} gap={6}>
			<Label text={t(PLACE_NAME_KEYS[props.place])} display={true} size={20} order={1} />
			<Label text={summaryOf(props.kit)} tone={empty ? "muted" : "normal"} order={2} />
			<ButtonRow count={2} order={3}>
				<Button
					text={t(asking ? "kits.confirmSave" : "kits.save")}
					variant={asking ? "gold" : "secondary"}
					width={rowItemWidth(2)}
					order={1}
					onClick={save}
				/>
				<Button
					text={t("kits.apply")}
					variant="success"
					width={rowItemWidth(2)}
					order={2}
					disabled={empty}
					onClick={() => sendToServer(KIT_APPLY_REMOTE, props.place)}
				/>
			</ButtonRow>
		</Card>
	);
}

function KitsBody() {
	const view = useView();
	if (view === undefined) {
		return undefined;
	}
	return (
		<Stack gap={10}>
			{VISIBLE_PLACES.map((place, index) => (
				<KitRow key={place} place={place} kit={view.kits[place]} order={index} />
			))}
		</Stack>
	);
}

function openKits(): void {
	openPanel({ key: "kits", title: t("kits.title"), icon: "🧰", render: () => <KitsBody /> });
}

export function startKitsController(): void {
	registerHudButton("🧰", () => t("kits.title"), openKits, 304, "crystal");
}
