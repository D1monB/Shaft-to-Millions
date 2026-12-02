// The quests window (decision 055; laid out after the Quests mockup, decision 092): tabs for the story chain, today's
// quests and the rewards (login streak and playtime gift). Each row has its picture, the quest, a progress bar, what it
// pays and the claim button. Buttons only name the reward to claim; the server checks that it is earned.
import React, { useState } from "@rbxts/react";
import { ART } from "shared/config/ui/icons";
import { Players } from "@rbxts/services";
import { ROBUX_CHESTS_ALLOWED_ATTRIBUTE } from "shared/features/chests";
import { CHAIN_QUESTS, DAILY_ALL_DONE_REWARD, QuestDef, QuestReward, QuestKind } from "shared/config/goals/quests";
import { StringKey } from "shared/config/i18n";
import { PLAYTIME_GIFTS } from "shared/config/shop/gifts";
import { CLAIM_GIFT_REMOTE, giftMoney, nextGift } from "shared/features/gifts";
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
import { closePanel } from "client/lib/panels";
import {
	BUTTON_HEIGHT,
	Button,
	COLORS,
	CloseSquare,
	FONTS,
	Glyph,
	MockupWindow,
	RADIUS,
	SlabFace,
	TEXT_SIZES,
	WindowTitle,
	useFromScreen,
	windowRoom,
} from "client/lib/ui-kit";
import { UI_ART } from "shared/config/ui/ui-art";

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

interface RewardLine {
	readonly icon: string;
	readonly text: string;
}

/** What goes into the reward box: crystals and money, each on its own line. */
function rewardLines(reward: QuestReward, kind?: QuestKind): RewardLine[] {
	const lines: RewardLine[] = [];
	const crystals = questCrystals(reward.crystals ?? 0, kind, randomAllowed());
	if (crystals > 0) {
		lines.push({ icon: "💎", text: `x${crystals}` });
	}
	if (reward.money !== undefined && reward.money > 0) {
		lines.push({ icon: "$", text: formatMoney(reward.money) });
	}
	return lines;
}

/** A picture per kind of quest, for the row. Emoji with an image in config/icons.ts are drawn as that image. */
const KIND_ART: { readonly [K in QuestKind]: string } = {
	mineOre: UI_ART.quest_mine,
	emptyBlocks: UI_ART.quest_blocks,
	crits: UI_ART.quest_crit,
	treasure: UI_ART.quest_treasure,
	sellBag: UI_ART.quest_sell,
	earnMoney: UI_ART.cur_cash,
	lineSold: UI_ART.quest_line,
	upgradeMachine: UI_ART.sys_upgrade_arrow,
	openChest: UI_ART.chest_pet,
	arenaWaves: UI_ART.quest_waves,
	slay: UI_ART.quest_slay,
	machines: UI_ART.factory,
	layer: UI_ART.quest_layer,
	gear: UI_ART.nav_shop,
	belt: UI_ART.quest_belt,
	drills: UI_ART.quest_drill,
};

const SIZE = new Vector2(940, 560);
/** The window never covers the whole screen. */
const MAX_SCALE = 0.92;
const ROOM_SHARE = 0.96;
const MARGIN = 26;
/** A row, left to right: picture, the quest with its progress, what it pays, the button. */
const ROW = new Vector2(888, 118);
const ICON_SIZE = 80;
const TEXT_X = 110;
const TEXT_WIDTH = 418;
const REWARD_X = 546;
const REWARD_WIDTH = 170;
const REWARD_HEIGHT = 92;
const BUTTON_X = 734;
const BUTTON_WIDTH = 140;
const ACTION_HEIGHT = 48;
/** The tap area reaches this far above and below the row button and the tabs. */
const HIT_SLOP = 4;

const LINE_COLOR = Color3.fromRGB(191, 138, 232);
const MUTED = Color3.fromRGB(212, 194, 226);
const GREEN = new ColorSequence(Color3.fromRGB(90, 234, 168), Color3.fromRGB(24, 160, 110));
const BLUE = new ColorSequence(Color3.fromRGB(96, 206, 255), Color3.fromRGB(161, 80, 224));

/** A line of text placed in the window's pixels; long translations shrink instead of being cut. */
function Words(props: {
	text: string;
	x: number;
	y: number;
	width: number;
	height: number;
	size: number;
	color?: Color3;
	align?: Enum.TextXAlignment;
	wrap?: boolean;
}) {
	return (
		<textlabel
			BackgroundTransparency={1}
			Position={new UDim2(0, props.x, 0, props.y)}
			Size={new UDim2(0, props.width, 0, props.height)}
			Font={FONTS.display}
			Text={props.text}
			TextColor3={props.color ?? COLORS.white}
			TextScaled={true}
			TextWrapped={props.wrap === true}
			TextXAlignment={props.align ?? Enum.TextXAlignment.Left}
			ZIndex={5}
		>
			<uitextsizeconstraint MaxTextSize={props.size} MinTextSize={10} />
			<uistroke Color={COLORS.outline} Thickness={1.6} />
		</textlabel>
	);
}

function ProgressLine(props: { share: number; text: string; done: boolean }) {
	const share = math.clamp(props.share, 0, 1);
	return (
		<frame
			BackgroundColor3={Color3.fromRGB(24, 14, 32)}
			Position={new UDim2(0, TEXT_X, 0, 70)}
			Size={new UDim2(0, TEXT_WIDTH, 0, 28)}
			ZIndex={4}
		>
			<uicorner CornerRadius={RADIUS.round} />
			<uistroke Color={LINE_COLOR} Thickness={1.2} Transparency={0.4} />
			<frame
				BackgroundColor3={COLORS.white}
				BorderSizePixel={0}
				Size={new UDim2(share, 0, 1, 0)}
				Visible={share > 0}
				ZIndex={4}
			>
				<uicorner CornerRadius={RADIUS.round} />
				<uigradient Rotation={90} Color={props.done ? GREEN : BLUE} />
			</frame>
			<Words
				text={props.text}
				x={0}
				y={3}
				width={TEXT_WIDTH}
				height={22}
				size={19}
				align={Enum.TextXAlignment.Center}
			/>
		</frame>
	);
}

/** What the row pays: one plate, the rewards side by side, each picture above its amount. */
function RewardBox(props: { lines: ReadonlyArray<RewardLine> }) {
	const count = props.lines.size();
	if (count === 0) {
		return undefined;
	}
	const column = REWARD_WIDTH / count;
	const icon = math.min(46, column - 10);
	return (
		<frame
			BackgroundColor3={Color3.fromRGB(36, 21, 48)}
			BackgroundTransparency={0.2}
			Position={new UDim2(0, REWARD_X, 0, (ROW.Y - REWARD_HEIGHT) / 2)}
			Size={new UDim2(0, REWARD_WIDTH, 0, REWARD_HEIGHT)}
			ZIndex={4}
		>
			<uicorner CornerRadius={RADIUS.xlarge} />
			<uistroke Color={LINE_COLOR} Thickness={1.5} Transparency={0.4} />
			{props.lines.map((line, index) => (
				<React.Fragment key={`reward_${index}`}>
					<Glyph
						icon={line.icon}
						position={new UDim2(0, index * column + (column - icon) / 2, 0, 10)}
						size={new UDim2(0, icon, 0, 46)}
						textSize={34}
						zIndex={5}
					/>
					<Words
						text={line.text}
						x={index * column + 4}
						y={60}
						width={column - 8}
						height={24}
						size={22}
						align={Enum.TextXAlignment.Center}
					/>
				</React.Fragment>
			))}
		</frame>
	);
}

interface RowProps {
	readonly icon: string;
	readonly title: string;
	readonly progress?: { readonly share: number; readonly text: string };
	readonly reward: ReadonlyArray<RewardLine>;
	readonly button: {
		readonly text: string;
		readonly ready: boolean;
		readonly claimed: boolean;
		readonly onClick: () => void;
	};
	readonly order: number;
}

/**
 * The row's action, always the same size: gold when there is something to take, dark green once it was taken, dark
 * while the quest runs. Only a gold one can be pressed.
 */
function ActionButton(props: { text: string; ready: boolean; claimed: boolean; onClick: () => void }) {
	const waiting = props.claimed ? "btn_claimed" : "btn_dark";
	return (
		<frame
			BackgroundTransparency={1}
			Position={new UDim2(0, BUTTON_X, 0, (ROW.Y - ACTION_HEIGHT) / 2 - 2)}
			Size={new UDim2(0, BUTTON_WIDTH, 0, ACTION_HEIGHT)}
			ZIndex={5}
		>
			<Button
				text={props.text}
				variant="gold"
				art={props.ready ? "btn_gold" : waiting}
				disabled={!props.ready}
				height={ACTION_HEIGHT}
				textSize={20}
				hitSlop={HIT_SLOP}
				onClick={props.onClick}
			/>
		</frame>
	);
}

/** One row of the mockup: picture, quest and progress, what it pays, the button. A ready one gets a gold line. */
function QuestRow(props: RowProps) {
	const ready = props.button.ready && !props.button.claimed;
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(0, ROW.X, 0, ROW.Y)} LayoutOrder={props.order} ZIndex={3}>
			<SlabFace
				radius={RADIUS.xlarge}
				transparency={0.28}
				accent={ready ? COLORS.gold : undefined}
				glow={ready}
				thickness={1.5}
			/>
			<Glyph
				icon={props.icon}
				position={new UDim2(0, 14, 0, (ROW.Y - ICON_SIZE) / 2)}
				size={new UDim2(0, ICON_SIZE, 0, ICON_SIZE)}
				textSize={56}
				zIndex={4}
			/>
			<Words
				text={props.title}
				x={TEXT_X}
				// Without a progress bar the title stands in the middle of the row.
				y={props.progress !== undefined ? 18 : (ROW.Y - 48) / 2}
				width={TEXT_WIDTH}
				height={48}
				size={26}
				wrap={true}
			/>
			{props.progress !== undefined && (
				<ProgressLine
					share={props.progress.share}
					text={props.progress.text}
					done={props.progress.share >= 1}
				/>
			)}
			<RewardBox lines={props.reward} />
			<ActionButton
				text={
					props.button.claimed ? t("quests.claimedLabel") : ready ? props.button.text : t("quests.inProgress")
				}
				ready={ready}
				claimed={props.button.claimed}
				onClick={props.button.onClick}
			/>
		</frame>
	);
}

function questRow(def: QuestDef, progress: number, claimed: boolean, onClaim: () => void, order: number, key: string) {
	const shown = math.min(progress, def.target);
	const progressText =
		def.kind === "earnMoney"
			? `${formatMoney(shown)} / ${formatMoney(def.target)}`
			: `${math.floor(shown)} / ${def.target}`;
	return (
		<QuestRow
			key={key}
			icon={KIND_ART[def.kind]}
			title={questText(def)}
			progress={{ share: def.target > 0 ? shown / def.target : 0, text: progressText }}
			reward={rewardLines(def.reward, def.kind)}
			button={{ text: t("quests.claim"), ready: progress >= def.target, claimed, onClick: onClaim }}
			order={order}
		/>
	);
}

export type QuestTab = "daily" | "story" | "rewards";

/** In the mockup's order: the main line first. */
const TABS: ReadonlyArray<QuestTab> = ["story", "daily", "rewards"];

function DailyRows(props: { view: PlayerView }) {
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
			questRow(
				def,
				questProgress(def, entry.count, snapshot),
				entry.claimed,
				() => sendToServer(CLAIM_QUEST_REMOTE, "daily", index),
				index,
				`daily_${index}`,
			),
		);
	});
	const allClaimed = quests.daily.size() > 0 && quests.daily.every((entry) => entry.claimed);
	if (allClaimed && !quests.allDoneClaimed) {
		elements.push(
			<frame key="allDone" BackgroundTransparency={1} Size={new UDim2(0, ROW.X, 0, 58)} LayoutOrder={10}>
				<Button
					text={t("quests.allDone", { crystals: DAILY_ALL_DONE_REWARD.crystals ?? 0 })}
					variant="primary"
					shine={true}
					height={BUTTON_HEIGHT.primary}
					textSize={22}
					onClick={() => sendToServer(CLAIM_QUEST_REMOTE, "allDone")}
				/>
			</frame>,
		);
	}
	return <>{elements}</>;
}

function Note(props: { text: string; order: number }) {
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(0, ROW.X, 0, 40)} LayoutOrder={props.order}>
			<Words
				text={props.text}
				x={0}
				y={6}
				width={ROW.X}
				height={28}
				size={21}
				color={MUTED}
				align={Enum.TextXAlignment.Center}
			/>
		</frame>
	);
}

function StoryRows(props: { view: PlayerView }) {
	const quests = props.view.quests;
	const active = CHAIN_QUESTS[quests.chain];
	if (active === undefined) {
		return <Note text={t("quests.chainDone")} order={1} />;
	}
	return (
		<>
			<Note text={`${t("quests.chain")}: ${quests.chain + 1} / ${CHAIN_QUESTS.size()}`} order={1} />
			{questRow(
				active,
				questProgress(active, quests.chainCount, snapshotOf(props.view)),
				false,
				() => sendToServer(CLAIM_QUEST_REMOTE, "chain"),
				2,
				"chain",
			)}
			{/* A story step can be skipped (without its reward), e.g. after buying better gear in the store. */}
			<frame BackgroundTransparency={1} Size={new UDim2(0, ROW.X, 0, 52)} LayoutOrder={3}>
				<Button
					text={t("quests.skip")}
					variant="slate"
					height={BUTTON_HEIGHT.regular}
					textSize={TEXT_SIZES.body}
					onClick={() => sendToServer(CLAIM_QUEST_REMOTE, "skip")}
				/>
			</frame>
		</>
	);
}

function StreakRow(props: { view: PlayerView; order: number }) {
	const quests = props.view.quests;
	const today = dayOf(os.time());
	const claimable = quests.loginDay === today && quests.streakClaimedDay !== today && quests.streak >= 1;
	return (
		<QuestRow
			icon={ART.rewards}
			title={t("quests.streak", { day: math.max(quests.streak, 1) })}
			reward={rewardLines(streakReward(quests.streak))}
			button={{
				text: t("quests.claim"),
				ready: claimable,
				claimed: !claimable,
				onClick: () => sendToServer(CLAIM_QUEST_REMOTE, "streak"),
			}}
			order={props.order}
		/>
	);
}

/** Today's next playtime gift (decision 077). */
function GiftRow(props: { view: PlayerView; order: number }) {
	const upcoming = nextGift(props.view.gifts);
	if (upcoming === undefined) {
		return <Note text={t("gifts.done")} order={props.order} />;
	}
	const gift = upcoming.gift;
	const reward: RewardLine[] = [];
	if (gift.money !== undefined) {
		reward.push({ icon: "$", text: formatMoney(giftMoney(gift, props.view.deepestLayer)) });
	}
	if (gift.essence !== undefined) {
		reward.push({ icon: "🔷", text: `x${gift.essence}` });
	}
	if (gift.crystals !== undefined) {
		reward.push({ icon: "💎", text: `x${gift.crystals}` });
	}
	const ready = upcoming.secondsLeft <= 0;
	return (
		<QuestRow
			icon="🎁"
			title={t("gifts.title", { number: upcoming.number, count: PLAYTIME_GIFTS.size() })}
			reward={reward}
			button={{
				text: ready ? t("quests.claim") : t("gifts.wait", { minutes: math.ceil(upcoming.secondsLeft / 60) }),
				ready,
				claimed: false,
				onClick: () => sendToServer(CLAIM_GIFT_REMOTE),
			}}
			order={props.order}
		/>
	);
}

const TAB_GAP = 12;
const TAB_Y = 97;
const TAB_HEIGHT = 46;

function TabBar(props: { selected: QuestTab; onSelect: (tab: QuestTab) => void }) {
	const width = (SIZE.X - MARGIN * 2 - TAB_GAP * (TABS.size() - 1)) / TABS.size();
	return (
		<>
			{TABS.map((tab, index) => (
				<frame
					key={tab}
					BackgroundTransparency={1}
					Position={new UDim2(0, MARGIN + index * (width + TAB_GAP), 0, TAB_Y)}
					Size={new UDim2(0, width, 0, TAB_HEIGHT)}
					ZIndex={3}
				>
					<Button
						text={t(`quests.tab.${tab}` as StringKey)}
						art={tab === props.selected ? "btn_gold" : "btn_tab_idle"}
						height={TAB_HEIGHT}
						textSize={22}
						hitSlop={HIT_SLOP}
						onClick={() => props.onSelect(tab)}
					/>
				</frame>
			))}
		</>
	);
}

function screenScale(): number {
	const room = windowRoom();
	return math.min((room.X * ROOM_SHARE) / SIZE.X, (room.Y * ROOM_SHARE) / SIZE.Y, MAX_SCALE);
}

export function QuestsWindow(props: { tab: QuestTab }) {
	const view = useView();
	const scale = useFromScreen(screenScale);
	const [tab, setTab] = useState<QuestTab>(props.tab);
	return (
		<MockupWindow size={SIZE} scale={scale} onClose={closePanel}>
			<Glyph
				icon="📜"
				position={new UDim2(0, 24, 0, 16)}
				size={new UDim2(0, 58, 0, 58)}
				textSize={44}
				zIndex={4}
			/>
			<WindowTitle text={t("quests.title")} centre={SIZE.X / 2} top={20} width={300} />
			<CloseSquare size={50} right={22} y={19} onClose={closePanel} />
			<TabBar selected={tab} onSelect={setTab} />
			{view === undefined ? (
				<Words text={t("common.loading")} x={30} y={170} width={500} height={30} size={22} />
			) : (
				<scrollingframe
					BackgroundTransparency={1}
					BorderSizePixel={0}
					Position={new UDim2(0, MARGIN - 6, 0, 158)}
					Size={new UDim2(0, SIZE.X - MARGIN * 2 + 16, 0, SIZE.Y - 170)}
					CanvasSize={new UDim2(0, 0, 0, 0)}
					AutomaticCanvasSize={Enum.AutomaticSize.Y}
					ScrollingDirection={Enum.ScrollingDirection.Y}
					ScrollBarThickness={6}
					ScrollBarImageColor3={LINE_COLOR}
					ZIndex={3}
				>
					{/* Room for the outlines and glow, which are drawn outside the rows. */}
					<uipadding
						PaddingTop={new UDim(0, 6)}
						PaddingLeft={new UDim(0, 6)}
						PaddingBottom={new UDim(0, 6)}
					/>
					<uilistlayout Padding={new UDim(0, 10)} SortOrder={Enum.SortOrder.LayoutOrder} />
					{tab === "daily" && <DailyRows view={view} />}
					{tab === "story" && <StoryRows view={view} />}
					{tab === "rewards" && (
						<>
							<StreakRow view={view} order={1} />
							<GiftRow view={view} order={2} />
						</>
					)}
				</scrollingframe>
			)}
		</MockupWindow>
	);
}
