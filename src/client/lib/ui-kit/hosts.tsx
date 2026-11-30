// Screen-level hosts: the single open panel and the toast stack.
import { useMotion } from "@rbxts/pretty-react-hooks";
import React, { useEffect } from "@rbxts/react";
import { UserInputService } from "@rbxts/services";
import { NotifyKind } from "shared/lib/remote-names";
import { closePanel, useOpenPanel } from "../panels";
import { ToastEntry, toastText, useToasts } from "../toasts";
import { Panel } from "./panel";
import { COLORS, FONTS, RADIUS, SPRINGS, STROKE, TEXT_SIZES } from "./theme";

export function PanelHost() {
	const spec = useOpenPanel();
	if (spec === undefined) {
		return undefined;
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

/** Width of a message, and how far from the top the stack starts (under the goal and the small tiles). */
const TOAST_WIDTH = 280;
const TOAST_TOP = 138;
/** A phone shows only the newest messages: a tall stack would hide the buttons on the right. */
const PHONE_TOASTS = 2;

function Toast(props: { entry: ToastEntry; order: number }) {
	// Fades in instead of sliding: a slide moved the label outside its wrapper, so the wrapper was shorter than the
	// toast for a moment and the next toast was drawn over it (the stack looked overlapped).
	const [fade, fadeMotion] = useMotion(1);
	useEffect(() => {
		fadeMotion.spring(0, SPRINGS.bouncy);
	}, [fadeMotion]);
	const accent = TOAST_COLORS[props.entry.kind];
	return (
		<frame
			BackgroundTransparency={1}
			Size={new UDim2(1, 0, 0, 0)}
			AutomaticSize={Enum.AutomaticSize.Y}
			LayoutOrder={props.order}
		>
			<textlabel
				Size={new UDim2(1, 0, 0, 0)}
				AutomaticSize={Enum.AutomaticSize.Y}
				BackgroundTransparency={fade.map((value) => 0.08 + value * 0.92)}
				TextTransparency={fade}
				BackgroundColor3={COLORS.woodDark}
				Font={FONTS.display}
				Text={toastText(props.entry)}
				TextSize={TEXT_SIZES.body - 1}
				TextColor3={COLORS.text}
				TextWrapped={true}
				TextXAlignment={Enum.TextXAlignment.Left}
			>
				<uicorner CornerRadius={RADIUS.medium} />
				<uistroke
					Color={accent}
					Thickness={STROKE.thick}
					Transparency={fade}
					ApplyStrokeMode={Enum.ApplyStrokeMode.Border}
				/>
				<uipadding
					PaddingTop={new UDim(0, 9)}
					PaddingBottom={new UDim(0, 9)}
					PaddingLeft={new UDim(0, 20)}
					PaddingRight={new UDim(0, 12)}
				/>
			</textlabel>
			{/* A bar in the colour of the news, like the reward slabs in the concept art. */}
			<frame
				Position={new UDim2(0, 7, 0, 8)}
				Size={new UDim2(0, 5, 1, -16)}
				BackgroundColor3={accent}
				BackgroundTransparency={fade}
				BorderSizePixel={0}
				ZIndex={2}
			>
				<uicorner CornerRadius={RADIUS.round} />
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
