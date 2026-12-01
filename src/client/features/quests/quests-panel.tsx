// The quests window (decision 055; laid out after the Quests mockup, decision 092): tabs for the story chain, today's
// quests and the rewards (login streak and playtime gift). Each row has its picture, the quest, a progress bar, what it
// pays and the claim button. Buttons only name the reward to claim; the server checks that it is earned.
import { useMotion } from "@rbxts/pretty-react-hooks";
import React, { useState } from "@rbxts/react";
import { ART } from "shared/config/icons";
import { Players } from "@rbxts/services";
import { ROBUX_CHESTS_ALLOWED_ATTRIBUTE } from "shared/features/chests";
import { CHAIN_QUESTS, DAILY_ALL_DONE_REWARD, QuestDef, QuestReward, QuestKind } from "shared/config/quests";
import { StringKey } from "shared/config/i18n";
import { PLAYTIME_GIFTS } from "shared/config/gifts";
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
	Button,
	COLORS,
	CloseSquare,
	FONTS,
	Glyph,
	MockupWindow,
	RADIUS,
	SlabFace,
	TEXT_SIZES,
	useFromScreen,
	windowRoom,
} from "client/lib/ui-kit";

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

const SIZE = new Vector2(806, 620);
/** The window never covers the whole screen. */
const MAX_SCALE = 0.92;
const ROOM_SHARE = 0.96;
const MARGIN = 26;
/** Measured on the mockup and scaled to the window. */
const ROW = new Vector2(754, 126);
const REWARD_X = 497;
const REWARD_WIDTH = 90;
const BUTTON_X = 602;
const BUTTON_WIDTH = 138;
const BAR_WIDTH = 354;

const LINE_COLOR = Color3.fromRGB(124, 108, 232);
const MUTED = Color3.fromRGB(188, 184, 226);
const GREEN = new ColorSequence(Color3.fromRGB(90, 234, 168), Color3.fromRGB(24, 160, 110));
const BLUE = new ColorSequence(Color3.fromRGB(96, 206, 255), Color3.fromRGB(34, 124, 224));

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
			BackgroundColor3={Color3.fromRGB(10, 8, 32)}
			Position={new UDim2(0, 96, 0, 84)}
			Size={new UDim2(0, BAR_WIDTH, 0, 26)}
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
				y={2}
				width={BAR_WIDTH}
				height={22}
				size={19}
				align={Enum.TextXAlignment.Center}
			/>
		</frame>
	);
}

/** The dark square with what the row pays. */
function RewardBox(props: { lines: ReadonlyArray<RewardLine> }) {
	const count = props.lines.size();
	if (count === 0) {
		return undefined;
	}
	const height = count === 1 ? 92 : 46;
	return (
		<frame
			BackgroundColor3={Color3.fromRGB(16, 12, 48)}
			BackgroundTransparency={0.2}
			Position={new UDim2(0, REWARD_X, 0, 17)}
			Size={new UDim2(0, REWARD_WIDTH, 0, count <= 2 ? 92 : 46 * count)}
			ZIndex={4}
		>
			<uicorner CornerRadius={RADIUS.xlarge} />
			<uistroke Color={LINE_COLOR} Thickness={1.5} Transparency={0.4} />
			{props.lines.map((line, index) =>
				count === 1 ? (
					<React.Fragment key={`reward_${index}`}>
						<Glyph
							icon={line.icon}
							position={new UDim2(0, (REWARD_WIDTH - 52) / 2, 0, 8)}
							size={new UDim2(0, 52, 0, 50)}
							textSize={40}
							zIndex={5}
						/>
						<Words
							text={line.text}
							x={6}
							y={62}
							width={REWARD_WIDTH - 12}
							height={24}
							size={22}
							align={Enum.TextXAlignment.Center}
						/>
					</React.Fragment>
				) : (
					<React.Fragment key={`reward_${index}`}>
						<Glyph
							icon={line.icon}
							position={new UDim2(0, 6, 0, index * (92 / math.min(count, 3)) + 4)}
							size={new UDim2(0, 28, 0, count > 2 ? 24 : height - 8)}
							textSize={count > 2 ? 18 : 24}
							zIndex={5}
						/>
						<Words
							text={line.text}
							x={38}
							y={index * (92 / math.min(count, 3)) + (count > 2 ? 6 : 11)}
							width={REWARD_WIDTH - 44}
							height={count > 2 ? 20 : 24}
							size={20}
						/>
					</React.Fragment>
				),
			)}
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
 * The blue button of the mockup. Bright with a light rim when there is something to take; darker while the quest runs;
 * muted once it was taken. Only a ready one can be pressed.
 */
function MockupButton(props: { text: string; ready: boolean; claimed: boolean; onClick: () => void }) {
	const [scale, scaleMotion] = useMotion(1);
	const face = props.ready
		? new ColorSequence(Color3.fromRGB(72, 170, 255), Color3.fromRGB(26, 96, 222))
		: props.claimed
			? new ColorSequence(Color3.fromRGB(58, 52, 112), Color3.fromRGB(40, 36, 84))
			: new ColorSequence(Color3.fromRGB(46, 92, 172), Color3.fromRGB(28, 58, 128));
	const hover = (value: number) => {
		if (props.ready) {
			scaleMotion.spring(value, { tension: 400, friction: 18 });
		}
	};
	return (
		<frame
			BackgroundTransparency={1}
			Position={new UDim2(0, BUTTON_X, 0, 31)}
			Size={new UDim2(0, BUTTON_WIDTH, 0, 64)}
			ZIndex={5}
		>
			<uiscale Scale={scale} />
			<frame
				BackgroundColor3={Color3.fromRGB(14, 18, 62)}
				BorderSizePixel={0}
				Position={new UDim2(0, 0, 0, 5)}
				Size={UDim2.fromScale(1, 1)}
				ZIndex={5}
			>
				<uicorner CornerRadius={RADIUS.xlarge} />
			</frame>
			<textbutton
				AutoButtonColor={false}
				Active={props.ready}
				BackgroundColor3={COLORS.white}
				BorderSizePixel={0}
				Size={UDim2.fromScale(1, 1)}
				Text=""
				ZIndex={6}
				Event={{
					Activated: () => {
						if (props.ready) {
							props.onClick();
						}
					},
					MouseEnter: () => hover(1.04),
					MouseLeave: () => hover(1),
					MouseButton1Down: () => hover(0.96),
					MouseButton1Up: () => hover(1.04),
				}}
			>
				<uicorner CornerRadius={RADIUS.xlarge} />
				<uigradient Rotation={90} Color={face} />
				<frame
					BackgroundTransparency={1}
					Position={new UDim2(0, 2, 0, 2)}
					Size={new UDim2(1, -4, 1, -4)}
					ZIndex={6}
				>
					<uicorner CornerRadius={RADIUS.xlarge} />
					<uistroke
						Color={props.ready ? Color3.fromRGB(150, 214, 255) : LINE_COLOR}
						Thickness={2}
						Transparency={props.ready ? 0.1 : 0.45}
					/>
				</frame>
				<textlabel
					BackgroundTransparency={1}
					Position={new UDim2(0, 8, 0, 12)}
					Size={new UDim2(1, -16, 1, -24)}
					Font={FONTS.display}
					Text={props.text}
					TextColor3={props.ready ? COLORS.white : MUTED}
					TextScaled={true}
					ZIndex={7}
				>
					<uitextsizeconstraint MaxTextSize={28} MinTextSize={11} />
					<uistroke Color={COLORS.outline} Thickness={1.6} />
				</textlabel>
			</textbutton>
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
				position={new UDim2(0, 12, 0, 28)}
				size={new UDim2(0, 70, 0, 70)}
				textSize={50}
				zIndex={4}
			/>
			<Words
				text={props.title}
				x={96}
				y={props.progress !== undefined ? 14 : 34}
				width={390}
				height={58}
				size={27}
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
			<MockupButton
				text={props.button.claimed ? t("quests.claimedLabel") : props.button.text}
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
			<frame key="allDone" BackgroundTransparency={1} Size={new UDim2(0, ROW.X, 0, 62)} LayoutOrder={10}>
				<Button
					text={t("quests.allDone", { crystals: DAILY_ALL_DONE_REWARD.crystals ?? 0 })}
					variant="primary"
					shine={true}
					height={56}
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
					height={46}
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

function TabBar(props: { selected: QuestTab; onSelect: (tab: QuestTab) => void }) {
	const width = (SIZE.X - MARGIN * 2 - TAB_GAP * (TABS.size() - 1)) / TABS.size();
	return (
		<>
			{TABS.map((tab, index) => {
				const chosen = tab === props.selected;
				return (
					<textbutton
						key={tab}
						AutoButtonColor={false}
						BackgroundTransparency={1}
						Position={new UDim2(0, MARGIN + index * (width + TAB_GAP), 0, 94)}
						Size={new UDim2(0, width, 0, 58)}
						Text=""
						ZIndex={3}
						Event={{ Activated: () => props.onSelect(tab) }}
					>
						<frame
							BackgroundColor3={COLORS.white}
							BackgroundTransparency={chosen ? 0.04 : 0.35}
							Size={UDim2.fromScale(1, 1)}
						>
							<uicorner CornerRadius={RADIUS.xlarge} />
							<uigradient
								Rotation={90}
								Color={
									chosen
										? new ColorSequence(Color3.fromRGB(92, 150, 255), Color3.fromRGB(48, 90, 220))
										: new ColorSequence(Color3.fromRGB(52, 44, 118), Color3.fromRGB(34, 28, 84))
								}
							/>
						</frame>
						<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} ZIndex={2}>
							<uicorner CornerRadius={RADIUS.xlarge} />
							<uistroke
								Color={chosen ? Color3.fromRGB(150, 200, 255) : LINE_COLOR}
								Thickness={chosen ? 2.5 : 1.5}
								Transparency={chosen ? 0 : 0.4}
							/>
						</frame>
						<Words
							text={t(`quests.tab.${tab}` as StringKey)}
							x={8}
							y={13}
							width={width - 16}
							height={32}
							size={26}
							color={chosen ? COLORS.white : MUTED}
							align={Enum.TextXAlignment.Center}
						/>
					</textbutton>
				);
			})}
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
			<Words text={t("quests.title")} x={98} y={20} width={600} height={50} size={40} />
			<CloseSquare size={50} right={22} y={19} onClose={closePanel} />
			<TabBar selected={tab} onSelect={setTab} />
			{view === undefined ? (
				<Words text={t("common.loading")} x={30} y={170} width={500} height={30} size={22} />
			) : (
				<scrollingframe
					BackgroundTransparency={1}
					BorderSizePixel={0}
					Position={new UDim2(0, MARGIN - 6, 0, 164)}
					Size={new UDim2(0, SIZE.X - MARGIN * 2 + 16, 0, SIZE.Y - 178)}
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
