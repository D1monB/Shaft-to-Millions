// The three raid difficulties as glass tiles. Only the leader of an idle party can choose; the server checks again.
import React from "@rbxts/react";
import { Players } from "@rbxts/services";
import { StringKey } from "shared/config/i18n";
import { RAIDS, RAID_TIERS, RaidTier } from "shared/config/goals/raids";
import { PlayerView } from "shared/features/profile";
import { RAID_PARTY_REMOTE, RaidLobbyView, raidForTier, tierUnlocked } from "shared/features/raids";
import { formatDuration } from "shared/lib/format";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import {
	AMETHYST,
	BRUSHED_GOLD,
	ButtonRow,
	COLORS,
	FONTS,
	GlassLayers,
	Glyph,
	ORNATE,
	RADIUS,
	rowItemWidth,
	useHoverScale,
} from "client/lib/ui-kit";

const TILE_HEIGHT = 78;
/** Room under a tile for its shadow. */
const TILE_SHADOW = 4;

export function tierName(tier: RaidTier): string {
	return t(`raid.tier.${tier.id}` as StringKey);
}

function TileLine(props: { text: string; top: number; height: number; size: number; color: Color3 }) {
	return (
		<textlabel
			BackgroundTransparency={1}
			Position={new UDim2(0, 6, 0, props.top)}
			Size={new UDim2(1, -12, 0, props.height)}
			Font={FONTS.display}
			Text={props.text}
			TextColor3={props.color}
			TextScaled={true}
			ZIndex={2}
		>
			<uitextsizeconstraint MaxTextSize={props.size} MinTextSize={9} />
			<uistroke Color={COLORS.outline} Thickness={1.6} />
		</textlabel>
	);
}

function TierTile(props: {
	tier: RaidTier;
	best: number;
	locked: boolean;
	chosen: boolean;
	onClick?: () => void;
	order: number;
}) {
	const { tier, locked, chosen, best } = props;
	const [goldTop, goldBottom] = BRUSHED_GOLD.face.Keypoints;
	const top = chosen ? goldTop.Value : locked ? AMETHYST.offTop : AMETHYST.cellTop;
	const bottom = chosen ? goldBottom.Value : locked ? AMETHYST.offBottom : AMETHYST.cellBottom;
	const dim = locked && !chosen;
	const bestText = best > 0 ? t("raid.tier.best", { time: formatDuration(best) }) : t("raid.tier.noBest");
	const [hoverScale, hoverEvents] = useHoverScale(props.onClick !== undefined);
	return (
		<textbutton
			AutoButtonColor={false}
			Active={props.onClick !== undefined}
			BackgroundTransparency={1}
			Size={new UDim2(rowItemWidth(RAID_TIERS.size()), new UDim(0, TILE_HEIGHT))}
			LayoutOrder={props.order}
			Text=""
			Event={{ ...hoverEvents, Activated: () => props.onClick?.() }}
		>
			<uiscale Scale={hoverScale} />
			<GlassLayers
				tone={chosen ? "gold" : "violet"}
				top={top}
				bottom={bottom}
				radius={RADIUS.large}
				rim={chosen ? 0 : dim ? 0.65 : 0.25}
				thickness={chosen ? 3 : 2}
			/>
			<TileLine text={tierName(tier)} top={7} height={24} size={20} color={dim ? ORNATE.muted : COLORS.white} />
			<TileLine
				text={t("raid.tier.tokens", { tokens: raidForTier(RAIDS[0], tier).tokens })}
				top={32}
				height={20}
				size={17}
				color={dim ? ORNATE.muted : chosen ? COLORS.white : ORNATE.gold}
			/>
			<TileLine
				text={locked ? t("raid.tier.locked") : bestText}
				top={54}
				height={17}
				size={14}
				color={chosen ? COLORS.white : ORNATE.muted}
			/>
			{locked && (
				<Glyph
					icon="🔒"
					position={new UDim2(1, -23, 0, 5)}
					size={new UDim2(0, 18, 0, 18)}
					textSize={15}
					zIndex={3}
				/>
			)}
		</textbutton>
	);
}

export function TierPicker(props: { view: PlayerView; lobby: RaidLobbyView; order: number }) {
	const party = props.lobby.party;
	const choosing = party?.leader === Players.LocalPlayer.UserId && props.lobby.state === "idle";
	const { cleared, best } = props.view.guardian;
	return (
		<frame
			BackgroundTransparency={1}
			Size={new UDim2(1, 0, 0, TILE_HEIGHT + TILE_SHADOW)}
			LayoutOrder={props.order}
		>
			<ButtonRow count={RAID_TIERS.size()}>
				{RAID_TIERS.map((tier, index) => {
					const locked = !tierUnlocked(cleared, index);
					const pick = () => sendToServer(RAID_PARTY_REMOTE, "tier", index);
					return (
						<TierTile
							key={tier.id}
							tier={tier}
							best={best[tier.id]}
							locked={locked}
							chosen={party?.tier === index}
							onClick={choosing && !locked ? pick : undefined}
							order={index}
						/>
					);
				})}
			</ButtonRow>
		</frame>
	);
}
