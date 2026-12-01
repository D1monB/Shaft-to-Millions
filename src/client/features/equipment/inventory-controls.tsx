// The buttons of the backpack column: the category tabs on top, and sell, equip best and equip / unequip below.
import React, { useEffect, useState } from "@rbxts/react";
import { EQUIP_BEST_REMOTE } from "shared/features/equipment";
import { formatMoney } from "shared/lib/format";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { AMETHYST, COLORS, FONTS, GlassLayers, ORNATE, OrnateTone, RADIUS } from "client/lib/ui-kit";
import type { Entry } from "./inventory-entries";

/** Seconds the sell button waits for the second tap. */
const CONFIRM_SECONDS = 3;
const BUTTON_HEIGHT = 56;

function rgb(r: number, g: number, b: number): Color3 {
	return Color3.fromRGB(r, g, b);
}

interface Look {
	readonly top: Color3;
	readonly bottom: Color3;
	readonly tone: OrnateTone;
	readonly rim: number;
	readonly text: Color3;
}

const PLAIN: Look = {
	top: AMETHYST.buttonTop,
	bottom: AMETHYST.buttonBottom,
	tone: "violet",
	rim: 0.3,
	text: ORNATE.text,
};
const CHOSEN_TAB: Look = {
	top: rgb(206, 162, 86),
	bottom: rgb(104, 72, 34),
	tone: "gold",
	rim: 0,
	text: COLORS.white,
};
const PRIMARY: Look = {
	top: AMETHYST.actionTop,
	bottom: AMETHYST.actionBottom,
	tone: "violet",
	rim: 0,
	text: COLORS.white,
};
const DANGER: Look = { top: rgb(236, 74, 100), bottom: rgb(142, 18, 50), tone: "violet", rim: 0.3, text: COLORS.white };
const OFF: Look = {
	top: AMETHYST.offTop,
	bottom: AMETHYST.offBottom,
	tone: "violet",
	rim: 0.6,
	text: rgb(180, 164, 196),
};

function GlassButton(props: {
	x: number;
	y: number;
	width: number;
	height: number;
	look: Look;
	text?: string;
	textSize: number;
	disabled?: boolean;
	onClick: () => void;
	children?: React.Element;
}) {
	return (
		<textbutton
			AutoButtonColor={false}
			Active={props.disabled !== true}
			BackgroundTransparency={1}
			Position={new UDim2(0, props.x, 0, props.y)}
			Size={new UDim2(0, props.width, 0, props.height)}
			Text=""
			ZIndex={4}
			Event={{
				Activated: () => {
					if (props.disabled !== true) {
						props.onClick();
					}
				},
			}}
		>
			<GlassLayers
				radius={RADIUS.xlarge}
				tone={props.look.tone}
				top={props.look.top}
				bottom={props.look.bottom}
				rim={props.look.rim}
				transparency={0}
			/>
			{props.children}
			{props.text !== undefined && (
				<textlabel
					BackgroundTransparency={1}
					Position={new UDim2(0, 8, 0, 9)}
					Size={new UDim2(1, -16, 1, -18)}
					Font={FONTS.display}
					Text={props.text}
					TextColor3={props.look.text}
					TextScaled={true}
					ZIndex={3}
				>
					<uitextsizeconstraint MaxTextSize={props.textSize} MinTextSize={10} />
					<uistroke Color={COLORS.outline} Thickness={1.6} />
				</textlabel>
			)}
		</textbutton>
	);
}

export function TabButton(props: {
	label: string;
	chosen: boolean;
	x: number;
	y: number;
	width: number;
	onClick: () => void;
}) {
	return (
		<GlassButton
			x={props.x}
			y={props.y}
			width={props.width}
			height={52}
			look={props.chosen ? CHOSEN_TAB : PLAIN}
			text={props.label}
			textSize={21}
			onClick={props.onClick}
		/>
	);
}

/** A bin drawn from bars: a lid, its handle and the can with two ribs. */
function TrashIcon(props: { faded: boolean }) {
	const bar = (key: string, x: number, y: number, width: number, height: number, color: Color3) => (
		<frame
			key={key}
			Position={new UDim2(0, x + 2, 0, y + 3)}
			Size={new UDim2(0, width, 0, height)}
			BackgroundColor3={color}
			BackgroundTransparency={props.faded ? 0.45 : 0}
			BorderSizePixel={0}
			ZIndex={3}
		>
			<uicorner CornerRadius={new UDim(0, 2)} />
		</frame>
	);
	const light = rgb(230, 230, 255);
	const dark = AMETHYST.buttonBottom;
	return (
		<>
			{bar("handle", 20, 9, 12, 5, light)}
			{bar("lid", 12, 13, 28, 5, light)}
			{bar("can", 15, 20, 22, 21, light)}
			{bar("rib1", 20, 24, 3, 13, dark)}
			{bar("rib2", 29, 24, 3, 13, dark)}
		</>
	);
}

/**
 * Sell, equip best and equip / unequip. Selling cannot be undone, so the bin asks for a second tap and shows the
 * price first.
 */
export function Footer(props: {
	entry?: Entry;
	effects: boolean;
	canEquipBest: boolean;
	left: number;
	right: number;
	y: number;
}) {
	const entry = props.entry;
	const sale = entry?.sale;
	const key = sale !== undefined ? entry?.key : undefined;
	const use = entry?.use;
	const [armed, setArmed] = useState<string | undefined>(undefined);
	const confirming = armed !== undefined && armed === key;
	useEffect(() => {
		if (armed === undefined) {
			return;
		}
		const timer = task.delay(CONFIRM_SECONDS, () => setArmed(undefined));
		return () => {
			pcall(() => task.cancel(timer));
		};
	}, [armed]);
	const sellWidth = confirming ? 150 : 56;
	return (
		<>
			<GlassButton
				x={props.left}
				y={props.y}
				width={sellWidth}
				height={BUTTON_HEIGHT}
				look={confirming ? DANGER : PLAIN}
				text={confirming && sale !== undefined ? `${formatMoney(sale.price)} ?` : undefined}
				textSize={23}
				disabled={sale === undefined}
				onClick={() => {
					if (sale === undefined) {
						return;
					}
					if (confirming) {
						setArmed(undefined);
						sale.run();
					} else {
						setArmed(key);
					}
				}}
			>
				{confirming ? undefined : <TrashIcon faded={sale === undefined} />}
			</GlassButton>
			{/* "Equip best" picks among chest items only, so it belongs to that tab. */}
			{props.effects && (
				<GlassButton
					x={props.left + sellWidth + 8}
					y={props.y}
					width={confirming ? 130 : 170}
					height={BUTTON_HEIGHT}
					look={props.canEquipBest ? PLAIN : OFF}
					text={t("equip.best")}
					textSize={19}
					disabled={!props.canEquipBest}
					onClick={() => sendToServer(EQUIP_BEST_REMOTE)}
				/>
			)}
			<GlassButton
				x={props.right - 206}
				y={props.y}
				width={206}
				height={BUTTON_HEIGHT}
				look={use !== undefined ? PRIMARY : OFF}
				// Gear and weapons are never taken off: the worn one only says so.
				text={
					use !== undefined ? t(use.label) : t(entry?.equipped === true ? "inventory.worn" : "common.equip")
				}
				textSize={29}
				disabled={use === undefined}
				onClick={() => use?.run()}
			/>
		</>
	);
}
