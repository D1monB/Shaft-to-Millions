// The window after a run. Every number in it is the server's summary.
import React from "@rbxts/react";
import { Players } from "@rbxts/services";
import { RAID_TIERS } from "shared/config/goals/raids";
import { RaidResult } from "shared/features/raids";
import { formatDuration, formatPercent } from "shared/lib/format";
import { t } from "client/lib/i18n";
import {
	AMETHYST,
	BRUSHED_GOLD,
	COLORS,
	Card,
	FONTS,
	GlassLayers,
	Label,
	ORNATE,
	ProgressBar,
} from "client/lib/ui-kit";
import { nameOf } from "./names";
import { tierName } from "./tier-picker";

const ROW_HEIGHT = 26;
/** The share of a team row that the name takes. */
const NAME_WIDTH = 0.34;

function NewBest(props: { order: number }) {
	const [goldTop, goldBottom] = BRUSHED_GOLD.face.Keypoints;
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(1, 0, 0, 34)} LayoutOrder={props.order}>
			<frame
				AnchorPoint={new Vector2(0.5, 0)}
				BackgroundTransparency={1}
				Position={UDim2.fromScale(0.5, 0)}
				Size={new UDim2(0, 240, 0, 30)}
			>
				<GlassLayers tone="gold" top={goldTop.Value} bottom={goldBottom.Value} rim={0} lift={3} />
				<textlabel
					BackgroundTransparency={1}
					Position={new UDim2(0, 8, 0, 3)}
					Size={new UDim2(1, -16, 1, -6)}
					Font={FONTS.display}
					Text={t("raid.result.newBest")}
					TextColor3={COLORS.white}
					TextScaled={true}
					ZIndex={2}
				>
					<uitextsizeconstraint MaxTextSize={20} MinTextSize={10} />
					<uistroke Color={COLORS.outline} Thickness={2} />
				</textlabel>
			</frame>
		</frame>
	);
}

function TeamRow(props: { userId: number; share: number; order: number }) {
	const mine = props.userId === Players.LocalPlayer.UserId;
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(1, 0, 0, ROW_HEIGHT)} LayoutOrder={props.order}>
			<frame BackgroundTransparency={1} Size={UDim2.fromScale(NAME_WIDTH, 1)}>
				<Label text={nameOf(props.userId)} tone={mine ? "gold" : "normal"} truncate={true} />
			</frame>
			<frame
				BackgroundTransparency={1}
				Position={new UDim2(NAME_WIDTH, 8, 0, 2)}
				Size={new UDim2(1 - NAME_WIDTH, -10, 1, -4)}
			>
				<ProgressBar
					progress={props.share}
					color={mine ? BRUSHED_GOLD.face.Keypoints[1].Value : AMETHYST.actionBottom}
					colorTo={mine ? BRUSHED_GOLD.face.Keypoints[0].Value : AMETHYST.actionTop}
					height={ROW_HEIGHT - 4}
					text={formatPercent(props.share)}
				/>
			</frame>
		</frame>
	);
}

export function RaidResultPanel(props: { result: RaidResult }) {
	const result = props.result;
	const time = t("raid.result.time", { time: formatDuration(result.seconds) });
	return (
		<>
			<Label
				text={t(result.won ? "raid.result.won" : "raid.result.lost")}
				display={true}
				size={36}
				align="center"
				color={result.won ? ORNATE.gold : COLORS.danger}
				order={1}
			/>
			<Label text={`${tierName(RAID_TIERS[result.tier])} · ${time}`} display={true} align="center" order={2} />
			{result.newBest && <NewBest order={3} />}
			<Card order={4} gap={2} accent={result.tokens > 0 ? BRUSHED_GOLD.rim : undefined}>
				{result.tokens > 0 ? (
					<Label
						text={t("raid.result.tokens", { tokens: result.tokens })}
						display={true}
						size={24}
						align="center"
						tone="gold"
						order={1}
					/>
				) : (
					<Label text={t("raid.result.noTokens")} align="center" order={1} />
				)}
				{result.weeklyBonus > 0 && (
					<Label
						text={t("raid.result.weekly", { tokens: result.weeklyBonus })}
						display={true}
						align="center"
						tone="gold"
						order={2}
					/>
				)}
			</Card>
			{result.team.size() > 0 && <Label text={t("raid.result.damage")} display={true} order={5} />}
			{result.team.map((member, index) => (
				<TeamRow key={`share_${member.userId}`} userId={member.userId} share={member.share} order={6 + index} />
			))}
		</>
	);
}
