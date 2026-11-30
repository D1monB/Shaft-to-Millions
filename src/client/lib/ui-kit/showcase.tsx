// Pieces of the developer's panel mockup (docs/concept/ui-panels.png): the shop's category list, the inventory's item
// slot, the quest-style row and the art tile they all share. No game logic: features pass texts, icons and callbacks.
import { useMotion } from "@rbxts/pretty-react-hooks";
import React from "@rbxts/react";
import { Glyph } from "./glyph";
import { BUTTON_RAMPS, COLORS, FONTS, RADIUS, RAMPS, Ramp, SPRINGS, STROKE, TEXT_SIZES, rampSequence } from "./theme";

export interface ArtTileProps {
	/** Emoji or "rbxassetid://..." image. */
	readonly icon: string;
	/** Background colour ramp: the rarity or the section. Default: the panel violet. */
	readonly ramp?: Ramp;
	readonly size: UDim2;
	readonly position?: UDim2;
	readonly anchor?: Vector2;
	readonly order?: number;
	readonly zIndex?: number;
	/** Drawn instead of the icon, e.g. a 3D model in a ViewportFrame. */
	readonly art?: React.Element;
}

/** A rounded square with a coloured glow and a big picture in it: the "image" of a row, slot or card. */
export function ArtTile(props: ArtTileProps) {
	const z = props.zIndex ?? 1;
	return (
		<frame
			AnchorPoint={props.anchor}
			Position={props.position}
			Size={props.size}
			BackgroundTransparency={1}
			LayoutOrder={props.order ?? 0}
			ZIndex={z}
		>
			<frame BackgroundColor3={COLORS.white} BorderSizePixel={0} Size={UDim2.fromScale(1, 1)} ZIndex={z}>
				<uicorner CornerRadius={RADIUS.medium} />
				<uigradient Rotation={90} Color={rampSequence(props.ramp ?? RAMPS.panel)} />
			</frame>
			{/* A soft light behind the picture, so it pops off the tile like the mockup's art. */}
			<frame
				AnchorPoint={new Vector2(0.5, 0.5)}
				Position={UDim2.fromScale(0.5, 0.5)}
				Size={UDim2.fromScale(0.8, 0.8)}
				BackgroundColor3={COLORS.white}
				BackgroundTransparency={0.82}
				BorderSizePixel={0}
				ZIndex={z}
			>
				<uicorner CornerRadius={RADIUS.round} />
			</frame>
			<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} ZIndex={z}>
				<uicorner CornerRadius={RADIUS.medium} />
				<uistroke Color={COLORS.outline} Thickness={STROKE.thick} />
			</frame>
			{props.art ?? (
				<Glyph
					icon={props.icon}
					position={UDim2.fromScale(0.1, 0.1)}
					size={UDim2.fromScale(0.8, 0.8)}
					textSize={34}
					zIndex={z + 1}
				/>
			)}
		</frame>
	);
}

export interface SideTabItem {
	readonly key: string;
	readonly label: string;
	readonly icon: string;
}

export interface SideTabsProps {
	readonly items: ReadonlyArray<SideTabItem>;
	readonly selected: string;
	readonly onSelect: (key: string) => void;
	readonly width?: number;
}

export const SIDE_TABS_WIDTH = 150;
const SIDE_TAB_HEIGHT = 44;

/** The shop's category column: an icon and a word per row, the chosen one glows orange. */
export function SideTabs(props: SideTabsProps) {
	return (
		<frame
			BackgroundTransparency={1}
			Size={new UDim2(0, props.width ?? SIDE_TABS_WIDTH, 1, 0)}
			AutomaticSize={Enum.AutomaticSize.Y}
		>
			<uilistlayout Padding={new UDim(0, 4)} SortOrder={Enum.SortOrder.LayoutOrder} />
			{props.items.map((item, index) => {
				const chosen = item.key === props.selected;
				return (
					<textbutton
						key={item.key}
						AutoButtonColor={false}
						BackgroundColor3={chosen ? COLORS.white : COLORS.well}
						BackgroundTransparency={chosen ? 0 : 0.35}
						BorderSizePixel={0}
						Size={new UDim2(1, 0, 0, SIDE_TAB_HEIGHT)}
						Text=""
						LayoutOrder={index}
						Event={{ Activated: () => props.onSelect(item.key) }}
					>
						<uicorner CornerRadius={RADIUS.medium} />
						{chosen && <uigradient Rotation={90} Color={rampSequence(BUTTON_RAMPS.orange)} />}
						<Glyph
							icon={item.icon}
							position={new UDim2(0, 6, 0, 4)}
							size={new UDim2(0, SIDE_TAB_HEIGHT - 8, 0, SIDE_TAB_HEIGHT - 8)}
							textSize={22}
							zIndex={2}
						/>
						<textlabel
							BackgroundTransparency={1}
							Position={new UDim2(0, SIDE_TAB_HEIGHT + 2, 0, 0)}
							Size={new UDim2(1, -(SIDE_TAB_HEIGHT + 6), 1, 0)}
							Font={FONTS.display}
							Text={item.label}
							TextColor3={COLORS.white}
							TextSize={TEXT_SIZES.small + 2}
							TextXAlignment={Enum.TextXAlignment.Left}
							TextTruncate={Enum.TextTruncate.AtEnd}
							ZIndex={2}
						>
							<uistroke Color={COLORS.outline} Thickness={1.5} />
						</textlabel>
					</textbutton>
				);
			})}
		</frame>
	);
}

/** The category column on the left and the content on the right, side by side. */
export function SideLayout(props: React.PropsWithChildren<{ tabs: React.Element; order?: number; height: number }>) {
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(1, 0, 0, props.height)} LayoutOrder={props.order ?? 0}>
			<uilistlayout
				FillDirection={Enum.FillDirection.Horizontal}
				Padding={new UDim(0, 10)}
				SortOrder={Enum.SortOrder.LayoutOrder}
			/>
			<frame BackgroundTransparency={1} Size={new UDim2(0, SIDE_TABS_WIDTH, 1, 0)} LayoutOrder={1}>
				{props.tabs}
			</frame>
			<frame BackgroundTransparency={1} Size={new UDim2(1, -(SIDE_TABS_WIDTH + 10), 1, 0)} LayoutOrder={2}>
				<uilistlayout Padding={new UDim(0, 6)} SortOrder={Enum.SortOrder.LayoutOrder} />
				{props.children}
			</frame>
		</frame>
	);
}

export interface ItemSlotProps {
	readonly icon: string;
	readonly ramp?: Ramp;
	/** Shown in the bottom-right corner when more than 1. */
	readonly count?: number;
	readonly selected?: boolean;
	readonly equipped?: boolean;
	readonly onClick?: () => void;
	readonly order?: number;
	readonly art?: React.Element;
}

/** One square of the inventory grid; the grid's UIGridLayout gives the size. An empty slot: no icon, no click. */
export function ItemSlot(props: ItemSlotProps) {
	const [scale, scaleMotion] = useMotion(1);
	const selected = props.selected === true;
	return (
		<textbutton
			AutoButtonColor={false}
			BackgroundColor3={COLORS.well}
			BorderSizePixel={0}
			Text=""
			LayoutOrder={props.order ?? 0}
			Event={{
				Activated: () => props.onClick?.(),
				MouseEnter: () => scaleMotion.spring(1.05, SPRINGS.bouncy),
				MouseLeave: () => scaleMotion.spring(1, SPRINGS.bouncy),
			}}
		>
			<uiscale Scale={scale} />
			<uicorner CornerRadius={RADIUS.medium} />
			<uistroke
				Color={selected ? COLORS.gold : COLORS.rowLine}
				Thickness={selected ? 3 : STROKE.thick}
				ApplyStrokeMode={Enum.ApplyStrokeMode.Border}
			/>
			{props.icon !== "" && (
				<ArtTile
					icon={props.icon}
					ramp={props.ramp}
					art={props.art}
					position={new UDim2(0, 4, 0, 4)}
					size={new UDim2(1, -8, 1, -8)}
					zIndex={2}
				/>
			)}
			{props.count !== undefined && props.count > 1 && (
				<textlabel
					AnchorPoint={new Vector2(1, 1)}
					BackgroundTransparency={1}
					Position={new UDim2(1, -6, 1, -3)}
					Size={new UDim2(1, -8, 0, 20)}
					Font={FONTS.number}
					Text={tostring(props.count)}
					TextColor3={COLORS.white}
					TextSize={18}
					TextXAlignment={Enum.TextXAlignment.Right}
					ZIndex={5}
				>
					<uistroke Color={COLORS.outline} Thickness={2} />
				</textlabel>
			)}
			{props.equipped === true && (
				<textlabel
					BackgroundColor3={COLORS.success}
					Position={new UDim2(0, 4, 0, 4)}
					Size={new UDim2(0, 20, 0, 20)}
					Font={FONTS.display}
					Text="✓"
					TextColor3={COLORS.white}
					TextSize={15}
					ZIndex={5}
				>
					<uicorner CornerRadius={RADIUS.round} />
					<uistroke Color={COLORS.outline} Thickness={1.5} ApplyStrokeMode={Enum.ApplyStrokeMode.Border} />
				</textlabel>
			)}
		</textbutton>
	);
}

/** A grid of square slots that grows downward; `cell` is the side of a slot. */
export function SlotGrid(props: React.PropsWithChildren<{ cell: number; order?: number }>) {
	return (
		<frame
			BackgroundTransparency={1}
			Size={new UDim2(1, 0, 0, 0)}
			AutomaticSize={Enum.AutomaticSize.Y}
			LayoutOrder={props.order ?? 0}
		>
			<uigridlayout
				CellSize={new UDim2(0, props.cell, 0, props.cell)}
				CellPadding={new UDim2(0, 8, 0, 8)}
				SortOrder={Enum.SortOrder.LayoutOrder}
			/>
			<uipadding PaddingTop={new UDim(0, 4)} PaddingLeft={new UDim(0, 4)} PaddingBottom={new UDim(0, 4)} />
			{props.children}
		</frame>
	);
}

export interface RowCardProps {
	readonly icon: string;
	readonly ramp?: Ramp;
	readonly art?: React.Element;
	readonly title: string;
	readonly subtitle?: string;
	/** A bar under the texts; share 0..1 and the text on it ("672 / 1,000"). */
	readonly progress?: { readonly share: number; readonly text: string };
	/** The reward box left of the button: a picture and an amount ("x500"). */
	readonly reward?: { readonly icon: string; readonly text: string };
	/** The button on the right. */
	readonly action?: React.Element;
	readonly actionWidth?: number;
	/** Outline colour, e.g. gold when the reward is ready. */
	readonly accent?: Color3;
	readonly order?: number;
}

export const ROW_CARD_HEIGHT = 84;
const ROW_ART = 64;
const REWARD_BOX = 60;

/** The mockup's quest row: picture, title, a line of text, a progress bar, the reward and a button. */
export function RowCard(props: RowCardProps) {
	const actionWidth = props.action !== undefined ? (props.actionWidth ?? 116) : 0;
	const rewardWidth = props.reward !== undefined ? REWARD_BOX + 8 : 0;
	const right = actionWidth + rewardWidth + 12;
	const textLeft = ROW_ART + 22;
	const share = props.progress !== undefined ? math.clamp(props.progress.share, 0, 1) : 0;
	return (
		<frame
			BackgroundColor3={COLORS.well}
			BorderSizePixel={0}
			Size={new UDim2(1, 0, 0, ROW_CARD_HEIGHT)}
			LayoutOrder={props.order ?? 0}
		>
			<uicorner CornerRadius={RADIUS.large} />
			<uistroke
				Color={props.accent ?? COLORS.rowLine}
				Thickness={props.accent !== undefined ? 2.5 : STROKE.thick}
			/>
			<ArtTile
				icon={props.icon}
				ramp={props.ramp}
				art={props.art}
				anchor={new Vector2(0, 0.5)}
				position={new UDim2(0, 10, 0.5, 0)}
				size={new UDim2(0, ROW_ART, 0, ROW_ART)}
				zIndex={2}
			/>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, textLeft, 0, props.subtitle !== undefined ? 8 : 14)}
				Size={new UDim2(1, -(textLeft + right), 0, 22)}
				Font={FONTS.display}
				Text={props.title}
				TextColor3={COLORS.white}
				TextSize={TEXT_SIZES.body}
				TextXAlignment={Enum.TextXAlignment.Left}
				TextTruncate={Enum.TextTruncate.AtEnd}
				ZIndex={2}
			>
				<uistroke Color={COLORS.outline} Thickness={2} />
			</textlabel>
			{props.subtitle !== undefined && (
				<textlabel
					BackgroundTransparency={1}
					Position={new UDim2(0, textLeft, 0, 31)}
					Size={new UDim2(1, -(textLeft + right), 0, 18)}
					Font={FONTS.body}
					Text={props.subtitle}
					TextColor3={COLORS.textMuted}
					TextSize={TEXT_SIZES.small}
					TextXAlignment={Enum.TextXAlignment.Left}
					TextTruncate={Enum.TextTruncate.AtEnd}
					ZIndex={2}
				/>
			)}
			{props.progress !== undefined && (
				<frame
					BackgroundColor3={COLORS.black}
					BackgroundTransparency={0.35}
					BorderSizePixel={0}
					Position={new UDim2(0, textLeft, 1, -26)}
					Size={new UDim2(1, -(textLeft + right), 0, 16)}
					ZIndex={2}
				>
					<uicorner CornerRadius={RADIUS.round} />
					<uistroke Color={COLORS.rowLine} Thickness={1.5} />
					<frame
						BackgroundColor3={COLORS.white}
						BorderSizePixel={0}
						Size={new UDim2(share, 0, 1, 0)}
						Visible={share > 0}
						ZIndex={2}
					>
						<uicorner CornerRadius={RADIUS.round} />
						<uigradient
							Rotation={90}
							Color={rampSequence(share >= 1 ? BUTTON_RAMPS.primary : BUTTON_RAMPS.crystal)}
						/>
					</frame>
					<textlabel
						BackgroundTransparency={1}
						Size={UDim2.fromScale(1, 1)}
						Font={FONTS.display}
						Text={props.progress.text}
						TextColor3={COLORS.white}
						TextSize={13}
						ZIndex={3}
					>
						<uistroke Color={COLORS.outline} Thickness={1.5} />
					</textlabel>
				</frame>
			)}
			{props.reward !== undefined && (
				<frame
					AnchorPoint={new Vector2(1, 0.5)}
					BackgroundColor3={COLORS.black}
					BackgroundTransparency={0.4}
					Position={new UDim2(1, -(actionWidth + 18), 0.5, 0)}
					Size={new UDim2(0, REWARD_BOX, 0, REWARD_BOX)}
					ZIndex={2}
				>
					<uicorner CornerRadius={RADIUS.medium} />
					<uistroke Color={COLORS.rowLine} Thickness={1.5} />
					<Glyph
						icon={props.reward.icon}
						position={new UDim2(0.15, 0, 0, 2)}
						size={new UDim2(0.7, 0, 0.62, 0)}
						textSize={26}
						zIndex={3}
					/>
					<textlabel
						BackgroundTransparency={1}
						Position={new UDim2(0, 2, 1, -20)}
						Size={new UDim2(1, -4, 0, 18)}
						Font={FONTS.display}
						Text={props.reward.text}
						TextColor3={COLORS.white}
						TextScaled={true}
						ZIndex={3}
					>
						<uitextsizeconstraint MaxTextSize={14} MinTextSize={9} />
						<uistroke Color={COLORS.outline} Thickness={1.5} />
					</textlabel>
				</frame>
			)}
			{props.action !== undefined && (
				<frame
					AnchorPoint={new Vector2(1, 0.5)}
					BackgroundTransparency={1}
					Position={new UDim2(1, -10, 0.5, 0)}
					Size={new UDim2(0, actionWidth, 0, 50)}
					ZIndex={3}
				>
					{props.action}
				</frame>
			)}
		</frame>
	);
}
