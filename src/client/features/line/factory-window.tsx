// The two factory screens, after the developer's mockups (decision 091): the grid of every machine of the line, and
// the upgrades of one machine. Only real things are on them. The buttons send the intent; the server checks the owner,
// the price and the level (and, for the conveyor, that the player stands by the belt).
import React from "@rbxts/react";
import { StringKey } from "shared/config/i18n";
import { ART } from "shared/config/icons";
import { LINE_MACHINES, LineMachineDef, LineUpgradeTrack } from "shared/config/line";
import { nameKeys } from "shared/features/i18n";
import {
	UPGRADE_BELT_REMOTE,
	UPGRADE_LINE_MACHINE_REMOTE,
	beltTrackLevels,
	beltTrackNow,
	formatUpgradeValue,
	machineAction,
	machineLevel,
	nextBeltLevel,
	upgradeRows,
} from "shared/features/line";
import { formatMoney } from "shared/lib/format";
import { useView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { closePanel, openPanel } from "client/lib/panels";
import { sendToServer } from "client/lib/remotes";
import {
	BuyButton,
	COLORS,
	CloseSquare,
	FONTS,
	Glyph,
	MockupWindow,
	RADIUS,
	SlabFace,
	useFromScreen,
	windowRoom,
} from "client/lib/ui-kit";

function rgb(r: number, g: number, b: number): Color3 {
	return Color3.fromRGB(r, g, b);
}

const GRID_SIZE = new Vector2(856, 516);
const MACHINE_SIZE = new Vector2(1064, 652);
/** A window never covers the whole screen. */
const MAX_SCALE = 0.92;
const ROOM_SHARE = 0.96;

const LINE_COLOR = rgb(124, 108, 232);
const GOLD = rgb(255, 224, 160);
const MUTED = rgb(188, 184, 226);
const GREEN: ColorSequence = new ColorSequence(rgb(110, 232, 120), rgb(36, 168, 70));
const BLUE: ColorSequence = new ColorSequence(rgb(96, 196, 255), rgb(36, 118, 224));

/** A picture for each machine of the line, in order, until there is art. */
const MACHINE_ART: ReadonlyArray<string> = ["💧", "🔨", "🧲", "🔥", "❄️", "🛞", "🗜️", "⚙️", "🔌", "🔩", "🧪", "⚛️"];

function artOf(index: number): string {
	return MACHINE_ART[index] ?? "🏭";
}

/** A line of text placed in the mockup's pixels; long translations shrink instead of being cut. */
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
	zIndex?: number;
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
			ZIndex={props.zIndex ?? 4}
		>
			<uitextsizeconstraint MaxTextSize={props.size} MinTextSize={10} />
			<uistroke Color={COLORS.outline} Thickness={1.6} />
		</textlabel>
	);
}

/** A dark track with a coloured fill, and words over it when given. */
function Bar(props: {
	x: number;
	y: number;
	width: number;
	height: number;
	share: number;
	color: ColorSequence;
	text?: string;
}) {
	const share = math.clamp(props.share, 0, 1);
	return (
		<frame
			BackgroundColor3={rgb(10, 8, 32)}
			Position={new UDim2(0, props.x, 0, props.y)}
			Size={new UDim2(0, props.width, 0, props.height)}
			ZIndex={3}
		>
			<uicorner CornerRadius={RADIUS.round} />
			<uistroke Color={LINE_COLOR} Thickness={1.2} Transparency={0.45} />
			<frame
				BackgroundColor3={COLORS.white}
				BorderSizePixel={0}
				Size={new UDim2(share, 0, 1, 0)}
				Visible={share > 0}
				ZIndex={3}
			>
				<uicorner CornerRadius={RADIUS.round} />
				<uigradient Rotation={90} Color={props.color} />
			</frame>
			{props.text !== undefined && (
				<Words
					text={props.text}
					x={0}
					y={2}
					width={props.width}
					height={props.height - 4}
					size={18}
					align={Enum.TextXAlignment.Center}
				/>
			)}
		</frame>
	);
}

function windowScale(size: Vector2): number {
	const room = windowRoom();
	return math.min((room.X * ROOM_SHARE) / size.X, (room.Y * ROOM_SHARE) / size.Y, MAX_SCALE);
}

const gridScale = () => windowScale(GRID_SIZE);
const machineScale = () => windowScale(MACHINE_SIZE);

// ---------------------------------------------------------------- navigation

export function openFactory(): void {
	openPanel({ key: "factory", title: t("hud.factory"), ownWindow: true, render: () => <FactoryWindow /> });
}

/** `fromGrid`: opened from the factory window, so it can go back there. Machine `index` is 0-based. */
export function openMachine(index: number, fromGrid: boolean): void {
	openPanel({
		key: `factory_machine_${index}`,
		title: t("hud.factory"),
		ownWindow: true,
		render: () => <MachineWindow index={index} fromGrid={fromGrid} />,
	});
}

// ---------------------------------------------------------------- the grid of the whole line

const CARD = new Vector2(146, 198);
const COLUMNS = 5;
const CARD_GAP = 14;

/** The price at the bottom of a card that is not bought yet. Not a button: machines are bought on the plot. */
function PriceTag(props: { price: number; next: boolean }) {
	return (
		<frame
			BackgroundColor3={props.next ? rgb(74, 54, 18) : rgb(26, 22, 62)}
			BackgroundTransparency={0.2}
			Position={new UDim2(0, 10, 1, -48)}
			Size={new UDim2(1, -20, 0, 38)}
			ZIndex={3}
		>
			<uicorner CornerRadius={RADIUS.large} />
			<uistroke Color={props.next ? COLORS.gold : LINE_COLOR} Thickness={1.5} Transparency={0.25} />
			<Words
				text={`${props.next ? "" : "🔒 "}${formatMoney(props.price)}`}
				x={6}
				y={6}
				width={CARD.X - 32}
				height={26}
				size={22}
				color={props.next ? COLORS.gold : MUTED}
				align={Enum.TextXAlignment.Center}
			/>
		</frame>
	);
}

function MachineCard(props: {
	def: LineMachineDef;
	index: number;
	state: "owned" | "next" | "locked";
	level: number;
	maxLevel: number;
}) {
	const owned = props.state === "owned";
	const locked = props.state === "locked";
	return (
		<textbutton
			AutoButtonColor={false}
			Active={owned}
			BackgroundTransparency={1}
			Size={new UDim2(0, CARD.X, 0, CARD.Y)}
			LayoutOrder={props.index}
			Text=""
			ZIndex={3}
			Event={{
				Activated: () => {
					if (owned) {
						openMachine(props.index, true);
					}
				},
			}}
		>
			<SlabFace
				radius={RADIUS.xlarge}
				transparency={locked ? 0.45 : 0.15}
				accent={props.state === "next" ? COLORS.gold : undefined}
				glow={!locked}
			/>
			<Words
				text={t(nameKeys.machine(props.def.id))}
				x={8}
				y={6}
				width={CARD.X - 16}
				height={40}
				size={19}
				color={locked ? MUTED : GOLD}
				align={Enum.TextXAlignment.Center}
				wrap={true}
			/>
			<Glyph
				icon={artOf(props.index)}
				position={new UDim2(0, 33, 0, 48)}
				size={new UDim2(0, 80, 0, 64)}
				textSize={52}
				zIndex={4}
			/>
			{owned ? (
				<>
					<Words
						text={t(nameKeys.machineOutput(props.def.id))}
						x={8}
						y={116}
						width={CARD.X - 16}
						height={30}
						size={14}
						color={MUTED}
						align={Enum.TextXAlignment.Center}
						wrap={true}
					/>
					<Words
						text={t("line.level", { level: props.level, max: props.maxLevel })}
						x={12}
						y={150}
						width={CARD.X - 24}
						height={24}
						size={20}
					/>
					<Bar
						x={12}
						y={178}
						width={CARD.X - 24}
						height={11}
						share={props.maxLevel > 0 ? props.level / props.maxLevel : 0}
						color={GREEN}
					/>
				</>
			) : (
				<>
					{props.state === "next" && (
						<Words
							text={t("line.buyAtPlot")}
							x={8}
							y={114}
							width={CARD.X - 16}
							height={34}
							size={14}
							color={MUTED}
							align={Enum.TextXAlignment.Center}
							wrap={true}
						/>
					)}
					<PriceTag price={props.def.price} next={props.state === "next"} />
				</>
			)}
		</textbutton>
	);
}

function Header(props: { icon: string; title: string; x: number; size: number; textSize: number }) {
	return (
		<>
			<Glyph
				icon={props.icon}
				position={new UDim2(0, props.x, 0, 16)}
				size={new UDim2(0, props.size, 0, props.size)}
				textSize={props.size * 0.76}
				zIndex={4}
			/>
			<Words
				text={props.title}
				x={props.x + props.size + 18}
				y={20}
				width={560}
				height={48}
				size={props.textSize}
			/>
		</>
	);
}

function FactoryWindow() {
	const view = useView();
	const scale = useFromScreen(gridScale);
	return (
		<MockupWindow size={GRID_SIZE} scale={scale} onClose={closePanel}>
			<Header icon="👑" title={t("hud.factory")} x={26} size={56} textSize={42} />
			<CloseSquare size={50} right={22} y={19} onClose={closePanel} />
			{view === undefined ? (
				<Words text={t("common.loading")} x={30} y={110} width={500} height={30} size={22} />
			) : (
				<scrollingframe
					BackgroundTransparency={1}
					BorderSizePixel={0}
					Position={new UDim2(0, 28, 0, 90)}
					Size={new UDim2(0, GRID_SIZE.X - 44, 0, GRID_SIZE.Y - 104)}
					CanvasSize={new UDim2(0, 0, 0, 0)}
					AutomaticCanvasSize={Enum.AutomaticSize.Y}
					ScrollingDirection={Enum.ScrollingDirection.Y}
					ScrollBarThickness={6}
					ScrollBarImageColor3={LINE_COLOR}
					ZIndex={3}
				>
					{/* Room for the outlines and glow, which are drawn outside the cards. */}
					<uipadding
						PaddingTop={new UDim(0, 6)}
						PaddingLeft={new UDim(0, 6)}
						PaddingBottom={new UDim(0, 6)}
					/>
					<uigridlayout
						CellSize={new UDim2(0, CARD.X, 0, CARD.Y)}
						CellPadding={new UDim2(0, CARD_GAP, 0, CARD_GAP)}
						FillDirectionMaxCells={COLUMNS}
						SortOrder={Enum.SortOrder.LayoutOrder}
					/>
					{LINE_MACHINES.map((def, index) => {
						const kind = machineAction(view.line, index).kind;
						const level = machineLevel(view.line, index);
						return (
							<MachineCard
								key={def.id}
								def={def}
								index={index}
								state={kind === "upgrade" ? "owned" : kind === "buy" ? "next" : "locked"}
								level={level.level}
								maxLevel={level.max}
							/>
						);
					})}
				</scrollingframe>
			)}
		</MockupWindow>
	);
}

// ---------------------------------------------------------------- the upgrades of one machine

const ROW = new Vector2(1000, 118);
const BUY_WIDTH = 236;

const TRACK_ART: { readonly [K in LineUpgradeTrack]: string } = {
	speed: ART.speed,
	duplicate: ART.coinStack,
	quality: ART.stars,
};

interface RowData {
	readonly key: string;
	readonly icon: string;
	readonly title: string;
	readonly hint: string;
	readonly level: number;
	readonly maxLevel: number;
	/** The price of the next level; undefined when the track is maxed. */
	readonly price: number | undefined;
	/** Shown in place of the button when buying is not possible from this window. */
	readonly elsewhere?: string;
	readonly buy: () => void;
}

/** What stands where the button would be, when there is nothing to press. */
function Note(props: { text: string }) {
	return (
		<frame
			BackgroundColor3={rgb(40, 34, 96)}
			BackgroundTransparency={0.25}
			Position={new UDim2(0, ROW.X - BUY_WIDTH - 18, 0, 30)}
			Size={new UDim2(0, BUY_WIDTH, 0, 58)}
			ZIndex={3}
		>
			<uicorner CornerRadius={RADIUS.large} />
			<uistroke Color={LINE_COLOR} Thickness={1.5} Transparency={0.35} />
			<Words
				text={props.text}
				x={10}
				y={8}
				width={BUY_WIDTH - 20}
				height={42}
				size={20}
				color={MUTED}
				align={Enum.TextXAlignment.Center}
				wrap={true}
			/>
		</frame>
	);
}

function UpgradeLine(props: { row: RowData; money: number; order: number }) {
	const row = props.row;
	const textWidth = ROW.X - 130 - BUY_WIDTH - 40;
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(0, ROW.X, 0, ROW.Y)} LayoutOrder={props.order} ZIndex={3}>
			<SlabFace radius={RADIUS.xlarge} transparency={0.25} />
			<frame
				BackgroundColor3={rgb(18, 14, 52)}
				BackgroundTransparency={0.15}
				Position={new UDim2(0, 14, 0, 13)}
				Size={new UDim2(0, 92, 0, 92)}
				ZIndex={3}
			>
				<uicorner CornerRadius={RADIUS.xlarge} />
				<uistroke Color={LINE_COLOR} Thickness={1.5} Transparency={0.4} />
				<Glyph
					icon={row.icon}
					position={new UDim2(0, 8, 0, 8)}
					size={new UDim2(1, -16, 1, -16)}
					textSize={54}
					zIndex={4}
				/>
			</frame>
			<Words text={row.title} x={124} y={10} width={textWidth} height={32} size={28} />
			<Words text={row.hint} x={124} y={44} width={textWidth} height={24} size={19} color={MUTED} />
			<Bar
				x={124}
				y={76}
				width={textWidth}
				height={28}
				share={row.maxLevel > 0 ? row.level / row.maxLevel : 0}
				color={BLUE}
				text={t("line.level", { level: row.level, max: row.maxLevel })}
			/>
			{row.price === undefined ? (
				<Note text={t("line.maxed")} />
			) : row.elsewhere !== undefined ? (
				<Note text={row.elsewhere} />
			) : (
				<frame
					BackgroundTransparency={1}
					Position={new UDim2(0, ROW.X - BUY_WIDTH - 18, 0, 28)}
					Size={new UDim2(0, BUY_WIDTH, 0, 62)}
					ZIndex={4}
				>
					<BuyButton
						price={row.price}
						money={props.money}
						verb={t("line.upgrade")}
						variant="primary"
						height={58}
						textSize={20}
						onClick={row.buy}
					/>
				</frame>
			)}
		</frame>
	);
}

/** The red square's twin on the left: back to the grid. The arrow is drawn, the font may lack the sign. */
function BackButton(props: { onClick: () => void }) {
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundTransparency={1}
			Position={new UDim2(0, 24, 0, 18)}
			Size={new UDim2(0, 54, 0, 54)}
			Text=""
			ZIndex={5}
			Event={{ Activated: props.onClick }}
		>
			<SlabFace radius={RADIUS.xlarge} transparency={0.1} />
			{[-1, 1].map((half) => (
				<frame
					key={`half_${half}`}
					AnchorPoint={new Vector2(0.5, 0.5)}
					BackgroundColor3={COLORS.white}
					BorderSizePixel={0}
					Position={new UDim2(0.5, 0, 0.5, half * 7)}
					Rotation={half * 45}
					Size={new UDim2(0, 22, 0, 6)}
					ZIndex={6}
				>
					<uicorner CornerRadius={RADIUS.round} />
				</frame>
			))}
		</textbutton>
	);
}

function MachineWindow(props: { index: number; fromGrid: boolean }) {
	const view = useView();
	const scale = useFromScreen(machineScale);
	const def = LINE_MACHINES[props.index];
	const ready = view !== undefined && def !== undefined && view.line.machines[props.index] !== undefined;

	const rows: RowData[] = [];
	if (view !== undefined && ready) {
		for (const row of upgradeRows(view.line, props.index)) {
			const current = formatUpgradeValue(row.track, row.value);
			const nextValue = row.upgrade !== undefined ? formatUpgradeValue(row.track, row.upgrade.value) : undefined;
			rows.push({
				key: row.track,
				icon: TRACK_ART[row.track],
				title: `${t(`line.track.${row.track}` as StringKey)} ${current}${nextValue !== undefined ? ` → ${nextValue}` : ""}`,
				hint: t(`line.track.${row.track}.hint` as StringKey),
				level: row.level,
				maxLevel: row.maxLevel,
				price: row.upgrade?.price,
				buy: () => sendToServer(UPGRADE_LINE_MACHINE_REMOTE, props.index, row.track),
			});
		}
		// The conveyor speeds up the whole line. The server sells it only next to the belt, so from the grid it is
		// shown without a button.
		const now = beltTrackNow(view.line, "speed");
		const step = nextBeltLevel(view.line, "speed");
		rows.push({
			key: "belt",
			icon: ART.energy,
			title: `${t("line.track.belt")} ×${now.value}${step !== undefined ? ` → ×${step.value}` : ""}`,
			hint: t("line.track.belt.hint"),
			level: now.level,
			maxLevel: beltTrackLevels("speed").size(),
			price: step?.price,
			elsewhere: props.fromGrid ? t("line.atBelt") : undefined,
			buy: () => sendToServer(UPGRADE_BELT_REMOTE, "speed"),
		});
	}
	const total = view !== undefined ? machineLevel(view.line, props.index) : { level: 1, max: 1 };
	const titleX = props.fromGrid ? 96 : 26;

	return (
		<MockupWindow size={MACHINE_SIZE} scale={scale} onClose={closePanel}>
			{props.fromGrid && <BackButton onClick={openFactory} />}
			<Header
				icon={artOf(props.index)}
				title={def !== undefined ? t(nameKeys.machine(def.id)) : t("hud.factory")}
				x={titleX}
				size={60}
				textSize={42}
			/>
			<CloseSquare size={52} right={22} y={18} onClose={closePanel} />
			{!ready ? (
				<Words text={t("common.loading")} x={30} y={110} width={500} height={30} size={22} />
			) : (
				<>
					<scrollingframe
						BackgroundTransparency={1}
						BorderSizePixel={0}
						Position={new UDim2(0, 22, 0, 90)}
						Size={new UDim2(0, MACHINE_SIZE.X - 36, 0, MACHINE_SIZE.Y - 148)}
						CanvasSize={new UDim2(0, 0, 0, 0)}
						AutomaticCanvasSize={Enum.AutomaticSize.Y}
						ScrollingDirection={Enum.ScrollingDirection.Y}
						ScrollBarThickness={6}
						ScrollBarImageColor3={LINE_COLOR}
						ZIndex={3}
					>
						<uipadding
							PaddingTop={new UDim(0, 6)}
							PaddingLeft={new UDim(0, 6)}
							PaddingBottom={new UDim(0, 6)}
						/>
						<uilistlayout Padding={new UDim(0, 12)} SortOrder={Enum.SortOrder.LayoutOrder} />
						{rows.map((row, index) => (
							<UpgradeLine key={row.key} row={row} money={view.money} order={index} />
						))}
					</scrollingframe>
					<Bar
						x={22}
						y={MACHINE_SIZE.Y - 46}
						width={MACHINE_SIZE.X - 44}
						height={30}
						share={total.max > 0 ? total.level / total.max : 0}
						color={BLUE}
						text={t("line.totalLevel", { level: total.level, max: total.max })}
					/>
				</>
			)}
		</MockupWindow>
	);
}
