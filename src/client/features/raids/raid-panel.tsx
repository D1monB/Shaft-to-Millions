// The raid window: invites, the party, starting a run and the relic shop. It only sends what the player wants.
import React from "@rbxts/react";
import { Players } from "@rbxts/services";
import { StringKey } from "shared/config/i18n";
import { RAID_RULES } from "shared/config/goals/raids";
import { BEACON_REDUCTION, RELIC_IDS, RelicId, SECOND_WIND_HEALTH, THUNDER_EVERY } from "shared/config/combat/relics";
import {
	PartyAction,
	RAID_PARTY_REMOTE,
	RAID_START_REMOTE,
	RELIC_BUY_REMOTE,
	RELIC_CHOOSE_REMOTE,
	RaidLobbyView,
	weeklyWins,
} from "shared/features/raids";
import { activeRelic, nextRelicPrice, relicLevel } from "shared/features/relics";
import { PlayerView } from "shared/features/profile";
import { weekOf } from "shared/features/events";
import { formatPercent } from "shared/lib/format";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { useStore } from "client/lib/store";
import { BUTTON_HEIGHT, Button, ButtonRow, Card, Label, ListRow, rowItemWidth } from "client/lib/ui-kit";
import { nameOf } from "./names";
import { lobbyStore } from "./raid-store";
import { TierPicker } from "./tier-picker";

function party(action: PartyAction, value?: number): void {
	sendToServer(RAID_PARTY_REMOTE, action, value);
}

function Invites(props: { lobby: RaidLobbyView; order: number }) {
	return (
		<>
			{props.lobby.invites.map((invite, index) => (
				<Card key={`invite_${invite.party}`} order={props.order + index}>
					<Label text={t("raid.invitedBy", { name: nameOf(invite.from) })} bold={true} order={1} />
					<ButtonRow count={2} order={2}>
						<Button
							text={t("raid.accept")}
							variant="success"
							height={44}
							width={rowItemWidth(2)}
							onClick={() => party("accept", invite.party)}
							order={1}
						/>
						<Button
							text={t("raid.decline")}
							variant="secondary"
							height={44}
							width={rowItemWidth(2)}
							onClick={() => party("decline", invite.party)}
							order={2}
						/>
					</ButtonRow>
				</Card>
			))}
		</>
	);
}

function PartyCard(props: { lobby: RaidLobbyView; order: number }) {
	const lobby = props.lobby;
	const own = lobby.party;
	const me = Players.LocalPlayer.UserId;
	if (own === undefined) {
		return (
			<Button
				text={t("raid.create")}
				variant="primary"
				height={BUTTON_HEIGHT.primary}
				shine={true}
				onClick={() => party("create")}
				order={props.order}
			/>
		);
	}
	const leads = own.leader === me;
	const idle = lobby.state === "idle";
	return (
		<Card order={props.order}>
			<Label
				text={t("raid.members", { count: own.members.size(), max: RAID_RULES.maxPlayers })}
				display={true}
				order={0}
			/>
			{lobby.state === "lobby" && (
				<Label text={t("raid.startsIn", { seconds: lobby.startsIn })} tone="gold" order={1} />
			)}
			{lobby.state === "running" && <Label text={t("raid.running")} tone="gold" order={1} />}
			{lobby.busy && <Label text={t("raid.serverBusy")} tone="muted" order={2} />}
			{idle && !leads && <Label text={t("raid.leaderStarts")} tone="muted" order={3} />}
			{own.members.map((userId, index) => (
				<Label
					key={`member_${userId}`}
					text={`${userId === own.leader ? "👑" : "👤"} ${nameOf(userId)}`}
					order={index + 5}
				/>
			))}
			{leads &&
				idle &&
				own.members
					.filter((userId) => userId !== me)
					.map((userId, index) => (
						<ListRow
							key={`kick_${userId}`}
							icon="❌"
							text={t("raid.kick", { name: nameOf(userId) })}
							onClick={() => party("kick", userId)}
							order={index + 10}
						/>
					))}
			<Button
				text={t("raid.leaveParty")}
				variant="danger"
				height={44}
				onClick={() => party("leave")}
				order={24}
			/>
		</Card>
	);
}

/** Pinned under the list, so the leader sees Start on a phone without scrolling. */
export function RaidStartFooter() {
	const lobby = useStore(lobbyStore);
	if (lobby.state !== "idle" || lobby.party?.leader !== Players.LocalPlayer.UserId) {
		return undefined;
	}
	return (
		<Button
			text={t("raid.start")}
			variant="primary"
			height={BUTTON_HEIGHT.primary}
			shine={true}
			onClick={() => sendToServer(RAID_START_REMOTE)}
		/>
	);
}

/** Players of this server who can be asked in. The server refuses those already in a party. */
function InviteList(props: { lobby: RaidLobbyView; order: number }) {
	const own = props.lobby.party;
	const me = Players.LocalPlayer.UserId;
	if (props.lobby.state !== "idle" || (own !== undefined && own.leader !== me)) {
		return undefined;
	}
	if (own !== undefined && own.members.size() >= RAID_RULES.maxPlayers) {
		return undefined;
	}
	const others = Players.GetPlayers().filter(
		(player) => player.UserId !== me && !(own?.members.includes(player.UserId) ?? false),
	);
	return (
		<>
			<Label text={t("raid.inviteTitle")} display={true} order={props.order} />
			{others.size() === 0 && <Label text={t("raid.nobody")} tone="muted" order={props.order + 1} />}
			{others.map((player, index) => (
				<ListRow
					key={`ask_${player.UserId}`}
					icon="➕"
					text={t("raid.invite", { name: player.DisplayName })}
					onClick={() => party("invite", player.UserId)}
					order={props.order + 2 + index}
				/>
			))}
		</>
	);
}

/** What a relic does at this level (the first level for one not owned yet). */
function relicText(id: RelicId, level: number): string {
	const index = math.max(level, 1) - 1;
	if (id === "second_wind") {
		return t("relic.second_wind.text", { value: formatPercent(SECOND_WIND_HEALTH[index]) });
	}
	if (id === "thunder_echo") {
		return t("relic.thunder_echo.text", { every: THUNDER_EVERY[index] });
	}
	return t("relic.party_beacon.text", { value: formatPercent(BEACON_REDUCTION[index]) });
}

const RELIC_ICONS: { readonly [K in RelicId]: string } = {
	second_wind: "❤️",
	thunder_echo: "⚡",
	party_beacon: "🛡️",
};

function RelicCard(props: { view: PlayerView; id: RelicId; locked: boolean; order: number }) {
	const { view, id } = props;
	const level = relicLevel(view.relics, id);
	const price = nextRelicPrice(view.relics, id);
	const active = activeRelic(view.relics)?.id === id;
	const count = level > 0 && !active ? 2 : 1;
	const title = `${RELIC_ICONS[id]} ${t(`relic.${id}` as StringKey)}`;
	return (
		<Card order={props.order}>
			<Label
				text={level > 0 ? `${title} · ${t("raid.level", { level })}` : title}
				display={true}
				tone={active ? "gold" : "normal"}
				order={1}
			/>
			<Label text={relicText(id, level)} order={2} />
			{active && <Label text={t("raid.active")} tone="gold" order={3} />}
			<ButtonRow count={count} order={4}>
				<Button
					text={
						price === undefined ? t("raid.maxed") : t(level === 0 ? "raid.buy" : "raid.upgrade", { price })
					}
					variant="crystal"
					height={44}
					width={rowItemWidth(count)}
					disabled={props.locked || price === undefined || view.guardian.tokens < price}
					onClick={() => sendToServer(RELIC_BUY_REMOTE, id)}
					order={1}
				/>
				{count === 2 && (
					<Button
						text={t("raid.use")}
						variant="success"
						height={44}
						width={rowItemWidth(count)}
						disabled={props.locked}
						onClick={() => sendToServer(RELIC_CHOOSE_REMOTE, id)}
						order={2}
					/>
				)}
			</ButtonRow>
		</Card>
	);
}

/** How far the weekly goal is. The server counts; the device clock only picks which week to show. */
function weeklyGoal(view: PlayerView): string {
	const wins = weeklyWins(view.guardian, weekOf(os.time()));
	return wins >= RAID_RULES.weeklyWins
		? `🏆 ${t("raid.weeklyClaimed")}`
		: `🏆 ${t("raid.weekly", { wins, target: RAID_RULES.weeklyWins, tokens: RAID_RULES.weeklyBonus })}`;
}

export function RaidPanel() {
	const lobby = useStore(lobbyStore);
	const view = useView();
	return (
		<>
			{view !== undefined && <TierPicker view={view} lobby={lobby} order={1} />}
			<Label text={t("raid.info")} order={2} />
			{view !== undefined && <Label text={weeklyGoal(view)} tone="gold" order={3} />}
			<Invites lobby={lobby} order={10} />
			<PartyCard lobby={lobby} order={20} />
			<InviteList lobby={lobby} order={30} />
			{view !== undefined && (
				<Label
					text={`${t("raid.relics")} · ${t("raid.tokens", { count: view.guardian.tokens })}`}
					display={true}
					tone="gold"
					order={50}
				/>
			)}
			{view !== undefined &&
				RELIC_IDS.map((id, index) => (
					<RelicCard key={id} view={view} id={id} locked={lobby.state !== "idle"} order={51 + index} />
				))}
		</>
	);
}
