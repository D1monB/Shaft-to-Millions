// The screen during a fight: four big buttons by the jump button, the wave banner, the boss bar, the style rank and
// the blessing cards. Everything else of the HUD is hidden in the arena so the fight is seen.
import React, { useEffect, useState } from "@rbxts/react";
import { BlessingId, StyleRank } from "shared/config/arena";
import { SKILLS, WEAPON_CLASSES } from "shared/config/weapons";
import { ARENA_BLESSING_REMOTE, ARENA_LEAVE_REMOTE, ArenaView, equippedWeapon } from "shared/features/combat";
import { formatCompact } from "shared/lib/format";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { useStore } from "client/lib/store";
import { COLORS, FONTS, RADIUS, SlabFace } from "client/lib/ui-kit";
import { AbilityButton } from "./ability-button";
import { Banner } from "./arena-banner";
import { EssencePill, ExitButton } from "./arena-corner";
import { arenaStore, dodge, dodgeWait, holdAttack, skillWaits, castSkill } from "./combat-controller";
import { blessingName, blessingText } from "./names";
import { Words } from "./words";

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
			<frame Position={new UDim2(0, 12, 0, 62)} Size={new UDim2(0, 132, 0, 90)} BackgroundTransparency={1}>
				<ExitButton onClick={() => sendToServer(ARENA_LEAVE_REMOTE)} />
				<EssencePill text={t("combat.essenceShort", { count: formatCompact(view.combat.essence) })} y={58} />
			</frame>
			{/* Placed around the phone's jump button, which keeps the bottom-right corner. */}
			<AbilityButton
				icon={weaponClass.icon}
				size={108}
				right={180}
				bottom={24}
				accent={COLORS.gold}
				main={true}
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
