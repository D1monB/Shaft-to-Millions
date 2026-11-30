// The screen during a fight: four big buttons by the jump button, the wave banner, the boss bar, the style rank and
// the blessing cards. Everything else of the HUD is hidden in the arena so the fight is seen.
import React, { useEffect, useState } from "@rbxts/react";
import { ARENA_MODIFIERS, BlessingId, StyleRank } from "shared/config/arena";
import { SKILLS, WEAPON_CLASSES } from "shared/config/weapons";
import { ARENA_BLESSING_REMOTE, ARENA_LEAVE_REMOTE, ArenaView, equippedWeapon } from "shared/features/combat";
import { formatCompact } from "shared/lib/format";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { useStore } from "client/lib/store";
import { Button, COLORS, FONTS, RADIUS, STROKE } from "client/lib/ui-kit";
import { Wait, arenaStore, dodge, dodgeWait, setAttackHeld, skillWaits, castSkill } from "./combat-controller";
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

interface RoundButtonProps {
	readonly icon: string;
	readonly size: number;
	/** Offset of the button's bottom-right corner from the screen's bottom-right corner. */
	readonly right: number;
	readonly bottom: number;
	readonly color: Color3;
	readonly wait?: Wait;
	readonly now: number;
	readonly onDown: () => void;
	readonly onUp?: () => void;
}

function RoundButton(props: RoundButtonProps) {
	const left = props.wait === undefined ? 0 : math.max(0, props.wait.until - props.now);
	const share = props.wait === undefined ? 0 : math.clamp(left / props.wait.total, 0, 1);
	return (
		<textbutton
			AnchorPoint={new Vector2(1, 1)}
			Position={new UDim2(1, -props.right, 1, -props.bottom)}
			Size={new UDim2(0, props.size, 0, props.size)}
			BackgroundColor3={props.color}
			AutoButtonColor={false}
			Text=""
			Event={{
				// InputBegan fires the moment the finger touches: a fight cannot wait for the finger to lift.
				InputBegan: (_, input) => {
					if (
						input.UserInputType === Enum.UserInputType.Touch ||
						input.UserInputType === Enum.UserInputType.MouseButton1
					) {
						props.onDown();
					}
				},
				InputEnded: (_, input) => {
					if (
						input.UserInputType === Enum.UserInputType.Touch ||
						input.UserInputType === Enum.UserInputType.MouseButton1
					) {
						props.onUp?.();
					}
				},
				MouseLeave: () => props.onUp?.(),
			}}
		>
			<uicorner CornerRadius={RADIUS.round} />
			<uistroke Color={COLORS.outline} Thickness={4} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
			<textlabel
				BackgroundTransparency={1}
				Size={UDim2.fromScale(1, 1)}
				Text={props.icon}
				TextSize={props.size * 0.46}
				ZIndex={2}
			/>
			{left > 0.05 && (
				<frame
					BackgroundColor3={COLORS.black}
					BackgroundTransparency={0.35}
					Size={UDim2.fromScale(1, 1)}
					ZIndex={3}
				>
					<uicorner CornerRadius={RADIUS.round} />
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
						Font={FONTS.display}
						Text={left >= 1 ? `${math.ceil(left)}` : ""}
						TextSize={props.size * 0.38}
						TextColor3={COLORS.white}
					>
						<uistroke Color={COLORS.outline} Thickness={2} />
					</textlabel>
				</frame>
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

function Banner(props: { arena: ArenaView }) {
	const { arena } = props;
	const status =
		arena.phase === "break"
			? t("arena.nextIn", { seconds: arena.startsIn })
			: t("arena.enemies", { count: arena.enemiesLeft });
	const boss = arena.boss;
	return (
		<frame
			AnchorPoint={new Vector2(0.5, 0)}
			Position={new UDim2(0.5, 0, 0, 6)}
			Size={new UDim2(0, 340, 0, 96)}
			BackgroundTransparency={1}
		>
			<Words
				text={`${ARENA_MODIFIERS.find((rule) => rule.id === arena.modifier)?.icon ?? ""} ${t("arena.wave", { wave: arena.wave })}`}
				size={28}
				color={COLORS.gold}
				y={0}
			/>
			<Words text={status} size={17} y={34} />
			{boss !== undefined && (
				<frame Position={new UDim2(0, 0, 0, 62)} Size={new UDim2(1, 0, 0, 22)} BackgroundColor3={COLORS.well}>
					<uicorner CornerRadius={RADIUS.round} />
					<uistroke Color={COLORS.outline} Thickness={STROKE.thick} />
					<frame
						Size={new UDim2(math.clamp(boss.health / boss.maxHealth, 0, 1), 0, 1, 0)}
						BackgroundColor3={Color3.fromRGB(190, 60, 220)}
						BorderSizePixel={0}
					>
						<uicorner CornerRadius={RADIUS.round} />
					</frame>
					<Words text={`${enemyName(boss.id)}  ${formatCompact(boss.health)}`} size={14} y={0} height={22} />
				</frame>
			)}
		</frame>
	);
}

const RANK_COLORS: { readonly [K in StyleRank]: Color3 } = {
	D: Color3.fromRGB(190, 190, 205),
	C: Color3.fromRGB(110, 220, 120),
	B: Color3.fromRGB(90, 200, 255),
	A: Color3.fromRGB(200, 120, 255),
	S: Color3.fromRGB(255, 200, 58),
};

function Combo(props: { arena: ArenaView }) {
	const { arena } = props;
	if (arena.combo < 2) {
		return undefined;
	}
	return (
		<frame
			AnchorPoint={new Vector2(1, 0)}
			Position={new UDim2(1, -20, 0, 70)}
			Size={new UDim2(0, 110, 0, 90)}
			BackgroundTransparency={1}
		>
			<Words text={arena.rank} size={56} color={RANK_COLORS[arena.rank]} y={0} />
			<Words text={t("arena.combo", { count: arena.combo })} size={18} y={60} />
		</frame>
	);
}

function BlessingCard(props: { id: BlessingId; owned: number; order: number }) {
	return (
		<textbutton
			AutoButtonColor={true}
			BackgroundColor3={COLORS.wood}
			Size={new UDim2(0, 170, 0, 150)}
			LayoutOrder={props.order}
			Text=""
			Event={{ Activated: () => sendToServer(ARENA_BLESSING_REMOTE, props.id) }}
		>
			<uicorner CornerRadius={RADIUS.large} />
			<uistroke Color={COLORS.gold} Thickness={3} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
			<Words text={blessingName(props.id)} size={19} color={COLORS.gold} y={10} height={26} />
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
			Position={new UDim2(0.5, 0, 0.43, 0)}
			Size={new UDim2(0, 560, 0, 190)}
			BackgroundTransparency={1}
		>
			<Words text={t("arena.pick")} size={22} y={0} />
			<frame Position={new UDim2(0, 0, 0, 36)} Size={new UDim2(1, 0, 0, 150)} BackgroundTransparency={1}>
				<uilistlayout
					FillDirection={Enum.FillDirection.Horizontal}
					HorizontalAlignment={Enum.HorizontalAlignment.Center}
					Padding={new UDim(0, 14)}
					SortOrder={Enum.SortOrder.LayoutOrder}
				/>
				{props.arena.offer.map((id, index) => (
					<BlessingCard key={id} id={id} owned={props.arena.blessings[id] ?? 0} order={index} />
				))}
			</frame>
		</frame>
	);
}

export function CombatHud() {
	const arena = useStore(arenaStore);
	const view = useView();
	const first = useStore(skillWaits[0]);
	const second = useStore(skillWaits[1]);
	const roll = useStore(dodgeWait);
	const now = useClock();
	if (!arena.inside || view === undefined) {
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
			<RoundButton
				icon={weaponClass.icon}
				size={108}
				right={180}
				bottom={24}
				color={Color3.fromRGB(255, 140, 40)}
				now={now}
				onDown={() => setAttackHeld(true)}
				onUp={() => setAttackHeld(false)}
			/>
			<RoundButton
				icon={SKILLS[weaponClass.skills[0]].icon}
				size={80}
				right={170}
				bottom={146}
				color={Color3.fromRGB(110, 80, 220)}
				wait={first}
				now={now}
				onDown={() => castSkill(0)}
			/>
			<RoundButton
				icon={SKILLS[weaponClass.skills[1]].icon}
				size={80}
				right={68}
				bottom={176}
				color={Color3.fromRGB(150, 70, 210)}
				wait={second}
				now={now}
				onDown={() => castSkill(1)}
			/>
			<RoundButton
				icon="💨"
				size={80}
				right={302}
				bottom={24}
				color={Color3.fromRGB(40, 150, 220)}
				wait={roll}
				now={now}
				onDown={dodge}
			/>
		</frame>
	);
}
