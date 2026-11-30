// The world map, laid out in the pixels of its mockup (a 950x558 window): floating islands, gold arrows on the sides
// and a lock bar at the bottom. Every island is a real travel destination (decision 090): page one has the camps of
// the shaft, page two the places above ground. The list comes from the same shared rules the server uses, so an
// island is never open for a trip the server would refuse.
import { useMotion } from "@rbxts/pretty-react-hooks";
import React, { useState } from "@rbxts/react";
import { ART } from "shared/config/icons";
import { LAYER_COUNT } from "shared/config/layers";
import { nameKeys } from "shared/features/i18n";
import { HOME, SHOP_DISTRICT, SURFACE, TRAVEL_REMOTE, travelDestinations } from "shared/features/travel";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { closePanel } from "client/lib/panels";
import { sendToServer } from "client/lib/remotes";
import { COLORS, CloseSquare, FONTS, Glyph, MockupWindow, RADIUS, useFromScreen, windowRoom } from "client/lib/ui-kit";

const SIZE = new Vector2(950, 558);
/** The window never covers the whole screen. */
const MAX_SCALE = 0.92;
const ROOM_SHARE = 0.96;

function rgb(r: number, g: number, b: number): Color3 {
	return Color3.fromRGB(r, g, b);
}

interface IslandLook {
	readonly icon: string;
	/** The top of the island, where the picture stands. */
	readonly ground: Color3;
	/** The rock under it. */
	readonly rock: Color3;
	/** The glow around it. */
	readonly glow: Color3;
	/** The pill with the name. */
	readonly pill: Color3;
}

function look(icon: string, ground: Color3, rock: Color3, glow: Color3, pill: Color3): IslandLook {
	return { icon, ground, rock, glow, pill };
}

/** In the colours of the mockup's islands. */
const LAYER_LOOKS: ReadonlyArray<IslandLook> = [
	look("⛏️", rgb(190, 132, 62), rgb(112, 72, 40), rgb(255, 170, 70), rgb(74, 42, 20)),
	look("💎", rgb(150, 82, 224), rgb(78, 40, 140), rgb(190, 90, 255), rgb(62, 26, 112)),
	look("🪨", rgb(98, 108, 142), rgb(46, 50, 76), rgb(130, 160, 255), rgb(34, 38, 66)),
	look("👑", rgb(232, 180, 52), rgb(140, 100, 36), rgb(255, 206, 70), rgb(104, 70, 12)),
	look("❄️", rgb(110, 206, 250), rgb(34, 96, 168), rgb(90, 200, 255), rgb(16, 62, 118)),
];

function lookOf(destination: number): IslandLook {
	if (destination === HOME) {
		return look(ART.house, rgb(92, 190, 92), rgb(84, 62, 44), rgb(110, 240, 130), rgb(18, 86, 44));
	}
	if (destination === SHOP_DISTRICT) {
		return look(ART.shop, rgb(196, 96, 214), rgb(96, 42, 110), rgb(240, 120, 255), rgb(88, 24, 100));
	}
	if (destination === SURFACE) {
		return look("⛰️", rgb(104, 176, 116), rgb(92, 84, 74), rgb(140, 200, 255), rgb(24, 64, 120));
	}
	return LAYER_LOOKS[math.clamp(destination - 1, 0, LAYER_LOOKS.size() - 1)];
}

/** The place's own name; the picture is on the island, so the emoji some texts start with is left out. */
function nameOf(destination: number): string {
	if (destination >= 1) {
		return t(nameKeys.layer(destination));
	}
	if (destination === HOME) {
		return t("travel.home");
	}
	return destination === SHOP_DISTRICT ? t("travel.shops") : t("travel.surface");
}

const ISLAND = new Vector2(240, 208);
const LOCKED_GREY = rgb(70, 70, 92);

/** The rock under an island: slabs that get narrower toward the bottom, each a little darker. */
const ROCK: ReadonlyArray<readonly [number, number, number]> = [
	[168, 112, 30],
	[132, 136, 24],
	[96, 156, 22],
	[56, 174, 20],
];

/** One floating island with its number (camps only) and name. `x` is its centre, `y` its top. */
function Island(props: { destination: number; number?: number; locked: boolean; x: number; y: number }) {
	const island = lookOf(props.destination);
	const [scale, scaleMotion] = useMotion(1);
	const shade = (color: Color3) => (props.locked ? color.Lerp(LOCKED_GREY, 0.72) : color);
	const hover = (value: number) => {
		if (!props.locked) {
			scaleMotion.spring(value, { tension: 400, friction: 18 });
		}
	};
	return (
		<textbutton
			AutoButtonColor={false}
			Active={!props.locked}
			AnchorPoint={new Vector2(0.5, 0)}
			BackgroundTransparency={1}
			Position={new UDim2(0, props.x, 0, props.y)}
			Size={new UDim2(0, ISLAND.X, 0, ISLAND.Y)}
			Text=""
			ZIndex={3}
			Event={{
				Activated: () => {
					if (!props.locked) {
						sendToServer(TRAVEL_REMOTE, props.destination);
						closePanel();
					}
				},
				MouseEnter: () => hover(1.05),
				MouseLeave: () => hover(1),
				MouseButton1Down: () => hover(0.97),
				MouseButton1Up: () => hover(1.05),
			}}
		>
			<uiscale Scale={scale} />
			{/* Soft light behind: rings one inside another. */}
			{!props.locked &&
				[176, 138, 100].map((width) => (
					<frame
						key={`glow_${width}`}
						AnchorPoint={new Vector2(0.5, 0.5)}
						BackgroundColor3={island.glow}
						BackgroundTransparency={0.9}
						BorderSizePixel={0}
						Position={new UDim2(0.5, 0, 0, 90)}
						Size={new UDim2(0, width, 0, width)}
						ZIndex={1}
					>
						<uicorner CornerRadius={RADIUS.round} />
					</frame>
				))}
			{ROCK.map(([width, y, height], index) => (
				<frame
					key={`rock_${width}`}
					AnchorPoint={new Vector2(0.5, 0)}
					BackgroundColor3={shade(island.rock).Lerp(COLORS.black, index * 0.14)}
					BorderSizePixel={0}
					Position={new UDim2(0.5, 0, 0, y)}
					Size={new UDim2(0, width, 0, height)}
					ZIndex={5 - index}
				>
					<uicorner CornerRadius={new UDim(0, 10)} />
				</frame>
			))}
			<frame
				AnchorPoint={new Vector2(0.5, 0)}
				BackgroundColor3={shade(island.ground)}
				BorderSizePixel={0}
				Position={new UDim2(0.5, 0, 0, 96)}
				Size={new UDim2(0, 188, 0, 26)}
				ZIndex={6}
			>
				<uicorner CornerRadius={new UDim(0, 12)} />
				<uistroke Color={shade(island.glow)} Thickness={2} Transparency={0.25} />
			</frame>
			<Glyph
				icon={island.icon}
				position={new UDim2(0.5, -52, 0, 8)}
				size={new UDim2(0, 104, 0, 100)}
				textSize={82}
				zIndex={7}
			/>
			{props.number !== undefined && (
				<textlabel
					AnchorPoint={new Vector2(0.5, 0)}
					BackgroundColor3={rgb(24, 18, 40)}
					Position={new UDim2(0.5, 0, 0, 114)}
					Size={new UDim2(0, 40, 0, 40)}
					Font={FONTS.number}
					Text={tostring(props.number)}
					TextColor3={COLORS.white}
					TextSize={25}
					ZIndex={9}
				>
					<uicorner CornerRadius={RADIUS.round} />
					<uistroke Color={shade(island.glow)} Thickness={2} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
				</textlabel>
			)}
			<textlabel
				AnchorPoint={new Vector2(0.5, 0)}
				BackgroundColor3={shade(island.pill)}
				BackgroundTransparency={0.08}
				Position={new UDim2(0.5, 0, 0, 158)}
				Size={new UDim2(0, 186, 0, 38)}
				Font={FONTS.display}
				Text={nameOf(props.destination)}
				TextColor3={props.locked ? rgb(186, 186, 208) : COLORS.white}
				TextScaled={true}
				ZIndex={9}
			>
				<uicorner CornerRadius={RADIUS.large} />
				<uistroke Color={shade(island.glow)} Thickness={1.5} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
				<uipadding
					PaddingTop={new UDim(0, 6)}
					PaddingBottom={new UDim(0, 6)}
					PaddingLeft={new UDim(0, 8)}
					PaddingRight={new UDim(0, 8)}
				/>
				<uitextsizeconstraint MaxTextSize={22} MinTextSize={11} />
			</textlabel>
			{props.locked && (
				<Glyph
					icon="🔒"
					position={new UDim2(0.5, -26, 0, 40)}
					size={new UDim2(0, 52, 0, 52)}
					textSize={40}
					zIndex={10}
				/>
			)}
		</textbutton>
	);
}

/** A gold chevron on a dark square. The tap area is the whole square. */
function Arrow(props: { x: number; direction: -1 | 1; onClick: () => void }) {
	const [scale, scaleMotion] = useMotion(1);
	return (
		<textbutton
			AutoButtonColor={false}
			AnchorPoint={new Vector2(0.5, 0.5)}
			BackgroundColor3={rgb(14, 10, 38)}
			BackgroundTransparency={0.35}
			Position={new UDim2(0, props.x, 0, 280)}
			Size={new UDim2(0, 52, 0, 78)}
			Text=""
			ZIndex={11}
			Event={{
				Activated: props.onClick,
				MouseEnter: () => scaleMotion.spring(1.08, { tension: 400, friction: 18 }),
				MouseLeave: () => scaleMotion.spring(1, { tension: 400, friction: 18 }),
			}}
		>
			<uiscale Scale={scale} />
			<uicorner CornerRadius={RADIUS.xlarge} />
			{/* Two bars drawn as one chevron: no font sign needed. */}
			{[-1, 1].map((half) => (
				<frame
					key={`half_${half}`}
					AnchorPoint={new Vector2(0.5, 0.5)}
					BackgroundColor3={rgb(255, 206, 62)}
					BorderSizePixel={0}
					Position={new UDim2(0.5, 0, 0.5, half * 10)}
					Rotation={half * props.direction * -45}
					Size={new UDim2(0, 31, 0, 11)}
					ZIndex={12}
				>
					<uicorner CornerRadius={RADIUS.small} />
				</frame>
			))}
		</textbutton>
	);
}

function LockBar() {
	return (
		<frame
			BackgroundColor3={rgb(48, 38, 62)}
			BackgroundTransparency={0.25}
			Position={new UDim2(0, 30, 0, 492)}
			Size={new UDim2(0, SIZE.X - 60, 0, 54)}
			ZIndex={3}
		>
			<uicorner CornerRadius={RADIUS.large} />
			<Glyph
				icon="🔒"
				position={new UDim2(0, 232, 0, 5)}
				size={new UDim2(0, 44, 0, 44)}
				textSize={34}
				zIndex={4}
			/>
			<textlabel
				BackgroundColor3={rgb(22, 16, 36)}
				BackgroundTransparency={0.15}
				Position={new UDim2(0, 286, 0, 8)}
				Size={new UDim2(0, 380, 0, 38)}
				Font={FONTS.display}
				Text={t("travel.locked")}
				TextColor3={COLORS.white}
				TextScaled={true}
				ZIndex={4}
			>
				<uicorner CornerRadius={RADIUS.xlarge} />
				<uipadding
					PaddingTop={new UDim(0, 7)}
					PaddingBottom={new UDim(0, 7)}
					PaddingLeft={new UDim(0, 14)}
					PaddingRight={new UDim(0, 14)}
				/>
				<uitextsizeconstraint MaxTextSize={22} MinTextSize={11} />
			</textlabel>
		</frame>
	);
}

/** Where the islands of a page stand: the centre of each and its top. */
const CAMP_SPOTS: ReadonlyArray<Vector2> = [
	new Vector2(213, 70),
	new Vector2(475, 70),
	new Vector2(737, 70),
	new Vector2(344, 278),
	new Vector2(606, 278),
];
const PLACES: ReadonlyArray<number> = [HOME, SHOP_DISTRICT, SURFACE];
const PLACE_SPOTS: ReadonlyArray<Vector2> = [new Vector2(213, 168), new Vector2(475, 168), new Vector2(737, 168)];
const PAGES = 2;

/** The page stays as the player left it while the game runs. It opens on the shaft. */
let lastPage = 0;

function screenScale(): number {
	const room = windowRoom();
	return math.min((room.X * ROOM_SHARE) / SIZE.X, (room.Y * ROOM_SHARE) / SIZE.Y, MAX_SCALE);
}

export function WorldMap() {
	const view = useView();
	const scale = useFromScreen(screenScale);
	const [page, setPage] = useState(lastPage);
	const turn = (step: number) => {
		lastPage = (page + step + PAGES) % PAGES;
		setPage(lastPage);
	};
	const open = view === undefined ? [] : travelDestinations(view.deepestLayer);
	const camps: number[] = [];
	for (let layer = 1; layer <= math.min(LAYER_COUNT, CAMP_SPOTS.size()); layer++) {
		camps.push(layer);
	}
	const shown = page === 0 ? camps : PLACES;
	const spots = page === 0 ? CAMP_SPOTS : PLACE_SPOTS;
	return (
		<MockupWindow size={SIZE} scale={scale} onClose={closePanel}>
			<Glyph
				icon={ART.trophy}
				position={new UDim2(0, 34, 0, 12)}
				size={new UDim2(0, 58, 0, 54)}
				textSize={44}
				zIndex={3}
			/>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 118, 0, 14)}
				Size={new UDim2(0, 640, 0, 46)}
				Font={FONTS.display}
				Text={t("travel.title")}
				TextColor3={rgb(238, 240, 255)}
				TextSize={36}
				TextXAlignment={Enum.TextXAlignment.Left}
				ZIndex={3}
			>
				<uistroke Color={COLORS.outline} Thickness={2} />
			</textlabel>
			<CloseSquare size={48} right={22} y={14} onClose={closePanel} />
			<frame
				BackgroundColor3={rgb(124, 108, 232)}
				BackgroundTransparency={0.5}
				BorderSizePixel={0}
				Position={new UDim2(0, 14, 0, 70)}
				Size={new UDim2(0, SIZE.X - 28, 0, 2)}
				ZIndex={3}
			/>
			{view !== undefined &&
				shown.map((destination, index) => (
					<Island
						key={`island_${destination}`}
						destination={destination}
						number={destination >= 1 ? destination : undefined}
						locked={!open.includes(destination)}
						x={spots[index].X}
						y={spots[index].Y}
					/>
				))}
			<Arrow x={48} direction={-1} onClick={() => turn(-1)} />
			<Arrow x={SIZE.X - 48} direction={1} onClick={() => turn(1)} />
			{view !== undefined && view.deepestLayer < LAYER_COUNT && <LockBar />}
		</MockupWindow>
	);
}
