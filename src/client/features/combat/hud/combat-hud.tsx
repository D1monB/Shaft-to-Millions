// The screen during a fight: four big buttons by the jump button, the wave banner, the boss bar, the style rank and
// the blessing cards. Everything else of the HUD is hidden in the arena so the fight is seen.
import { UI_ART } from "shared/config/ui/ui-art";
import { StringKey } from "shared/config/i18n";
import React from "@rbxts/react";
import { BlessingId, StyleRank } from "shared/config/combat/arena";
import { SKILLS, WEAPON_CLASSES } from "shared/config/combat/weapons";
import { ARENA_BLESSING_REMOTE, ARENA_LEAVE_REMOTE, ArenaView, equippedWeapon } from "shared/features/combat";
import { formatCompact } from "shared/lib/format";
import { openAdminPanel, ownRole } from "client/features/admin";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { useStore } from "client/lib/store";
import { Button, COLORS, FONTS, WINDOW_SPACE, useFromScreen, windowRoom } from "client/lib/ui-kit";
import { AbilityButton } from "./ability-button";
import { Banner } from "./arena-banner";
import { EssencePill, ExitButton } from "./arena-corner";
import { arenaStore, dodge, dodgeWait, holdAttack, skillWaits, castSkill } from "../combat-controller";
import { blessingText } from "../names";
import { Words } from "./words";
import { CLASS_ART, SKILL_ART } from "shared/config/ui/icons";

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

/** The painted card keeps its own proportions; its metal sides take about this much. */
const CARD = new Vector2(160, 243);
const CARD_SIDE = 18;

function BlessingCard(props: { id: BlessingId; owned: number; order: number }) {
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundTransparency={1}
			Size={new UDim2(0, CARD.X, 0, CARD.Y)}
			LayoutOrder={props.order}
			Text=""
			Event={{ Activated: () => sendToServer(ARENA_BLESSING_REMOTE, props.id) }}
		>
			<imagelabel BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} Image={UI_ART.blessing_card_frame} />
			<imagelabel
				AnchorPoint={new Vector2(0.5, 0)}
				BackgroundTransparency={1}
				Position={new UDim2(0.5, 0, 0, 50)}
				Size={new UDim2(0, 72, 0, 72)}
				Image={UI_ART[`blessing_${props.id}`]}
				ScaleType={Enum.ScaleType.Fit}
				ZIndex={2}
			/>
			{/* The name without the emoji that the line of a taken blessing carries: the picture is above it. */}
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, CARD_SIDE, 0, 124)}
				Size={new UDim2(1, -CARD_SIDE * 2, 0, 24)}
				Font={FONTS.display}
				Text={t(`blessing.${props.id}` as StringKey)}
				TextColor3={COLORS.gold}
				TextScaled={true}
				ZIndex={2}
			>
				<uitextsizeconstraint MaxTextSize={18} MinTextSize={10} />
				<uistroke Color={COLORS.outline} Thickness={1.8} />
			</textlabel>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, CARD_SIDE, 0, 150)}
				Size={new UDim2(1, -CARD_SIDE * 2, 0, 50)}
				Font={FONTS.body}
				Text={blessingText(props.id)}
				TextYAlignment={Enum.TextYAlignment.Top}
				TextWrapped={true}
				TextScaled={true}
				TextColor3={COLORS.white}
				ZIndex={2}
			>
				<uitextsizeconstraint MaxTextSize={15} MinTextSize={10} />
			</textlabel>
			<Words text={props.owned > 0 ? t("arena.stack", { count: props.owned + 1 }) : ""} size={14} y={202} />
		</textbutton>
	);
}

/** The cards with the line above them. */
const OFFER = new Vector2(500, CARD.Y + 36);
/** Kept free above the bottom of the fight screen: the dodge button (24 up, 80 high) and a little air. */
const BELOW_OFFER = 110;
/** Kept free from the right edge: the dodge button, the farthest from it (302 in, 80 wide), and air. */
const BESIDE_OFFER = 388;
/** Kept free below the top: the wave banner. */
const ABOVE_OFFER = 84;

/**
 * How much the centred cards are shrunk. They must clear the banner, and either end above the skill buttons or beside
 * them.
 */
function offerScale(): number {
	const room = windowRoom();
	// Half of the whole fight screen: windowRoom keeps a margin of its own around a window.
	const half = new Vector2(room.X + 24, room.Y + WINDOW_SPACE * 2).div(2);
	const top = (half.Y - ABOVE_OFFER) / (OFFER.Y / 2);
	const over = (half.Y - BELOW_OFFER) / (OFFER.Y / 2);
	const beside = (half.X - BESIDE_OFFER) / (OFFER.X / 2);
	return math.min(1, top, math.max(over, beside));
}

/** From the fight screen's bottom to the top of the health bar, with a little air. */
const HEALTH_RESERVE = 168;

/**
 * The cards stand in the middle of the free space between the wave banner and the health bar, not of the whole screen,
 * so they do not sit low. Only as far up as there is room above them.
 */
function offerLift(): number {
	const room = windowRoom();
	const half = new Vector2(room.X + 24, room.Y + WINDOW_SPACE * 2).div(2);
	const scale = offerScale();
	const spare = half.Y - ABOVE_OFFER - (OFFER.Y / 2) * scale;
	return -math.clamp((HEALTH_RESERVE - ABOVE_OFFER) / 2, 0, math.max(0, spare));
}

function Blessings(props: { arena: ArenaView }) {
	const scale = useFromScreen(offerScale);
	const lift = useFromScreen(offerLift);
	if (props.arena.offer.size() === 0) {
		return undefined;
	}
	return (
		<frame
			AnchorPoint={new Vector2(0.5, 0.5)}
			Position={new UDim2(0.5, 0, 0.5, lift)}
			Size={new UDim2(0, OFFER.X, 0, OFFER.Y)}
			BackgroundTransparency={1}
		>
			<uiscale Scale={scale} />
			<Words text={t("arena.pick")} size={22} y={0} />
			<frame Position={new UDim2(0, 0, 0, 36)} Size={new UDim2(1, 0, 0, CARD.Y)} BackgroundTransparency={1}>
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

/** Mounted only during a fight. */
function CombatScreen(props: { arena: ArenaView }) {
	const { arena } = props;
	const view = useView();
	const first = useStore(skillWaits[0]);
	const second = useStore(skillWaits[1]);
	const roll = useStore(dodgeWait);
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
			<frame Position={new UDim2(0, 12, 0, 62)} Size={new UDim2(0, 176, 0, 90)} BackgroundTransparency={1}>
				<ExitButton onClick={() => sendToServer(ARENA_LEAVE_REMOTE)} />
				<EssencePill text={t("combat.essenceShort", { count: formatCompact(view.combat.essence) })} y={58} />
			</frame>
			{/* Test tools for developers only (the role is set by the server; the panel checks it again). */}
			{ownRole() !== undefined && (
				<frame Position={new UDim2(0, 12, 0, 160)} Size={new UDim2(0, 120, 0, 36)} BackgroundTransparency={1}>
					<Button text="👑 Dev" variant="slate" height={34} onClick={openAdminPanel} />
				</frame>
			)}
			{/* Placed around the phone's jump button, which keeps the bottom-right corner. */}
			<AbilityButton
				icon={CLASS_ART[weapon.class] ?? weaponClass.icon}
				size={108}
				right={180}
				bottom={24}
				accent={COLORS.gold}
				main={true}
				onDown={holdAttack}
			/>
			<AbilityButton
				icon={SKILL_ART[weaponClass.skills[0]] ?? SKILLS[weaponClass.skills[0]].icon}
				size={80}
				right={170}
				bottom={146}
				accent={COLORS.glow}
				keyName="Q"
				wait={first}
				onDown={() => castSkill(0)}
			/>
			<AbilityButton
				icon={SKILL_ART[weaponClass.skills[1]] ?? SKILLS[weaponClass.skills[1]].icon}
				size={80}
				right={68}
				bottom={176}
				accent={COLORS.glow}
				keyName="E"
				wait={second}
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
				onDown={dodge}
			/>
		</frame>
	);
}

export function CombatHud() {
	const arena = useStore(arenaStore);
	return arena.inside ? <CombatScreen arena={arena} /> : undefined;
}
