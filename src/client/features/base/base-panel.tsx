// The base panel (decision 063): a card per building with its bonus now and next, the build timer with a skip
// button, or the buy button; builders on top. Buttons only send the intent; the server checks everything.
import { UI_ART } from "shared/config/ui/ui-art";
import React from "@rbxts/react";
import { BUILDINGS, BUILDING_IDS, BuildingId, MAIN_BUILDING } from "shared/config/world/base";
import { StringKey } from "shared/config/i18n";
import { ART } from "shared/config/ui/icons";
import {
	BaseState,
	HIRE_BUILDER_REMOTE,
	MAX_BUILDERS,
	SKIP_BUILD_REMOTE,
	START_BUILD_REMOTE,
	jobOf,
	levelOf,
	nextBuilderPrice,
	nextBuildingLevel,
	officeNeeded,
	secondsLeft,
	skipCost,
} from "shared/features/base";
import { nameKeys } from "shared/features/i18n";
import { PlayerView } from "shared/features/profile";
import { formatDuration, formatPercent } from "shared/lib/format";
import { useView } from "client/features/profile";
import { useServerClock } from "client/lib/hooks";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { BUTTON_HEIGHT, BuyButton, Button, COLORS, Card, Label, RowCard, TEXT_SIZES } from "client/lib/ui-kit";

/** The building's bonus at `level` as the player reads it. */
function bonusText(id: BuildingId, level: number): string {
	const amount = BUILDINGS[id].perLevel * level;
	const key = `base.bonus.${id}` as StringKey;
	if (id === "office") {
		return t(key, { value: level });
	}
	if (id === "lab") {
		return t(key, { value: amount / 60 });
	}
	return t(key, { value: formatPercent(amount) });
}

const BUILDING_ART: { readonly [K in BuildingId]: string } = {
	office: ART.house,
	market: UI_ART.shop_armor_market,
	warehouse: ART.crate,
	workshop: ART.upgrade,
	lab: ART.potionGreen,
	hut: "⛏️",
};

/** The right side of a building row: skip the timer, buy the next level, or why it cannot be built yet. */
function buildingAction(id: BuildingId, view: PlayerView, left: number): React.Element {
	const state: BaseState = view.base;
	const upcoming = nextBuildingLevel(state, id);
	if (jobOf(state, id) !== undefined) {
		return (
			<Button
				text={t("base.skip", { count: skipCost(left) })}
				variant="crystal"
				disabled={view.crystals < skipCost(left)}
				textSize={TEXT_SIZES.small}
				onClick={() => sendToServer(SKIP_BUILD_REMOTE, id)}
			/>
		);
	}
	if (upcoming === undefined) {
		return <Button text={t("line.maxed")} variant="slate" disabled={true} onClick={() => {}} />;
	}
	const office = officeNeeded(id, upcoming.level);
	if (levelOf(state, MAIN_BUILDING) < office) {
		return (
			<Button
				text={t("base.needOffice", { level: office })}
				variant="slate"
				disabled={true}
				textSize={TEXT_SIZES.small}
				onClick={() => {}}
			/>
		);
	}
	return (
		<BuyButton
			price={upcoming.price}
			money={view.money}
			verb={levelOf(state, id) === 0 ? t("common.build") : t("line.upgrade")}
			variant="primary"
			textSize={TEXT_SIZES.small}
			onClick={() => sendToServer(START_BUILD_REMOTE, id)}
		/>
	);
}

function BuildingRow(props: { id: BuildingId; view: PlayerView; now: number; order: number }) {
	const state: BaseState = props.view.base;
	const id = props.id;
	const level = levelOf(state, id);
	const max = BUILDINGS[id].levels.size();
	const job = jobOf(state, id);
	const upcoming = nextBuildingLevel(state, id);
	const left = secondsLeft(state, id, props.now);
	const total = job !== undefined && upcoming !== undefined ? upcoming.seconds : 0;
	const bonus =
		upcoming !== undefined ? `${bonusText(id, level)}  →  ${bonusText(id, upcoming.level)}` : bonusText(id, level);
	// Building takes time: the row says how long before the player pays.
	const detail =
		job === undefined && upcoming !== undefined
			? `${bonus}  ·  ${t("base.time", { time: formatDuration(upcoming.seconds) })}`
			: bonus;
	return (
		<RowCard
			icon={BUILDING_ART[id]}
			title={t(nameKeys.building(id))}
			subtitle={detail}
			progress={
				job !== undefined
					? { share: total > 0 ? 1 - left / total : 0, text: `🏗 ${formatDuration(left)}` }
					: { share: max > 0 ? level / max : 0, text: t("line.level", { level, max }) }
			}
			action={buildingAction(id, props.view, left)}
			actionWidth={168}
			accent={job !== undefined ? COLORS.gold : undefined}
			order={props.order}
		/>
	);
}

function Builders(props: { view: PlayerView }) {
	const state = props.view.base;
	const price = nextBuilderPrice(state);
	return (
		<Card order={1} gap={5}>
			<Label
				text={t("base.builders", { busy: state.jobs.size(), total: state.builders, max: MAX_BUILDERS })}
				display={true}
				order={1}
			/>
			<Label text={t("base.hint")} tone="muted" size={TEXT_SIZES.small} order={2} />
			{price !== undefined && (
				<Button
					text={t("base.hire", { count: price })}
					variant="success"
					disabled={props.view.crystals < price}
					height={BUTTON_HEIGHT.regular}
					onClick={() => sendToServer(HIRE_BUILDER_REMOTE)}
					order={3}
				/>
			)}
		</Card>
	);
}

export function BasePanel() {
	const view = useView();
	const now = useServerClock(1);
	if (view === undefined) {
		return <Label text={t("common.loading")} tone="muted" />;
	}
	return (
		<>
			<Builders view={view} />
			{BUILDING_IDS.map((id, index) => (
				<BuildingRow key={id} id={id} view={view} now={now} order={2 + index} />
			))}
		</>
	);
}
