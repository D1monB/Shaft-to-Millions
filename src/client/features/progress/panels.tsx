import { Players } from "@rbxts/services";
// The calendar, rebirth and titles panels (decision 070). Buttons only ask; the server checks and pays.
import React, { useState } from "@rbxts/react";
import { CALENDAR_DAYS } from "shared/config/goals/retention";
import { StringKey } from "shared/config/i18n";
import { ART } from "shared/config/ui/icons";
import {
	ACHIEVEMENTS,
	CLAIM_CALENDAR_REMOTE,
	REBIRTH_REMOTE,
	REBIRTH_REWARD_CRYSTALS,
	SET_TITLE_REMOTE,
	TITLE_HIDDEN,
	calendarReward,
	canClaimCalendar,
	isUnlocked,
	rankOf,
	rebirthMultiplier,
	rebirthPrice,
	statsOfProfile,
} from "shared/features/progress";
import { dayOf } from "shared/features/quests";
import { formatCompact, formatMoney } from "shared/lib/format";
import { ROBUX_CHESTS_ALLOWED_ATTRIBUTE } from "shared/features/chests";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import {
	BUTTON_HEIGHT,
	AMETHYST,
	Button,
	COLORS,
	Card,
	Diamond,
	FONTS,
	GlassLayers,
	Glyph,
	Label,
	ORNATE,
	ProgressBar,
	RADIUS,
	TEXT_SIZES,
} from "client/lib/ui-kit";

function rewardLine(day: number, layer: number): string {
	const reward = calendarReward(day, layer);
	const parts: string[] = [`${reward.crystals} 💎`];
	if (reward.money > 0) {
		parts.push(formatMoney(reward.money));
	}
	if (reward.boosters.size() > 0) {
		parts.push("⚡");
	}
	return parts.join(" + ");
}

export function CalendarPanel() {
	const view = useView();
	if (view === undefined) {
		return <Label text={t("common.loading")} tone="muted" />;
	}
	const open = canClaimCalendar(view.calendar, dayOf(os.time()));
	const nextDay = view.calendar.claimed + 1;
	const days: number[] = [];
	for (let day = 1; day <= CALENDAR_DAYS; day++) {
		days.push(day);
	}
	return (
		<>
			<Label
				text={`${view.calendar.claimed} / ${CALENDAR_DAYS}`}
				display={true}
				tone="gold"
				align="center"
				order={1}
			/>
			<Button
				text={open ? t("calendar.claim", { day: nextDay }) : t("calendar.tomorrow")}
				variant="gold"
				shine={open}
				disabled={!open}
				height={BUTTON_HEIGHT.primary}
				onClick={() => sendToServer(CLAIM_CALENDAR_REMOTE)}
				order={2}
			/>
			<frame
				BackgroundTransparency={1}
				Size={new UDim2(1, -4, 0, 0)}
				AutomaticSize={Enum.AutomaticSize.Y}
				LayoutOrder={3}
			>
				<uigridlayout
					CellSize={new UDim2(0.2, -8, 0, 92)}
					CellPadding={new UDim2(0, 8, 0, 8)}
					SortOrder={Enum.SortOrder.LayoutOrder}
				/>
				<uipadding PaddingTop={new UDim(0, 3)} PaddingLeft={new UDim(0, 3)} PaddingBottom={new UDim(0, 3)} />
				{days.map((day) => (
					<DayTile
						key={`day_${day}`}
						day={day}
						reward={rewardLine(day, view.deepestLayer)}
						state={day <= view.calendar.claimed ? "taken" : day === nextDay ? "next" : "later"}
					/>
				))}
			</frame>
		</>
	);
}

/** One day of the calendar: taken (green, ticked), the next one (gold) or still ahead. */
function DayTile(props: { day: number; reward: string; state: "taken" | "next" | "later" }) {
	const upNext = props.state === "next";
	const taken = props.state === "taken";
	return (
		<frame BackgroundTransparency={1} LayoutOrder={props.day}>
			<GlassLayers
				radius={RADIUS.large}
				tone={upNext ? "gold" : "violet"}
				top={taken ? Color3.fromRGB(34, 70, 62) : AMETHYST.cellTop}
				bottom={taken ? Color3.fromRGB(16, 34, 34) : AMETHYST.cellBottom}
				rim={upNext ? 0 : 0.45}
				thickness={upNext ? 2.5 : 1.5}
			/>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 6, 0, 8)}
				Size={new UDim2(1, -12, 0, 24)}
				Font={FONTS.display}
				Text={t("calendar.day", { day: props.day })}
				TextColor3={upNext ? ORNATE.gold : ORNATE.text}
				TextScaled={true}
				ZIndex={3}
			>
				<uitextsizeconstraint MaxTextSize={18} MinTextSize={9} />
				<uistroke Color={COLORS.outline} Thickness={1.4} />
			</textlabel>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 5, 0, 36)}
				Size={new UDim2(1, -10, 1, -42)}
				Font={FONTS.body}
				Text={taken ? "✅" : props.reward}
				TextColor3={ORNATE.muted}
				TextScaled={true}
				TextWrapped={true}
				ZIndex={3}
			>
				<uitextsizeconstraint MaxTextSize={taken ? 30 : 15} MinTextSize={9} />
			</textlabel>
		</frame>
	);
}

export function RebirthPanel() {
	const view = useView();
	const [armed, setArmed] = useState(false);
	if (view === undefined) {
		return <Label text={t("common.loading")} tone="muted" />;
	}
	const price = rebirthPrice(view.rebirths);
	return (
		<>
			<Card order={1} gap={6}>
				<Label
					text={t("rebirth.now", { count: view.rebirths, value: rebirthMultiplier(view.rebirths) })}
					display={true}
					order={1}
				/>
				<Label
					text={t("rebirth.info", {
						crystals:
							Players.LocalPlayer.GetAttribute(ROBUX_CHESTS_ALLOWED_ATTRIBUTE) === true
								? REBIRTH_REWARD_CRYSTALS
								: 0,
					})}
					tone="muted"
					order={2}
				/>
				{price !== undefined ? (
					<>
						<Label
							text={t("rebirth.next", { value: rebirthMultiplier(view.rebirths + 1) })}
							tone="success"
							order={3}
						/>
						<ProgressBar
							progress={view.money / price}
							text={`${formatMoney(view.money)} / ${formatMoney(price)}`}
							height={22}
							order={4}
						/>
					</>
				) : (
					<Label text={t("line.maxed")} tone="success" order={3} />
				)}
			</Card>
			{price !== undefined && (
				<Button
					text={armed ? t("admin.confirm") : t("rebirth.button")}
					variant="danger"
					disabled={view.money < price}
					height={BUTTON_HEIGHT.primary}
					onClick={() => {
						if (armed) {
							sendToServer(REBIRTH_REMOTE);
							setArmed(false);
						} else {
							setArmed(true);
						}
					}}
					order={2}
				/>
			)}
		</>
	);
}

/** A bar still filling runs violet to cyan; a met goal turns gold. */
const BAR_GOING = { from: Color3.fromRGB(170, 70, 230), to: Color3.fromRGB(96, 232, 255) };
const BAR_DONE = { from: Color3.fromRGB(240, 164, 40), to: Color3.fromRGB(255, 232, 130) };

/** One of the two things a rank asks for, with how far the player is. */
function Requirement(props: { label: StringKey; value: number; target: number; order: number }) {
	const shown = math.min(props.value, props.target);
	const colors = props.value >= props.target ? BAR_DONE : BAR_GOING;
	return (
		<ProgressBar
			progress={props.target > 0 ? shown / props.target : 0}
			color={colors.from}
			colorTo={colors.to}
			text={t(props.label, { value: `${formatCompact(shown)} / ${formatCompact(props.target)}` })}
			height={18}
			order={props.order}
		/>
	);
}

type RankState = "locked" | "reached" | "current";

const SOCKET_ICONS: { readonly [K in RankState]: string } = { locked: ART.lock, reached: "🏅", current: ART.trophy };
const SOCKET = 62;
const ROW_LEFT = 12;
const CONTENT_LEFT = ROW_LEFT + SOCKET + 14;
const LOCKED_ROW = 108;
const REACHED_ROW = 86;

/** One line of a rank row; it shrinks to fit, so a long translation never leaves the card. */
function RowText(props: { text: string; size: number; height: number; color: Color3; order: number }) {
	return (
		<textlabel
			BackgroundTransparency={1}
			Size={new UDim2(1, 0, 0, props.height)}
			Font={FONTS.display}
			Text={props.text}
			TextColor3={props.color}
			TextScaled={true}
			TextXAlignment={Enum.TextXAlignment.Left}
			LayoutOrder={props.order}
		>
			<uitextsizeconstraint MaxTextSize={props.size} MinTextSize={9} />
			<uistroke Color={COLORS.outline} Thickness={1.4} />
		</textlabel>
	);
}

/** A glass card with the rank's socket (lock, medal or trophy) on the left and its texts and bars on the right. */
function RankRow(props: React.PropsWithChildren<{ state: RankState; color: Color3; order: number }>) {
	const unlocked = props.state !== "locked";
	const current = props.state === "current";
	return (
		<frame
			BackgroundTransparency={1}
			Size={new UDim2(1, 0, 0, unlocked ? REACHED_ROW : LOCKED_ROW)}
			LayoutOrder={props.order}
		>
			<frame BackgroundTransparency={1} Position={new UDim2(0, 3, 0, 2)} Size={new UDim2(1, -6, 1, -8)}>
				<GlassLayers
					radius={RADIUS.large}
					tone={current ? "gold" : "violet"}
					top={AMETHYST.cellTop}
					bottom={AMETHYST.panelBottom}
					rim={unlocked ? 0 : 0.35}
				/>
				{/* A reached rank wears its own colour as a second line inside the rim. */}
				{unlocked && (
					<frame BackgroundTransparency={1} Position={new UDim2(0, 3, 0, 3)} Size={new UDim2(1, -6, 1, -6)}>
						<uicorner CornerRadius={RADIUS.medium} />
						<uistroke Color={props.color} Thickness={1.5} Transparency={0.2} />
					</frame>
				)}
				<frame
					AnchorPoint={new Vector2(0, 0.5)}
					BackgroundTransparency={1}
					Position={new UDim2(0, ROW_LEFT, 0.5, 0)}
					Size={new UDim2(0, SOCKET, 0, SOCKET)}
					ZIndex={2}
				>
					<GlassLayers
						radius={RADIUS.medium}
						tone={unlocked ? "gold" : "violet"}
						top={AMETHYST.boardBottom}
						bottom={unlocked ? AMETHYST.cellTop : AMETHYST.boardTop}
						rim={unlocked ? 0 : 0.4}
						lift={0}
					/>
					<Glyph
						icon={SOCKET_ICONS[props.state]}
						position={new UDim2(0, 9, 0, 9)}
						size={new UDim2(1, -18, 1, -18)}
						textSize={34}
						zIndex={2}
					/>
					<Diamond x={SOCKET / 2} y={0} size={9} tone={unlocked ? "gold" : "violet"} />
				</frame>
				<frame
					BackgroundTransparency={1}
					Position={new UDim2(0, CONTENT_LEFT, 0, 0)}
					Size={new UDim2(1, -(CONTENT_LEFT + 14), 1, 0)}
					ZIndex={2}
				>
					<uilistlayout
						Padding={new UDim(0, 5)}
						SortOrder={Enum.SortOrder.LayoutOrder}
						VerticalAlignment={Enum.VerticalAlignment.Center}
					/>
					{props.children}
				</frame>
			</frame>
		</frame>
	);
}

/** The ladder of ranks. The only button shows or hides the player's rank over the head. */
export function TitlesPanel() {
	const view = useView();
	if (view === undefined) {
		return <Label text={t("common.loading")} tone="muted" />;
	}
	const stats = statsOfProfile(view);
	const current = rankOf(stats);
	const hidden = view.title === TITLE_HIDDEN;
	return (
		<>
			<Label text={t("title.rule")} tone="muted" size={TEXT_SIZES.small} order={0} />
			{current !== undefined && (
				<Button
					text={hidden ? t("title.wear") : t("title.hide")}
					variant={hidden ? "success" : "slate"}
					height={40}
					onClick={() => sendToServer(SET_TITLE_REMOTE, hidden)}
					order={1}
				/>
			)}
			{ACHIEVEMENTS.map((def, index) => {
				const unlocked = isUnlocked(def, stats);
				const color = Color3.fromRGB(def.color[0], def.color[1], def.color[2]);
				return (
					<RankRow
						key={def.id}
						order={2 + index}
						color={color}
						state={!unlocked ? "locked" : current?.id === def.id ? "current" : "reached"}
					>
						<RowText
							text={t(`title.${def.id}` as StringKey)}
							size={19}
							height={20}
							color={unlocked ? color : ORNATE.text}
							order={1}
						/>
						<RowText
							text={t("title.goal", { ore: formatCompact(def.ore), wave: def.wave })}
							size={TEXT_SIZES.small}
							height={16}
							color={ORNATE.muted}
							order={2}
						/>
						{unlocked ? (
							<RowText
								text={current?.id === def.id ? t("title.current") : t("title.reached")}
								size={TEXT_SIZES.small}
								height={16}
								color={COLORS.success}
								order={3}
							/>
						) : (
							<>
								<Requirement label="title.ore" value={stats.ore} target={def.ore} order={3} />
								<Requirement label="title.wave" value={stats.wave} target={def.wave} order={4} />
							</>
						)}
					</RankRow>
				);
			})}
		</>
	);
}
