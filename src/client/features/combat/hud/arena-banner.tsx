// The top of the fight screen: the winged wave (or raid room) banner and the boss plate under it.
import React, { useRef } from "@rbxts/react";
import { ARENA_MODIFIERS } from "shared/config/combat/arena";
import { StringKey } from "shared/config/i18n";
import { ArenaView } from "shared/features/combat";
import { t } from "client/lib/i18n";
import {
	AMETHYST,
	BRUSHED_GOLD,
	COLORS,
	Diamond,
	FONTS,
	GlassLayers,
	ORNATE,
	ProgressBar,
	RADIUS,
} from "client/lib/ui-kit";
import { enemyName } from "../names";
import { Words } from "./words";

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

const WIDTH = 360;
const PLATE_WIDTH = 250;
const PLATE_HEIGHT = 64;

/** One wing, feather by feather: height on the plate, length and tilt. */
const FEATHERS: ReadonlyArray<readonly [number, number, number]> = [
	[17, 52, 18],
	[31, 42, 9],
	[44, 30, 0],
];

function Wing(props: { side: 1 | -1 }) {
	const left = props.side === -1;
	return (
		<>
			{FEATHERS.map(([y, length, tilt]) => (
				<frame
					key={`feather_${props.side}_${y}`}
					AnchorPoint={new Vector2(0.5, 0.5)}
					BackgroundColor3={COLORS.white}
					BorderSizePixel={0}
					Position={new UDim2(left ? 0 : 1, props.side * (length / 2 - 12), 0, y)}
					// The outer tip of each feather points up on both sides.
					Rotation={left ? tilt : -tilt}
					Size={new UDim2(0, length, 0, 9)}
					ZIndex={0}
				>
					<uicorner CornerRadius={RADIUS.round} />
					<uigradient Rotation={90} Color={BRUSHED_GOLD.face} />
				</frame>
			))}
		</>
	);
}

function BossPlate(props: { boss: NonNullable<ArenaView["boss"]> }) {
	const { boss } = props;
	const share = math.clamp(boss.health / boss.maxHealth, 0, 1);
	return (
		<frame Position={new UDim2(0, 0, 0, 78)} Size={new UDim2(1, 0, 0, 52)} BackgroundTransparency={1}>
			{/* The red halo says "danger"; the plate itself is the same glass as the banner. */}
			<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)}>
				<uicorner CornerRadius={RADIUS.xlarge} />
				<uistroke Color={COLORS.danger} Thickness={5} Transparency={0.65} />
			</frame>
			<GlassLayers tone="gold" />
			<frame
				BackgroundColor3={AMETHYST.shade}
				BackgroundTransparency={0.25}
				BorderSizePixel={0}
				Position={new UDim2(0, 9, 0, 6)}
				Size={new UDim2(0, 40, 0, 40)}
				ZIndex={1}
			>
				<uicorner CornerRadius={RADIUS.round} />
				<uistroke Color={COLORS.danger} Thickness={2} />
			</frame>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 9, 0, 6)}
				Size={new UDim2(0, 40, 0, 40)}
				Text="💀"
				TextSize={26}
				ZIndex={2}
			/>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 58, 0, 5)}
				Size={new UDim2(1, -128, 0, 20)}
				Font={FONTS.display}
				Text={enemyName(boss.id)}
				TextSize={17}
				TextColor3={COLORS.white}
				TextTruncate={Enum.TextTruncate.AtEnd}
				TextXAlignment={Enum.TextXAlignment.Left}
				ZIndex={2}
			>
				<uistroke Color={COLORS.outline} Thickness={2} />
			</textlabel>
			<textlabel
				AnchorPoint={new Vector2(1, 0)}
				BackgroundTransparency={1}
				Position={new UDim2(1, -14, 0, 5)}
				Size={new UDim2(0, 60, 0, 20)}
				Font={FONTS.number}
				Text={`${math.ceil(share * 100)}%`}
				TextSize={20}
				TextColor3={COLORS.white}
				TextXAlignment={Enum.TextXAlignment.Right}
				ZIndex={2}
			>
				<uistroke Color={COLORS.outline} Thickness={2} />
			</textlabel>
			<frame
				BackgroundTransparency={1}
				Position={new UDim2(0, 58, 0, 30)}
				Size={new UDim2(1, -72, 0, 13)}
				ZIndex={2}
			>
				<ProgressBar progress={share} color={COLORS.danger} height={13} />
			</frame>
			<Diamond x={0} y={26} size={14} tone="gold" />
			<Diamond x={WIDTH} y={26} size={14} tone="gold" />
		</frame>
	);
}

export function Banner(props: { arena: ArenaView }) {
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
	return (
		<frame
			AnchorPoint={new Vector2(0.5, 0)}
			Position={new UDim2(0.5, 0, 0, 8)}
			Size={new UDim2(0, WIDTH, 0, 130)}
			BackgroundTransparency={1}
		>
			<frame
				AnchorPoint={new Vector2(0.5, 0)}
				Position={new UDim2(0.5, 0, 0, 0)}
				Size={new UDim2(0, PLATE_WIDTH, 0, PLATE_HEIGHT)}
				BackgroundTransparency={1}
			>
				<Wing side={-1} />
				<Wing side={1} />
				<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} ZIndex={1}>
					<GlassLayers tone="gold" top={AMETHYST.cellTop} bottom={AMETHYST.boardBottom} thickness={2.5} />
					<Words
						text={
							raid === undefined
								? `${rule} ${t("arena.wave", { wave: arena.wave })}`
								: t(
										raid.room === undefined
											? "raid.bossStage"
											: (`raid.room.${raid.room}` as StringKey),
									)
						}
						size={23}
						color={ORNATE.gold}
						y={4}
					/>
					<Words text={status} size={14} y={31} />
					<frame
						BackgroundTransparency={1}
						Position={new UDim2(0, 22, 0, 51)}
						Size={new UDim2(1, -44, 0, 7)}
						ZIndex={2}
					>
						<ProgressBar progress={share} color={COLORS.success} height={7} />
					</frame>
				</frame>
				<Diamond x={PLATE_WIDTH / 2} y={0} size={15} />
				<Diamond x={PLATE_WIDTH / 2 - 19} y={1} size={8} tone="gold" />
				<Diamond x={PLATE_WIDTH / 2 + 19} y={1} size={8} tone="gold" />
				<Diamond x={PLATE_WIDTH / 2} y={PLATE_HEIGHT} size={10} />
				<Diamond x={0} y={PLATE_HEIGHT / 2} size={11} />
				<Diamond x={PLATE_WIDTH} y={PLATE_HEIGHT / 2} size={11} />
			</frame>
			{arena.boss !== undefined && <BossPlate boss={arena.boss} />}
		</frame>
	);
}
