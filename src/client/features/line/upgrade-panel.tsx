// The upgrade panel of one bought machine: four cards (speed, double output, quality, queue) and the conveyor. The button only sends
// the intent; the server checks the owner, the distance and the price.
import React from "@rbxts/react";
import { ART } from "shared/config/icons";
import { BELT_TRACKS, BeltTrack, LINE_MACHINES, LineUpgradeTrack } from "shared/config/line";
import { formatPercent } from "shared/lib/format";
import { StringKey } from "shared/config/i18n";
import { nameKeys } from "shared/features/i18n";
import {
	LineState,
	UPGRADE_BELT_REMOTE,
	UPGRADE_LINE_MACHINE_REMOTE,
	UpgradeRow,
	beltTrackLevels,
	beltTrackNow,
	hopperCapacity,
	formatUpgradeValue,
	nextBeltLevel,
	upgradeRows,
} from "shared/features/line";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import {
	ArtTile,
	BUTTON_RAMPS,
	BuyButton,
	Button,
	COLORS,
	CardStrip,
	FONTS,
	Label,
	RowCard,
	StripSlot,
	TEXT_SIZES,
} from "client/lib/ui-kit";

const ACTION_WIDTH = 168;

const TRACK_ART: { readonly [K in LineUpgradeTrack]: string } = {
	speed: ART.speed,
	duplicate: ART.coinStack,
	quality: ART.stars,
	capacity: ART.box,
};

const BELT_ART: { readonly [K in BeltTrack]: string } = {
	speed: ART.energy,
	capacity: ART.crate,
	polish: ART.star,
};

function MaxedButton() {
	return <Button text={t("line.maxed")} variant="slate" disabled={true} onClick={() => {}} />;
}

function TrackRow(props: { index: number; row: UpgradeRow; money: number; order: number }) {
	const row = props.row;
	const next_ = row.upgrade;
	const current = formatUpgradeValue(row.track, row.value);
	const change = next_ !== undefined ? `${current} → ${formatUpgradeValue(row.track, next_.value)}` : current;
	return (
		<RowCard
			icon={TRACK_ART[row.track]}
			title={`${t(`line.track.${row.track}` as StringKey)}   ${change}`}
			subtitle={t(`line.track.${row.track}.hint` as StringKey)}
			progress={{
				share: row.maxLevel > 0 ? row.level / row.maxLevel : 0,
				text: t("line.level", { level: row.level, max: row.maxLevel }),
			}}
			action={
				next_ !== undefined ? (
					<BuyButton
						price={next_.price}
						money={props.money}
						verb={t("line.upgrade")}
						variant="primary"
						textSize={TEXT_SIZES.small}
						onClick={() => sendToServer(UPGRADE_LINE_MACHINE_REMOTE, props.index, row.track)}
					/>
				) : (
					<MaxedButton />
				)
			}
			actionWidth={ACTION_WIDTH}
			order={props.order}
		/>
	);
}

/** A belt track value as the player reads it: speed "×1.3", silo "750", polish "+6%". */
function beltValue(track: BeltTrack, value: number): string {
	if (track === "capacity") {
		return `${value}`;
	}
	return track === "polish" ? `+${formatPercent(value)}` : `×${value}`;
}

/** One belt track (decision 069); the speed row also sits in every machine panel. */
function BeltRow(props: { track: BeltTrack; line: LineState; money: number; order: number }) {
	const now = beltTrackNow(props.line, props.track);
	const step = nextBeltLevel(props.line, props.track);
	const key = props.track === "speed" ? "belt" : props.track === "capacity" ? "silo" : "polish";
	const max = beltTrackLevels(props.track).size();
	const change =
		step !== undefined
			? `${beltValue(props.track, now.value)} → ${beltValue(props.track, step.value)}`
			: beltValue(props.track, now.value);
	return (
		<RowCard
			icon={BELT_ART[props.track]}
			title={`${t(`line.track.${key}` as StringKey)}   ${change}`}
			subtitle={t(`line.track.${key}.hint` as StringKey)}
			progress={{
				share: max > 0 ? now.level / max : 0,
				text: t("line.level", { level: now.level, max }),
			}}
			action={
				step !== undefined ? (
					<BuyButton
						price={step.price}
						money={props.money}
						verb={t("line.upgrade")}
						variant="primary"
						textSize={TEXT_SIZES.small}
						onClick={() => sendToServer(UPGRADE_BELT_REMOTE, props.track)}
					/>
				) : (
					<MaxedButton />
				)
			}
			actionWidth={ACTION_WIDTH}
			order={props.order}
		/>
	);
}

const MACHINE_TILE = 66;

/** The factory as a chain of numbered machine tiles; the ones not built yet carry a lock. */
function MachineChain(props: { line: LineState; order: number }) {
	return (
		<CardStrip cardWidth={MACHINE_TILE} cardHeight={MACHINE_TILE} order={props.order}>
			{LINE_MACHINES.map((def, index) => {
				const built = props.line.machines[index] !== undefined;
				return (
					<StripSlot key={def.id} width={MACHINE_TILE} height={MACHINE_TILE} order={index}>
						<ArtTile
							icon={built ? "🏭" : "🔒"}
							ramp={built ? BUTTON_RAMPS.crystal : BUTTON_RAMPS.slate}
							size={UDim2.fromScale(1, 1)}
						/>
						<textlabel
							AnchorPoint={new Vector2(1, 1)}
							BackgroundTransparency={1}
							Position={new UDim2(1, -4, 1, -2)}
							Size={new UDim2(1, -8, 0, 18)}
							Font={FONTS.number}
							Text={tostring(index + 1)}
							TextColor3={COLORS.white}
							TextSize={17}
							TextXAlignment={Enum.TextXAlignment.Right}
							ZIndex={4}
						>
							<uistroke Color={COLORS.outline} Thickness={2} />
						</textlabel>
					</StripSlot>
				);
			})}
		</CardStrip>
	);
}

/** The belt itself, opened by the prompt on any conveyor piece (decision 069). */
export function BeltPanel() {
	const view = useView();
	if (view === undefined) {
		return <Label text={t("common.loading")} tone="muted" />;
	}
	return (
		<>
			<MachineChain line={view.line} order={1} />
			<Label
				text={t("line.inSilo", { count: view.line.intake.size(), max: hopperCapacity(view.line) })}
				order={2}
			/>
			{BELT_TRACKS.map((track, index) => (
				<BeltRow key={track} track={track} line={view.line} money={view.money} order={3 + index} />
			))}
		</>
	);
}

export function UpgradePanel(props: { index: number }) {
	const view = useView();
	const def = LINE_MACHINES[props.index];
	const machine = view?.line.machines[props.index];
	if (view === undefined || def === undefined || machine === undefined) {
		return <Label text={t("common.loading")} tone="muted" />;
	}
	return (
		<>
			<Label text={t("line.makes", { name: t(nameKeys.machineOutput(def.id)) })} display={true} order={1} />
			<Label text={t("line.inQueue", { count: machine.queue.size() })} tone="muted" order={2} />
			{upgradeRows(view.line, props.index).map((row, index) => (
				<TrackRow key={row.track} index={props.index} row={row} money={view.money} order={3 + index} />
			))}
			<BeltRow key="belt" track="speed" line={view.line} money={view.money} order={20} />
		</>
	);
}
