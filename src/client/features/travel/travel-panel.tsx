// Fast travel panel: the surface and every camp the player has opened. The list comes from the same shared rules
// the server uses, so a button is never shown for a trip the server would refuse.
import React from "@rbxts/react";
import { nameKeys } from "shared/features/i18n";
import { t } from "client/lib/i18n";
import { PlayerView } from "shared/features/profile";
import {
	HOME,
	SHOP_DISTRICT,
	SURFACE,
	TRAVEL_COOLDOWN,
	TRAVEL_REMOTE,
	travelDestinations,
} from "shared/features/travel";
import { registerHudButton, setHudAction } from "client/features/hud";
import { useView } from "client/features/profile";
import { closePanel, openPanel } from "client/lib/panels";
import { sendToServer } from "client/lib/remotes";
import { ART } from "shared/config/icons";
import { LAYER_COUNT } from "shared/config/layers";
import { ArtTile, COLORS, FONTS, Glyph, Label, RADIUS, Ramp, TEXT_SIZES } from "client/lib/ui-kit";

function destinationName(destination: number): string {
	if (destination === HOME) {
		return t("travel.home");
	}
	if (destination === SHOP_DISTRICT) {
		return t("travel.shops");
	}
	if (destination === SURFACE) {
		return t("travel.surface");
	}
	return t("travel.camp", { layer: t(nameKeys.layer(destination)) });
}

function rgb(r: number, g: number, b: number): Color3 {
	return Color3.fromRGB(r, g, b);
}

function ramp(top: Color3, mid: Color3, bottom: Color3): Ramp {
	return { top, mid, bottom };
}

/** Each place gets its own colour and picture, like the islands of the mockup map. */
function islandOf(destination: number): { icon: string; ramp: Ramp } {
	if (destination === HOME) {
		return { icon: ART.house, ramp: ramp(rgb(134, 239, 172), rgb(34, 160, 90), rgb(20, 83, 45)) };
	}
	if (destination === SHOP_DISTRICT) {
		return { icon: ART.shop, ramp: ramp(rgb(216, 180, 254), rgb(147, 51, 234), rgb(59, 7, 100)) };
	}
	if (destination === SURFACE) {
		return { icon: "⛰️", ramp: ramp(rgb(186, 230, 253), rgb(56, 152, 236), rgb(30, 64, 140)) };
	}
	const layers: ReadonlyArray<{ icon: string; ramp: Ramp }> = [
		{ icon: "⛏️", ramp: ramp(rgb(253, 186, 116), rgb(180, 100, 40), rgb(80, 40, 20)) },
		{ icon: "💎", ramp: ramp(rgb(196, 181, 253), rgb(124, 58, 237), rgb(46, 16, 101)) },
		{ icon: "🌿", ramp: ramp(rgb(167, 243, 208), rgb(16, 150, 100), rgb(6, 70, 50)) },
		{ icon: "🌋", ramp: ramp(rgb(254, 202, 120), rgb(234, 88, 12), rgb(124, 30, 10)) },
		{ icon: "❄️", ramp: ramp(rgb(207, 250, 254), rgb(34, 180, 230), rgb(14, 70, 120)) },
	];
	return layers[math.clamp(destination - 1, 0, layers.size() - 1)];
}

const ISLAND_WIDTH = 170;
const ISLAND_HEIGHT = 118;

function Island(props: { destination: number; number: number; locked: boolean; order: number }) {
	const island = islandOf(props.destination);
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundTransparency={1}
			Text=""
			LayoutOrder={props.order}
			Event={{
				Activated: () => {
					if (!props.locked) {
						sendToServer(TRAVEL_REMOTE, props.destination);
						closePanel();
					}
				},
			}}
		>
			<ArtTile icon={island.icon} ramp={island.ramp} size={UDim2.fromScale(1, 1)} zIndex={1} />
			<textlabel
				AnchorPoint={new Vector2(0.5, 0)}
				BackgroundColor3={COLORS.outline}
				Position={new UDim2(0.5, 0, 0, 6)}
				Size={new UDim2(0, 28, 0, 28)}
				Font={FONTS.number}
				Text={tostring(props.number)}
				TextColor3={COLORS.white}
				TextSize={18}
				ZIndex={4}
			>
				<uicorner CornerRadius={RADIUS.round} />
				<uistroke Color={COLORS.white} Thickness={2} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
			</textlabel>
			<textlabel
				AnchorPoint={new Vector2(0.5, 1)}
				BackgroundTransparency={1}
				Position={new UDim2(0.5, 0, 1, -4)}
				Size={new UDim2(1, -10, 0, 24)}
				Font={FONTS.display}
				Text={destinationName(props.destination)}
				TextColor3={COLORS.white}
				TextScaled={true}
				ZIndex={4}
			>
				<uitextsizeconstraint MaxTextSize={17} MinTextSize={11} />
				<uistroke Color={COLORS.outline} Thickness={2} />
			</textlabel>
			{props.locked && (
				<frame
					BackgroundColor3={COLORS.black}
					BackgroundTransparency={0.4}
					Size={UDim2.fromScale(1, 1)}
					ZIndex={5}
				>
					<uicorner CornerRadius={RADIUS.medium} />
					<Glyph
						icon="🔒"
						position={new UDim2(0.5, -22, 0.5, -26)}
						size={new UDim2(0, 44, 0, 44)}
						textSize={32}
						zIndex={6}
					/>
				</frame>
			)}
		</textbutton>
	);
}

function TravelList(props: { view: PlayerView }) {
	const open = travelDestinations(props.view.deepestLayer);
	const all = travelDestinations(LAYER_COUNT);
	const anyLocked = all.size() > open.size();
	return (
		<>
			<Label
				text={t("travel.cooldown", { seconds: TRAVEL_COOLDOWN })}
				tone="muted"
				size={TEXT_SIZES.small}
				order={1}
			/>
			<frame
				BackgroundTransparency={1}
				Size={new UDim2(1, 0, 0, 0)}
				AutomaticSize={Enum.AutomaticSize.Y}
				LayoutOrder={2}
			>
				<uigridlayout
					CellSize={new UDim2(0, ISLAND_WIDTH, 0, ISLAND_HEIGHT)}
					CellPadding={new UDim2(0, 10, 0, 10)}
					HorizontalAlignment={Enum.HorizontalAlignment.Center}
					SortOrder={Enum.SortOrder.LayoutOrder}
				/>
				{all.map((destination, index) => (
					<Island
						key={destination}
						destination={destination}
						number={index + 1}
						locked={!open.includes(destination)}
						order={index}
					/>
				))}
			</frame>
			{anyLocked && (
				<Label
					text={`🔒  ${t("travel.locked")}`}
					tone="gold"
					align="center"
					size={TEXT_SIZES.small + 1}
					order={3}
				/>
			)}
		</>
	);
}

function TravelPanel() {
	const view = useView();
	if (view === undefined) {
		return <Label text={t("common.loading")} tone="muted" />;
	}
	return <TravelList view={view} />;
}

export function startTravelController(): void {
	setHudAction("factory", () => sendToServer(TRAVEL_REMOTE, HOME));
	// One tap home (the developer's request, decision 053): the server checks the pause and finds the plot.
	registerHudButton(
		"🏭",
		() => t("menu.home"),
		() => sendToServer(TRAVEL_REMOTE, HOME),
		19,
		"crystal",
	);
	registerHudButton(
		"🧭",
		() => t("menu.travel"),
		() => openPanel({ key: "travel", title: t("travel.title"), icon: "🧭", render: () => <TravelPanel /> }),
		20,
		"crystal",
	);
}
