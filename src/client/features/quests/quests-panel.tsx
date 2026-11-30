// The quests panel (decision 055): login streak, today's three quests, the active story quest. Buttons only name the
// reward to claim; the server checks that it is earned. A finished quest gets a gold outline and a shining button.
import React, { useState } from "@rbxts/react";
import { ART } from "shared/config/icons";
import { GiftCard } from "./gift-card";
import { Players } from "@rbxts/services";
import { ROBUX_CHESTS_ALLOWED_ATTRIBUTE } from "shared/features/chests";
import { CHAIN_QUESTS, DAILY_ALL_DONE_REWARD, QuestDef, QuestReward, QuestKind } from "shared/config/quests";
import { StringKey } from "shared/config/i18n";
import { nameKeys } from "shared/features/i18n";
import { PlayerView } from "shared/features/profile";
import {
	CLAIM_QUEST_REMOTE,
	QuestSnapshot,
	dayOf,
	findDaily,
	questProgress,
	scaledDaily,
	streakReward,
	questCrystals,
} from "shared/features/quests";
import { formatMoney } from "shared/lib/format";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { Button, COLORS, Label, RowCard, TEXT_SIZES, Tabs } from "client/lib/ui-kit";

export function snapshotOf(view: PlayerView): QuestSnapshot {
	let drills = 0;
	for (const [, drill] of pairs(view.drills)) {
		if (drill !== undefined) {
			drills += 1;
		}
	}
	return {
		machines: view.line.machines.size(),
		deepestLayer: view.deepestLayer,
		ownedGear: view.gear.owned,
		beltLevel: view.line.beltLevel,
		drills,
	};
}

/** The quest as a sentence: "Mine 250 copper", "Buy Leather Bag". */
export function questText(def: QuestDef): string {
	const target = def.kind === "earnMoney" ? formatMoney(def.target) : tostring(def.target);
	if (def.kind === "mineOre" && def.ore !== undefined) {
		return t("quest.mineOreOf", { target, ore: t(nameKeys.ore(def.ore)) });
	}
	if (def.kind === "gear") {
		return t("quest.gear", { gear: def.gear !== undefined ? t(nameKeys.gear(def.gear)) : "?" });
	}
	return t(`quest.${def.kind}` as StringKey, { target });
}

function randomAllowed(): boolean {
	return Players.LocalPlayer.GetAttribute(ROBUX_CHESTS_ALLOWED_ATTRIBUTE) === true;
}

function rewardText(reward: QuestReward, kind?: QuestKind): string {
	const parts: string[] = [];
	if (reward.money !== undefined && reward.money > 0) {
		parts.push(formatMoney(reward.money));
	}
	const crystals = questCrystals(reward.crystals ?? 0, kind, randomAllowed());
	if (crystals > 0) {
		parts.push(`${crystals} 💎`);
	}
	return parts.join("  +  ");
}

/** A picture per kind of quest, for the row. Emoji with an image in config/icons.ts are drawn as that image. */
const KIND_ART: { readonly [K in QuestKind]: string } = {
	mineOre: "⛏️",
	emptyBlocks: "🧱",
	crits: "⚡",
	treasure: "📦",
	sellBag: "💰",
	earnMoney: "$",
	lineSold: "🏭",
	upgradeMachine: "⬆️",
	openChest: "🎁",
	arenaWaves: "⚔️",
	slay: "💀",
	machines: "🏭",
	layer: "🕳",
	gear: "🛒",
	belt: "🛤",
	drills: "🔩",
};

/** The reward box shows the crystals when there are any, else the money. */
function rewardBox(reward: QuestReward, kind?: QuestKind): { icon: string; text: string } | undefined {
	const crystals = questCrystals(reward.crystals ?? 0, kind, randomAllowed());
	if (crystals > 0) {
		return { icon: "💎", text: `x${crystals}` };
	}
	if (reward.money !== undefined && reward.money > 0) {
		return { icon: "$", text: formatMoney(reward.money) };
	}
	return undefined;
}

function ClaimButton(props: { ready: boolean; claimed: boolean; onClaim: () => void }) {
	if (props.claimed) {
		return (
			<Button
				text={t("quests.claimedLabel")}
				variant="slate"
				disabled={true}
				textSize={TEXT_SIZES.small + 1}
				onClick={() => {}}
			/>
		);
	}
	return (
		<Button
			text={t("quests.claim")}
			variant={props.ready ? "primary" : "crystal"}
			disabled={!props.ready}
			shine={props.ready}
			textSize={TEXT_SIZES.small + 2}
			onClick={props.onClaim}
		/>
	);
}

function QuestCard(props: { def: QuestDef; progress: number; claimed: boolean; onClaim: () => void; order: number }) {
	const done = props.progress >= props.def.target;
	const shown = math.min(props.progress, props.def.target);
	const progressText =
		props.def.kind === "earnMoney"
			? `${formatMoney(shown)} / ${formatMoney(props.def.target)}`
			: `${math.floor(shown)} / ${props.def.target}`;
	return (
		<RowCard
			icon={KIND_ART[props.def.kind]}
			title={questText(props.def)}
			subtitle={rewardText(props.def.reward, props.def.kind)}
			progress={{ share: props.def.target > 0 ? shown / props.def.target : 0, text: progressText }}
			reward={rewardBox(props.def.reward, props.def.kind)}
			action={<ClaimButton ready={done} claimed={props.claimed} onClaim={props.onClaim} />}
			accent={done && !props.claimed ? COLORS.gold : undefined}
			order={props.order}
		/>
	);
}

function StreakCard(props: { view: PlayerView; order: number }) {
	const quests = props.view.quests;
	const today = dayOf(os.time());
	const claimable = quests.loginDay === today && quests.streakClaimedDay !== today && quests.streak >= 1;
	const reward = streakReward(quests.streak);
	return (
		<RowCard
			icon={ART.rewards}
			title={t("quests.streak", { day: math.max(quests.streak, 1) })}
			subtitle={rewardText(reward)}
			reward={rewardBox(reward)}
			action={
				<ClaimButton
					ready={claimable}
					claimed={!claimable}
					onClaim={() => sendToServer(CLAIM_QUEST_REMOTE, "streak")}
				/>
			}
			accent={claimable ? COLORS.gold : undefined}
			order={props.order}
		/>
	);
}

export type QuestTab = "daily" | "story" | "rewards";

function isQuestTab(value: string): value is QuestTab {
	return value === "daily" || value === "story" || value === "rewards";
}

function DailyList(props: { view: PlayerView }) {
	const view = props.view;
	const snapshot = snapshotOf(view);
	const quests = view.quests;
	const elements: React.Element[] = [];
	quests.daily.forEach((entry, index) => {
		const base = findDaily(entry.id);
		if (base === undefined) {
			return;
		}
		const def = scaledDaily(base, view.deepestLayer);
		elements.push(
			<QuestCard
				key={`daily_${index}`}
				def={def}
				progress={questProgress(def, entry.count, snapshot)}
				claimed={entry.claimed}
				onClaim={() => sendToServer(CLAIM_QUEST_REMOTE, "daily", index)}
				order={3 + index}
			/>,
		);
	});
	const allClaimed = quests.daily.size() > 0 && quests.daily.every((entry) => entry.claimed);
	if (allClaimed && !quests.allDoneClaimed) {
		elements.push(
			<Button
				key="allDone"
				text={t("quests.allDone", { crystals: DAILY_ALL_DONE_REWARD.crystals ?? 0 })}
				variant="primary"
				shine={true}
				onClick={() => sendToServer(CLAIM_QUEST_REMOTE, "allDone")}
				order={10}
			/>,
		);
	}
	return <>{elements}</>;
}

function StoryList(props: { view: PlayerView }) {
	const quests = props.view.quests;
	const active = CHAIN_QUESTS[quests.chain];
	if (active === undefined) {
		return <Label text={t("quests.chainDone")} tone="muted" align="center" order={3} />;
	}
	return (
		<>
			<Label
				text={`${t("quests.chain")}: ${quests.chain + 1} / ${CHAIN_QUESTS.size()}`}
				tone="muted"
				size={TEXT_SIZES.small}
				order={3}
			/>
			<QuestCard
				def={active}
				progress={questProgress(active, quests.chainCount, snapshotOf(props.view))}
				claimed={false}
				onClaim={() => sendToServer(CLAIM_QUEST_REMOTE, "chain")}
				order={4}
			/>
			{/* A story step can be skipped (without its reward), e.g. after buying better gear in the store. */}
			<Button
				text={t("quests.skip")}
				variant="slate"
				height={34}
				textSize={TEXT_SIZES.small}
				onClick={() => sendToServer(CLAIM_QUEST_REMOTE, "skip")}
				order={5}
			/>
		</>
	);
}

function QuestsList(props: { view: PlayerView; tab: QuestTab }) {
	const [tab, setTab] = useState<QuestTab>(props.tab);
	const tabs: QuestTab[] = ["daily", "story", "rewards"];
	return (
		<>
			<Tabs
				items={tabs.map((key) => ({ key, label: t(`quests.tab.${key}` as StringKey) }))}
				selected={tab}
				onSelect={(key) => {
					if (isQuestTab(key)) {
						setTab(key);
					}
				}}
				order={1}
			/>
			{tab === "daily" && <DailyList view={props.view} />}
			{tab === "story" && <StoryList view={props.view} />}
			{tab === "rewards" && (
				<>
					<StreakCard view={props.view} order={3} />
					<GiftCard view={props.view} order={4} />
				</>
			)}
		</>
	);
}

export function QuestsPanel(props: { tab?: QuestTab }) {
	const view = useView();
	if (view === undefined) {
		return <Label text={t("common.loading")} tone="muted" />;
	}
	return <QuestsList view={view} tab={props.tab ?? "daily"} />;
}
