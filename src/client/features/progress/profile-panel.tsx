// The player profile from the panel mockup: avatar, name, the main numbers and the achievement / collection counters.
// Read-only: everything comes from the player's own view.
import React from "@rbxts/react";
import { Players } from "@rbxts/services";
import { StringKey } from "shared/config/i18n";
import { ART } from "shared/config/icons";
import { ITEMS } from "shared/config/items";
import { computeBonuses } from "shared/features/equipment";
import { getPickaxe } from "shared/features/mining";
import { walkSpeedFor } from "shared/features/movement";
import { ACHIEVEMENTS, isUnlocked, statsOfProfile } from "shared/features/progress";
import { PlayerView } from "shared/features/profile";
import { formatCompact, formatMoney } from "shared/lib/format";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { ArtTile, COLORS, FONTS, Glyph, Label, RADIUS, STROKE, TEXT_SIZES } from "client/lib/ui-kit";

const HEADER_HEIGHT = 96;
const STAT_ROW = 30;

function StatLine(props: { icon: string; label: StringKey; value: string; order: number }) {
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(1, 0, 0, STAT_ROW)} LayoutOrder={props.order}>
			<Glyph icon={props.icon} size={new UDim2(0, 26, 0, 26)} position={new UDim2(0, 0, 0, 2)} textSize={20} />
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 34, 0, 0)}
				Size={new UDim2(0.62, -34, 1, 0)}
				Font={FONTS.display}
				Text={t(props.label)}
				TextColor3={COLORS.white}
				TextSize={TEXT_SIZES.small + 2}
				TextXAlignment={Enum.TextXAlignment.Left}
				TextTruncate={Enum.TextTruncate.AtEnd}
			>
				<uistroke Color={COLORS.outline} Thickness={1.5} />
			</textlabel>
			<textlabel
				AnchorPoint={new Vector2(1, 0)}
				BackgroundTransparency={1}
				Position={new UDim2(1, -4, 0, 0)}
				Size={new UDim2(0.38, 0, 1, 0)}
				Font={FONTS.display}
				Text={props.value}
				TextColor3={COLORS.gold}
				TextSize={TEXT_SIZES.small + 2}
				TextXAlignment={Enum.TextXAlignment.Right}
			>
				<uistroke Color={COLORS.outline} Thickness={1.5} />
			</textlabel>
		</frame>
	);
}

/** A counter box on the right: picture, name and "86 / 120". */
function Counter(props: { icon: string; label: StringKey; value: string; order: number }) {
	return (
		<frame BackgroundColor3={COLORS.well} Size={new UDim2(1, 0, 0, 70)} LayoutOrder={props.order}>
			<uicorner CornerRadius={RADIUS.large} />
			<uistroke Color={COLORS.rowLine} Thickness={STROKE.thick} />
			<ArtTile
				icon={props.icon}
				anchor={new Vector2(0, 0.5)}
				position={new UDim2(0, 8, 0.5, 0)}
				size={new UDim2(0, 52, 0, 52)}
			/>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 70, 0, 10)}
				Size={new UDim2(1, -76, 0, 22)}
				Font={FONTS.display}
				Text={t(props.label)}
				TextColor3={COLORS.white}
				TextSize={TEXT_SIZES.body}
				TextXAlignment={Enum.TextXAlignment.Left}
				TextTruncate={Enum.TextTruncate.AtEnd}
			>
				<uistroke Color={COLORS.outline} Thickness={1.5} />
			</textlabel>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 70, 0, 36)}
				Size={new UDim2(1, -76, 0, 22)}
				Font={FONTS.display}
				Text={props.value}
				TextColor3={COLORS.gold}
				TextSize={TEXT_SIZES.body}
				TextXAlignment={Enum.TextXAlignment.Left}
			>
				<uistroke Color={COLORS.outline} Thickness={1.5} />
			</textlabel>
		</frame>
	);
}

function Header(props: { view: PlayerView }) {
	const player = Players.LocalPlayer;
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(1, 0, 0, HEADER_HEIGHT)} LayoutOrder={1}>
			<frame BackgroundColor3={COLORS.well} Size={new UDim2(0, HEADER_HEIGHT, 0, HEADER_HEIGHT)}>
				<uicorner CornerRadius={RADIUS.large} />
				<uistroke Color={COLORS.frame} Thickness={3} />
				{/* rbxthumb:// loads the avatar head shot without a yielding call. */}
				<imagelabel
					BackgroundTransparency={1}
					Size={UDim2.fromScale(1, 1)}
					Image={`rbxthumb://type=AvatarHeadShot&id=${player.UserId}&w=150&h=150`}
				>
					<uicorner CornerRadius={RADIUS.large} />
				</imagelabel>
			</frame>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, HEADER_HEIGHT + 14, 0, 8)}
				Size={new UDim2(1, -(HEADER_HEIGHT + 14), 0, 30)}
				Font={FONTS.display}
				Text={player.DisplayName}
				TextColor3={COLORS.white}
				TextSize={TEXT_SIZES.title}
				TextXAlignment={Enum.TextXAlignment.Left}
				TextTruncate={Enum.TextTruncate.AtEnd}
			>
				<uistroke Color={COLORS.outline} Thickness={2.5} />
			</textlabel>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, HEADER_HEIGHT + 14, 0, 40)}
				Size={new UDim2(1, -(HEADER_HEIGHT + 14), 0, 20)}
				Font={FONTS.body}
				Text={`@${player.Name}`}
				TextColor3={COLORS.textMuted}
				TextSize={TEXT_SIZES.small + 1}
				TextXAlignment={Enum.TextXAlignment.Left}
			/>
			{props.view.title !== undefined && (
				<textlabel
					BackgroundTransparency={1}
					Position={new UDim2(0, HEADER_HEIGHT + 14, 0, 64)}
					Size={new UDim2(1, -(HEADER_HEIGHT + 14), 0, 22)}
					Font={FONTS.display}
					Text={`🏅 ${t(`title.${props.view.title}` as StringKey)}`}
					TextColor3={COLORS.gold}
					TextSize={TEXT_SIZES.body}
					TextXAlignment={Enum.TextXAlignment.Left}
				>
					<uistroke Color={COLORS.outline} Thickness={1.5} />
				</textlabel>
			)}
		</frame>
	);
}

function ProfileBody(props: { view: PlayerView }) {
	const view = props.view;
	const stats = statsOfProfile(view);
	const bonuses = computeBonuses(view.inventory, view.equipped);
	const unlocked = ACHIEVEMENTS.filter((def) => isUnlocked(def, stats)).size();
	const kinds = new Set<string>();
	view.inventory.forEach((entry) => kinds.add(entry.item));
	let total = 0;
	for (const [,] of pairs(ITEMS)) {
		total += 1;
	}
	const lines: ReadonlyArray<{ icon: string; label: StringKey; value: string }> = [
		{ icon: "⛏️", label: "profile.power", value: tostring(getPickaxe(view.gear.equipped.pickaxe).power) },
		{
			icon: ART.speed,
			label: "profile.speed",
			value: tostring(math.floor(walkSpeedFor(view.gear.equipped.shoes, bonuses.speedBonus))),
		},
		{ icon: ART.cashBag, label: "profile.sell", value: `x${string.format("%.2f", bonuses.sellMultiplier)}` },
		{ icon: ART.gemPile, label: "profile.ore", value: formatCompact(stats.ore) },
		{ icon: ART.cash, label: "profile.earned", value: formatMoney(stats.earned) },
		{ icon: ART.portal, label: "profile.deepest", value: tostring(stats.layer) },
		{ icon: ART.rebirth, label: "profile.rebirths", value: tostring(stats.rebirths) },
	];
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(1, 0, 0, lines.size() * STAT_ROW + 8)} LayoutOrder={2}>
			<frame BackgroundTransparency={1} Size={new UDim2(0.58, 0, 1, 0)}>
				<uilistlayout SortOrder={Enum.SortOrder.LayoutOrder} />
				{lines.map((line, index) => (
					<StatLine key={line.label} icon={line.icon} label={line.label} value={line.value} order={index} />
				))}
			</frame>
			<frame
				AnchorPoint={new Vector2(1, 0)}
				BackgroundTransparency={1}
				Position={new UDim2(1, 0, 0, 0)}
				Size={new UDim2(0.4, 0, 1, 0)}
			>
				<uilistlayout Padding={new UDim(0, 10)} SortOrder={Enum.SortOrder.LayoutOrder} />
				<Counter
					icon={ART.trophy}
					label="profile.achievements"
					value={`${unlocked} / ${ACHIEVEMENTS.size()}`}
					order={1}
				/>
				<Counter icon={ART.star} label="profile.collection" value={`${kinds.size()} / ${total}`} order={2} />
			</frame>
		</frame>
	);
}

export function ProfilePanel() {
	const view = useView();
	if (view === undefined) {
		return <Label text={t("common.loading")} tone="muted" />;
	}
	return (
		<>
			<Header view={view} />
			<ProfileBody view={view} />
		</>
	);
}
