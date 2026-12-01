// Painted frames for the UI (docs/briefs/ui-art.md, part A). While an id is empty the frame is built from code; fill
// the Image ID ("rbxassetid://123") and every surface that uses this name shows the picture, stretched by 9-slice.

export type UiFrameName = "window_frame" | "panel_frame" | "title_plate" | "row_frame" | "pill_frame";

export interface UiFrame {
	readonly image: string;
	/** The source picture's size in pixels. */
	readonly size: readonly [number, number];
	/** The corner that must not stretch, in source pixels: left-right and top-bottom. */
	readonly border: readonly [number, number];
	/** Source pixels to UI units: the pictures are drawn larger than they are shown. */
	readonly scale: number;
}

export const UI_FRAMES: { readonly [K in UiFrameName]: UiFrame } = {
	window_frame: { image: "", size: [1024, 1024], border: [160, 160], scale: 0.35 },
	panel_frame: { image: "", size: [512, 512], border: [64, 64], scale: 0.4 },
	// Three-slice: only the middle stretches sideways, so the height keeps its ornament.
	title_plate: { image: "", size: [1024, 192], border: [180, 95], scale: 0.28 },
	row_frame: { image: "", size: [768, 128], border: [40, 40], scale: 0.5 },
	pill_frame: { image: "", size: [512, 128], border: [64, 63], scale: 0.35 },
};
