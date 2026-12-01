// The screen during a fight: four big buttons by the jump button, the wave banner, the boss bar, the style rank and
// the blessing cards. Everything else of the HUD is hidden in the arena so the fight is seen.
import React, { useEffect, useRef, useState } from "@rbxts/react";
import { UserInputService } from "@rbxts/services";
import { ARENA_MODIFIERS, BlessingId, StyleRank } from "shared/config/arena";
import { SKILLS, WEAPON_CLASSES } from "shared/config/weapons";
import { StringKey } from "shared/config/i18n";
import { ARENA_BLESSING_REMOTE, ARENA_LEAVE_REMOTE, ArenaView, equippedWeapon } from "shared/features/combat";
import { formatCompact } from "shared/lib/format";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { useStore } from "client/lib/store";
import { Button, COLORS, FONTS, RADIUS, STROKE, SlabFace } from "client/lib/ui-kit";
import { Wait, arenaStore, dodge, dodgeWait, holdAttack, skillWaits, castSkill } from "./combat-controller";
import { blessingName, blessingText, enemyName } from "./names";

/** Re-renders a few times a second while something is counting down. */
function useClock(): number {
	const [now, setNow] = useState(os.clock());
	useEffect(() => {
		let running = true;
		task.spawn(() => {
			while (running) {
				task.wait(0.1);
				setNow(os.clock());
			}
		});
		return () => {
			running = false;
		};
	}, []);
	return now;
}

interface AbilityButtonProps {
	readonly icon: string;
	readonly size: number;
	/** Offset of the button's bottom-right corner from the screen's bottom-right corner. */
	readonly right: number;
	readonly bottom: number;
	readonly accent: Color3;
	/** The keyboard key, shown only on a computer. */
	readonly keyName?: string;
	readonly wait?: Wait;
	readonly now: number;
	readonly onDown: (input: InputObject) => void;
}

function AbilityButton(props: AbilityButtonProps) {
	const left = props.wait === undefined ? 0 : math.max(0, props.wait.until - props.now);
	const share = props.wait === undefined ? 0 : math.clamp(left / props.wait.total, 0, 1);
	const keyboard = UserInputService.PreferredInput === Enum.PreferredInput.KeyboardAndMouse;
	return (
		<textbutton
			AnchorPoint={new Vector2(1, 1)}
			Position={new UDim2(1, -props.right, 1, -props.bottom)}
			Size={new UDim2(0, props.size, 0, props.size)}
			BackgroundTransparency={1}
			AutoButtonColor={false}
			Text=""
			Event={{
				// InputBegan fires the moment the finger touches: a fight cannot wait for the finger to lift.
				InputBegan: (_, input) => {
					if (
						input.UserInputType === Enum.UserInputType.Touch ||
						input.UserInputType === Enum.UserInputType.MouseButton1
					) {
						props.onDown(input);
					}
				},
			}}
		>
			<SlabFace accent={props.accent} radius={RADIUS.xlarge} thickness={3} />
			<textlabel
				BackgroundTransparency={1}
				Size={UDim2.fromScale(1, 1)}
				Text={props.icon}
				TextSize={props.size * 0.48}
				ZIndex={2}
			/>
			{left > 0.05 && (
				<frame
					BackgroundColor3={COLORS.black}
					BackgroundTransparency={0.3}
					Size={UDim2.fromScale(1, 1)}
					ZIndex={3}
				>
					<uicorner CornerRadius={RADIUS.xlarge} />
					{/* The shade drains from the top as the cooldown runs out. */}
					<uigradient
						Rotation={90}
						Transparency={
							new NumberSequence([
								new NumberSequenceKeypoint(0, share >= 0.99 ? 0 : 1),
								new NumberSequenceKeypoint(
									math.clamp(1 - share - 0.001, 0.001, 0.998),
									share >= 0.99 ? 0 : 1,
								),
								new NumberSequenceKeypoint(math.clamp(1 - share, 0.002, 0.999), 0),
								new NumberSequenceKeypoint(1, 0),
							])
						}
					/>
					<textlabel
						BackgroundTransparency={1}
						Size={UDim2.fromScale(1, 1)}
						Font={FONTS.number}
						Text={left >= 1 ? `${math.ceil(left)}` : ""}
						TextSize={props.size * 0.4}
						TextColor3={COLORS.white}
					>
						<uistroke Color={COLORS.outline} Thickness={2} />
					</textlabel>
				</frame>
			)}
			{keyboard && props.keyName !== undefined && (
				<textlabel
					AnchorPoint={new Vector2(0.5, 0.5)}
					Position={new UDim2(0.5, 0, 1, 0)}
					Size={new UDim2(0, 24, 0, 20)}
					BackgroundColor3={COLORS.outline}
					Font={FONTS.display}
					Text={props.keyName}
					TextSize={14}
					TextColor3={COLORS.white}
					ZIndex={4}
				>
					<uicorner CornerRadius={RADIUS.small} />
					<uistroke Color={props.accent} Thickness={1.5} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
				</textlabel>
			)}
		</textbutton>
	);
}

function Words(props: { text: string; size: number; color?: Color3; y: number; height?: number }) {
	return (
		<textlabel
			BackgroundTransparency={1}
			Position={new UDim2(0, 0, 0, props.y)}
			Size={new UDim2(1, 0, 0, props.height ?? props.size + 6)}
			Font={FONTS.display}
			Text={props.text}
			TextSize={props.size}
			TextColor3={props.color ?? COLORS.white}
		>
			<uistroke Color={COLORS.outline} Thickness={2} />
		</textlabel>
	);
}

function Bar(props: { share: number; color: Color3; y: number; height: number; x?: number; width: UDim2 }) {
	return (
		<frame
			Position={new UDim2(0, props.x ?? 0, 0, props.y)}
			Size={props.width}
			BackgroundColor3={COLORS.well}
			BorderSizePixel={0}
		>
			<uicorner CornerRadius={RADIUS.small} />
			<uistroke Color={COLORS.outline} Thickness={STROKE.thick} />
			<frame
				Size={new UDim2(math.clamp(props.share, 0, 1), 0, 1, 0)}
				BackgroundColor3={props.color}
				BorderSizePixel={0}
			>
				<uicorner CornerRadius={RADIUS.small} />
			</frame>
		</frame>
	);
}

/** How much of the wave is left to beat: the most enemies seen this wave is the whole. */
function useWaveShare(arena: ArenaView): number {
	const seen = useRef({ wave: 0, most: 0 });
	if (seen.current.wave !== arena.wave) {
		seen.current = { wave: arena.wave, most: 0 };
	}
	if (arena.phase === "fight") {
		seen.current.most = math.max(seen.current.most, arena.enemiesLeft);
	}
	const most = seen.current.most;
	return most > 0 && arena.phase === "fight" ? 1 - arena.enemiesLeft / most : 0;
}

function Banner(props: { arena: ArenaView }) {
	const { arena } = props;
	const share = useWaveShare(arena);
	// A guardian raid shows its room and the time left instead of the wave number.
	const raid = arena.raid;
	const status =
		raid !== undefined
			? `${t("arena.enemies", { count: arena.enemiesLeft })} · ${t("raid.timeLeft", { seconds: raid.endsIn })}`
			: arena.phase === "break"
				? t("arena.nextIn", { seconds: arena.startsIn })
				: t("arena.enemies", { count: arena.enemiesLeft });
	const rule = ARENA_MODIFIERS.find((candidate) => candidate.id === arena.modifier)?.icon ?? "";
	const boss = arena.boss;
	const bossShare = boss === undefined ? 0 : math.clamp(boss.health / boss.maxHealth, 0, 1);
	return (
		<frame
			AnchorPoint={new Vector2(0.5, 0)}
			Position={new UDim2(0.5, 0, 0, 8)}
			Size={new UDim2(0, 360, 0, 130)}
			BackgroundTransparency={1}
		>
			<frame
				AnchorPoint={new Vector2(0.5, 0)}
				Position={new UDim2(0.5, 0, 0, 0)}
				Size={new UDim2(0, 250, 0, 64)}
				BackgroundTransparency={1}
			>
				<SlabFace />
				<Words
					text={
						raid === undefined
							? `${rule} ${t("arena.wave", { wave: arena.wave })}`
							: t(raid.room === undefined ? "raid.bossStage" : (`raid.room.${raid.room}` as StringKey))
					}
					size={23}
					color={COLORS.gold}
					y={4}
				/>
				<Words text={status} size={14} y={31} />
				<Bar share={share} color={COLORS.success} x={14} y={52} height={6} width={new UDim2(1, -28, 0, 6)} />
			</frame>
			{boss !== undefined && (
				<frame Position={new UDim2(0, 0, 0, 76)} Size={new UDim2(1, 0, 0, 52)} BackgroundTransparency={1}>
					<SlabFace accent={COLORS.danger} />
					<textlabel
						BackgroundTransparency={1}
						Position={new UDim2(0, 8, 0, 0)}
						Size={new UDim2(0, 40, 1, 0)}
						Text="💀"
						TextSize={30}
						ZIndex={2}
					/>
					<textlabel
						BackgroundTransparency={1}
						Position={new UDim2(0, 56, 0, 5)}
						Size={new UDim2(1, -120, 0, 20)}
						Font={FONTS.display}
						Text={enemyName(boss.id)}
						TextSize={17}
						TextColor3={COLORS.white}
						TextXAlignment={Enum.TextXAlignment.Left}
						ZIndex={2}
					>
						<uistroke Color={COLORS.outline} Thickness={2} />
					</textlabel>
					<textlabel
						AnchorPoint={new Vector2(1, 0)}
						BackgroundTransparency={1}
						Position={new UDim2(1, -12, 0, 5)}
						Size={new UDim2(0, 60, 0, 20)}
						Font={FONTS.number}
						Text={`${math.ceil(bossShare * 100)}%`}
						TextSize={20}
						TextColor3={COLORS.white}
						TextXAlignment={Enum.TextXAlignment.Right}
						ZIndex={2}
					>
						<uistroke Color={COLORS.outline} Thickness={2} />
					</textlabel>
					<Bar
						share={bossShare}
						color={COLORS.danger}
						x={56}
						y={30}
						height={13}
						width={new UDim2(1, -68, 0, 13)}
					/>
				</frame>
			)}
		</frame>
	);
}

const RANK_COLORS: { readonly [K in StyleRank]: Color3 } = {
	D: Color3.fromRGB(190, 190, 205),
	C: Color3.fromRGB(110, 220, 120),
	B: Color3.fromRGB(201, 130, 255),
	A: Color3.fromRGB(200, 120, 255),
	S: Color3.fromRGB(255, 200, 58),
};

function Combo(props: { arena: ArenaView }) {
	const { arena } = props;
	if (arena.combo < 2) {
		return undefined;
	}
	return (
		<frame Position={new UDim2(0, 18, 0, 170)} Size={new UDim2(0, 110, 0, 90)} BackgroundTransparency={1}>
			<Words text={arena.rank} size={56} color={RANK_COLORS[arena.rank]} y={0} />
			<Words text={t("arena.combo", { count: arena.combo })} size={18} y={60} />
		</frame>
	);
}

function BlessingCard(props: { id: BlessingId; owned: number; order: number }) {
	return (
		<textbutton
			AutoButtonColor={true}
			BackgroundTransparency={1}
			Size={new UDim2(0, 150, 0, 150)}
			LayoutOrder={props.order}
			Text=""
			Event={{ Activated: () => sendToServer(ARENA_BLESSING_REMOTE, props.id) }}
		>
			<SlabFace accent={COLORS.gold} radius={RADIUS.large} thickness={3} />
			<Words text={blessingName(props.id)} size={17} color={COLORS.gold} y={10} height={26} />
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 8, 0, 42)}
				Size={new UDim2(1, -16, 0, 74)}
				Font={FONTS.body}
				Text={blessingText(props.id)}
				TextWrapped={true}
				TextSize={16}
				TextColor3={COLORS.white}
			/>
			<Words text={props.owned > 0 ? t("arena.stack", { count: props.owned + 1 }) : ""} size={14} y={122} />
		</textbutton>
	);
}

function Blessings(props: { arena: ArenaView }) {
	if (props.arena.offer.size() === 0) {
		return undefined;
	}
	return (
		<frame
			AnchorPoint={new Vector2(0.5, 0.5)}
			Position={new UDim2(0.5, -60, 0.55, 0)}
			Size={new UDim2(0, 470, 0, 190)}
			BackgroundTransparency={1}
		>
			<Words text={t("arena.pick")} size={22} y={0} />
			<frame Position={new UDim2(0, 0, 0, 36)} Size={new UDim2(1, 0, 0, 150)} BackgroundTransparency={1}>
				<uilistlayout
					FillDirection={Enum.FillDirection.Horizontal}
					HorizontalAlignment={Enum.HorizontalAlignment.Center}
					Padding={new UDim(0, 10)}
					SortOrder={Enum.SortOrder.LayoutOrder}
				/>
				{props.arena.offer.map((id, index) => (
					<BlessingCard key={id} id={id} owned={props.arena.blessings[id] ?? 0} order={index} />
				))}
			</frame>
		</frame>
	);
}

/** Mounted only during a fight, so the countdown timer costs nothing the rest of the time. */
function CombatScreen(props: { arena: ArenaView }) {
	const { arena } = props;
	const view = useView();
	const first = useStore(skillWaits[0]);
	const second = useStore(skillWaits[1]);
	const roll = useStore(dodgeWait);
	const now = useClock();
	if (view === undefined) {
		return undefined;
	}
	const weapon = equippedWeapon(view.combat);
	const weaponClass = WEAPON_CLASSES[weapon.class];
	return (
		<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)}>
			<Banner arena={arena} />
			<Combo arena={arena} />
			<Blessings arena={arena} />
			<frame Position={new UDim2(0, 12, 0, 62)} Size={new UDim2(0, 130, 0, 90)} BackgroundTransparency={1}>
				<Button
					text={t("arena.leave")}
					variant="danger"
					height={44}
					onClick={() => sendToServer(ARENA_LEAVE_REMOTE)}
				/>
				<Words
					text={t("combat.essenceShort", { count: formatCompact(view.combat.essence) })}
					size={17}
					y={54}
				/>
			</frame>
			{/* Placed around the phone's jump button, which keeps the bottom-right corner. */}
			<AbilityButton
				icon={weaponClass.icon}
				size={108}
				right={180}
				bottom={24}
				accent={COLORS.gold}
				now={now}
				onDown={holdAttack}
			/>
			<AbilityButton
				icon={SKILLS[weaponClass.skills[0]].icon}
				size={80}
				right={170}
				bottom={146}
				accent={COLORS.glow}
				keyName="Q"
				wait={first}
				now={now}
				onDown={() => castSkill(0)}
			/>
			<AbilityButton
				icon={SKILLS[weaponClass.skills[1]].icon}
				size={80}
				right={68}
				bottom={176}
				accent={COLORS.glow}
				keyName="E"
				wait={second}
				now={now}
				onDown={() => castSkill(1)}
			/>
			<AbilityButton
				icon="💨"
				size={80}
				right={302}
				bottom={24}
				accent={COLORS.glowBlue}
				keyName="F"
				wait={roll}
				now={now}
				onDown={dodge}
			/>
		</frame>
	);
}

export function CombatHud() {
	const arena = useStore(arenaStore);
	return arena.inside ? <CombatScreen arena={arena} /> : undefined;
}
