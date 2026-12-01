// Screen-level hosts: the single open panel and the toast stack.
import { useMotion } from "@rbxts/pretty-react-hooks";
import React, { useEffect } from "@rbxts/react";
import { UserInputService } from "@rbxts/services";
import { StringKey } from "shared/config/i18n";
import { ART } from "shared/config/icons";
import { NotifyKind } from "shared/lib/remote-names";
import { t } from "../i18n";
import { Glyph } from "./glyph";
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
/** A phone shows only the newest messages: a tall stack would hide the buttons on the right. */
const PHONE_TOASTS = 2;
const TOAST_ART = 38;

function Toast(props: { entry: ToastEntry; order: number }) {
	// Pops in with a small spring. A slide moved the card outside its wrapper, so the next one was drawn over it.
	const [pop, popMotion] = useMotion(0.85);
	useEffect(() => {
		popMotion.spring(1, SPRINGS.bouncy);
	}, [popMotion]);
	const accent = TOAST_COLORS[props.entry.kind];
	return (
		<frame
			BackgroundColor3={COLORS.woodDark}
			BackgroundTransparency={0.05}
			BorderSizePixel={0}
			Size={new UDim2(1, 0, 0, 0)}
			AutomaticSize={Enum.AutomaticSize.Y}
			LayoutOrder={props.order}
		>
			<uiscale Scale={pop} />
			<uicorner CornerRadius={RADIUS.large} />
			<uistroke Color={accent} Thickness={STROKE.thick} />
			<uipadding
				PaddingTop={new UDim(0, 7)}
				PaddingBottom={new UDim(0, 8)}
				PaddingLeft={new UDim(0, 8)}
				PaddingRight={new UDim(0, 10)}
			/>
			<Glyph icon={TOAST_ICONS[props.entry.kind]} size={new UDim2(0, TOAST_ART, 0, TOAST_ART)} textSize={26} />
			<frame
				BackgroundTransparency={1}
				Position={new UDim2(0, TOAST_ART + 8, 0, 0)}
				Size={new UDim2(1, -(TOAST_ART + 8), 0, 0)}
				AutomaticSize={Enum.AutomaticSize.Y}
			>
				<uilistlayout SortOrder={Enum.SortOrder.LayoutOrder} />
				<textlabel
					BackgroundTransparency={1}
					Size={new UDim2(1, 0, 0, 18)}
					Font={FONTS.display}
					Text={t(TOAST_TITLES[props.entry.kind])}
					TextColor3={accent.Lerp(COLORS.white, 0.35)}
					TextSize={TEXT_SIZES.body - 1}
					TextXAlignment={Enum.TextXAlignment.Left}
					LayoutOrder={1}
				>
					<uistroke Color={COLORS.outline} Thickness={1.5} />
				</textlabel>
				<textlabel
					BackgroundTransparency={1}
					Size={new UDim2(1, 0, 0, 0)}
					AutomaticSize={Enum.AutomaticSize.Y}
					Font={FONTS.body}
					Text={toastText(props.entry)}
					TextColor3={COLORS.text}
					TextSize={TEXT_SIZES.small + 1}
					TextWrapped={true}
					TextXAlignment={Enum.TextXAlignment.Left}
					LayoutOrder={2}
				/>
			</frame>
		</frame>
	);
}

export function ToastHost() {
	const all = useToasts();
	const phone = UserInputService.PreferredInput === Enum.PreferredInput.Touch;
	const toasts = phone ? all.filter((_, index) => index >= all.size() - PHONE_TOASTS) : all;
	return (
		<frame
			AnchorPoint={new Vector2(1, 0)}
			Position={new UDim2(1, -18, 0, TOAST_TOP)}
			Size={new UDim2(0, TOAST_WIDTH, 0, 0)}
			AutomaticSize={Enum.AutomaticSize.Y}
			BackgroundTransparency={1}
			ZIndex={20}
		>
			<uilistlayout Padding={new UDim(0, 6)} SortOrder={Enum.SortOrder.LayoutOrder} />
			{toasts.map((entry) => (
				<Toast key={`toast_${entry.id}`} entry={entry} order={entry.id} />
			))}
		</frame>
	);
}
