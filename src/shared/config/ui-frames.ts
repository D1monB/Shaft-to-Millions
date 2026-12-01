// Painted frames for the UI (docs/briefs/ui-art.md, part A). While an id is empty the frame is built from code; fill
// the Image ID ("rbxassetid://123") and every surface that uses this name shows the picture, stretched by 9-slice.

import { UI_ART } from "./ui-art";

export type UiFrameName =
	| "window_frame"
	| "panel_frame"
	| "title_plate"
	| "slot_frame"
	| "slot_frame_gold"
	| "row_frame"
	| "pill_frame"
	| "nav_tile"
	| "btn_gold"
	| "btn_green"
	| "btn_purple"
	| "btn_red"
	| "btn_cyan"
	| "btn_dark"
	| "btn_claimed"
	| "btn_tab_active"
	| "btn_tab_idle"
	| "btn_square"
	| "btn_square_active";

export interface UiFrame {
	readonly image: string;
	/** The source picture's size in pixels. */
	readonly size: readonly [number, number];
	/** The corner that must not stretch, in source pixels: left-right and top-bottom. */
	readonly border: readonly [number, number];
	/** Source pixels to UI units: the pictures are drawn larger than they are shown. */
	readonly scale: number;
}

// The painted ones come from assets/ui-meshy (scripts/process-ui-art.mjs); sizes are those of the uploaded files.
export const UI_FRAMES: { readonly [K in UiFrameName]: UiFrame } = {
	window_frame: { image: UI_ART.window_frame, size: [1024, 1024], border: [136, 136], scale: 0.5 },
	panel_frame: { image: UI_ART.panel_frame, size: [512, 512], border: [64, 64], scale: 0.5 },
	// With no border the whole picture stretches: the plate and the slots have gems in the middle of their edges,
	// which slicing would squeeze, so they are shown in their own proportions.
	title_plate: { image: UI_ART.title_plate, size: [1024, 184], border: [0, 0], scale: 1 },
	slot_frame: { image: UI_ART.slot_frame, size: [256, 256], border: [0, 0], scale: 1 },
	slot_frame_gold: { image: UI_ART.slot_frame_gold, size: [256, 256], border: [0, 0], scale: 1 },
	// Buttons and tabs: only the middle stretches sideways, the ends are scaled to the button's height.
	btn_gold: { image: UI_ART.btn_gold, size: [625, 128], border: [64, 0], scale: 1 },
	btn_green: { image: UI_ART.btn_green, size: [682, 128], border: [64, 0], scale: 1 },
	btn_purple: { image: UI_ART.btn_purple, size: [643, 128], border: [64, 0], scale: 1 },
	btn_red: { image: UI_ART.btn_red, size: [773, 128], border: [64, 0], scale: 1 },
	btn_cyan: { image: UI_ART.btn_cyan, size: [665, 128], border: [64, 0], scale: 1 },
	btn_dark: { image: UI_ART.btn_dark, size: [646, 128], border: [64, 0], scale: 1 },
	btn_claimed: { image: UI_ART.btn_claimed, size: [677, 128], border: [64, 0], scale: 1 },
	btn_tab_active: { image: UI_ART.btn_tab_active, size: [280, 128], border: [64, 0], scale: 1 },
	btn_tab_idle: { image: UI_ART.btn_tab_idle, size: [257, 128], border: [64, 0], scale: 1 },
	btn_square: { image: UI_ART.btn_square, size: [256, 256], border: [0, 0], scale: 1 },
	btn_square_active: { image: UI_ART.btn_square_active, size: [256, 256], border: [0, 0], scale: 1 },
	row_frame: { image: UI_ART.row_frame, size: [768, 86], border: [48, 30], scale: 0.6 },
	nav_tile: { image: UI_ART.nav_tile, size: [320, 220], border: [40, 40], scale: 0.3 },
	pill_frame: { image: "", size: [512, 128], border: [64, 63], scale: 0.35 },
};
