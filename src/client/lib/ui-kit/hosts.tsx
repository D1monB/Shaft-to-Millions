// Screen-level hosts: the single open panel and the toast stack.
import { useMotion } from "@rbxts/pretty-react-hooks";
import React, { useEffect } from "@rbxts/react";
import { UserInputService } from "@rbxts/services";
import { StringKey } from "shared/config/i18n";
import { ART } from "shared/config/ui/icons";
import { NotifyKind } from "shared/lib/remote-names";
import { t } from "../i18n";
import { Glyph } from "./glyph";
import { AMETHYST, Diamond, GlassLayers, ORNATE } from "./ornate";
import { closePanel, useOpenPanel } from "../panels";
import { ToastEntry, toastText, useToasts } from "../toasts";
import { Panel } from "./panel";
import { COLORS, FONTS, RADIUS, SPRINGS, STROKE, TEXT_SIZES } from "./theme";

export function PanelHost() {
	const spec = useOpenPanel();
	if (spec === undefined) {
		return undefined;
	}
	if (spec.ownWindow === true) {
		return (
			<frame key={spec.key} BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} ZIndex={10}>
				{spec.render()}
			</frame>
		);
	}
	// The key remounts the panel (and replays its pop-in) when a different panel opens.
	return (
		<Panel
			key={spec.key}
			title={spec.title}
			icon={spec.icon}
			accent={spec.accent}
			footer={spec.footer?.()}
			onClose={closePanel}
		>
			{spec.render()}
		</Panel>
	);
}

const TOAST_COLORS: { [K in NotifyKind]: Color3 } = {
	info: COLORS.glow,
	success: COLORS.success,
	error: COLORS.danger,
};

const TOAST_ICONS: { [K in NotifyKind]: string } = { info: "🔔", success: ART.rewards, error: "⚠️" };

const TOAST_TITLES: { [K in NotifyKind]: StringKey } = {
	info: "toast.info",
	success: "toast.success",
	error: "toast.error",
};

/** Width of a message, and how far from the top the stack starts (under the small tiles and a phone's guide card). */
const TOAST_WIDTH = 290;
const TOAST_TOP = 192;
/** In a fight the lower right belongs to the skill buttons, so messages start at the very top. */
const FIGHT_TOAST_TOP = 8;
/** A phone shows only the newest messages: a tall stack would hide the buttons on the right. */
const PHONE_TOASTS = 2;
/** The socket the icon glows in, and where the text starts after the divider. */
const SOCKET = 46;
const TEXT_LEFT = SOCKET + 24;
/**
 * The card has a fixed height: its glass layers fill it by scale, which an automatic size cannot measure. A message
 * longer than about two lines gets the tall card, and the text shrinks to fit if it is longer still.
 */
const TOAST_HEIGHT = 64;
const TOAST_TALL = 82;
const TWO_LINES = 54;

function Toast(props: { entry: ToastEntry; order: number }) {
	// Pops in with a small spring. A slide moved the card outside its wrapper, so the next one was drawn over it.
	const [pop, popMotion] = useMotion(0.85);
	useEffect(() => {
		popMotion.spring(1, SPRINGS.bouncy);
	}, [popMotion]);
	const accent = TOAST_COLORS[props.entry.kind];
	const message = toastText(props.entry);
	const [length] = utf8.len(message);
	const height = typeIs(length, "number") && length > TWO_LINES ? TOAST_TALL : TOAST_HEIGHT;
	const socketTop = (height - SOCKET) / 2;
	return (
		<frame BackgroundTransparency={1} Size={new UDim2(1, 0, 0, height)} LayoutOrder={props.order}>
			<uiscale Scale={pop} />
			{/* The halo in the kind's colour: success, error and info are told apart at a glance. */}
			<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)}>
				<uicorner CornerRadius={RADIUS.xlarge} />
				<uistroke Color={accent} Thickness={5} Transparency={0.7} />
			</frame>
			<GlassLayers
				tone={props.entry.kind === "success" ? "gold" : "violet"}
				top={AMETHYST.cellTop}
				bottom={AMETHYST.boardBottom}
				lift={3}
			/>
			<frame
				BackgroundColor3={AMETHYST.shade}
				BackgroundTransparency={0.3}
				BorderSizePixel={0}
				Position={new UDim2(0, 9, 0, socketTop)}
				Size={new UDim2(0, SOCKET, 0, SOCKET)}
				ZIndex={1}
			>
				<uicorner CornerRadius={RADIUS.large} />
				<uistroke Color={accent} Thickness={STROKE.thick} />
			</frame>
			<frame
				BackgroundColor3={accent}
				BackgroundTransparency={0.75}
				BorderSizePixel={0}
				Position={new UDim2(0, 14, 0, socketTop + 5)}
				Size={new UDim2(0, SOCKET - 10, 0, SOCKET - 10)}
				ZIndex={1}
			>
				<uicorner CornerRadius={RADIUS.round} />
			</frame>
			<Glyph
				icon={TOAST_ICONS[props.entry.kind]}
				position={new UDim2(0, 11, 0, socketTop + 2)}
				size={new UDim2(0, SOCKET - 4, 0, SOCKET - 4)}
				textSize={28}
				zIndex={2}
			/>
			{/* A thin line between the icon and the words. */}
			<frame
				BackgroundColor3={accent}
				BackgroundTransparency={0.35}
				BorderSizePixel={0}
				Position={new UDim2(0, SOCKET + 16, 0, 12)}
				Size={new UDim2(0, 2, 1, -24)}
				ZIndex={2}
			/>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, TEXT_LEFT, 0, 7)}
				Size={new UDim2(1, -(TEXT_LEFT + 18), 0, 18)}
				Font={FONTS.display}
				Text={t(TOAST_TITLES[props.entry.kind])}
				TextColor3={props.entry.kind === "success" ? ORNATE.gold : accent.Lerp(COLORS.white, 0.35)}
				TextSize={TEXT_SIZES.body - 1}
				TextXAlignment={Enum.TextXAlignment.Left}
				ZIndex={2}
			>
				<uistroke Color={COLORS.outline} Thickness={1.5} />
			</textlabel>
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, TEXT_LEFT, 0, 25)}
				Size={new UDim2(1, -(TEXT_LEFT + 18), 1, -31)}
				Font={FONTS.body}
				Text={message}
				TextColor3={ORNATE.text}
				TextScaled={true}
				TextWrapped={true}
				TextXAlignment={Enum.TextXAlignment.Left}
				ZIndex={2}
			>
				<uitextsizeconstraint MaxTextSize={TEXT_SIZES.small + 1} MinTextSize={11} />
			</textlabel>
			<Diamond x={TOAST_WIDTH - 2} y={height / 2} size={12} />
		</frame>
	);
}

export function ToastHost(props: { fighting?: boolean }) {
	const all = useToasts();
	const phone = UserInputService.PreferredInput === Enum.PreferredInput.Touch;
	const toasts = phone ? all.filter((_, index) => index >= all.size() - PHONE_TOASTS) : all;
	return (
		<frame
			AnchorPoint={new Vector2(1, 0)}
			Position={new UDim2(1, -18, 0, props.fighting === true ? FIGHT_TOAST_TOP : TOAST_TOP)}
			Size={new UDim2(0, TOAST_WIDTH, 0, 0)}
			AutomaticSize={Enum.AutomaticSize.Y}
			BackgroundTransparency={1}
			ZIndex={20}
		>
			<uilistlayout Padding={new UDim(0, 9)} SortOrder={Enum.SortOrder.LayoutOrder} />
			{toasts.map((entry) => (
				<Toast key={`toast_${entry.id}`} entry={entry} order={entry.id} />
			))}
		</frame>
	);
}
