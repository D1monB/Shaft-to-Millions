import React from "@rbxts/react";
import { UI_FRAMES, UiFrameName } from "shared/config/ui/ui-frames";

/** The painted frame with this name, filling its parent, or undefined while no picture is set (draw it from code). */
export function frameArt(name: UiFrameName | undefined, zIndex = 0, height?: number): React.Element | undefined {
	const art = name === undefined ? undefined : UI_FRAMES[name];
	if (art === undefined || art.image === "") {
		return undefined;
	}
	const [width, pictureHeight] = art.size;
	const [x, y] = art.border;
	// A picture with ends only, shown at a known height: its ends keep their proportions.
	const ends = x > 0 && y === 0;
	const scale = ends && height !== undefined ? height / pictureHeight : art.scale;
	// Roblox cut the bottom off a slice whose middle reached the picture's edges. So the top and bottom halves are
	// kept as corners and only the two rows between them stretch.
	const sliceY = ends ? math.floor(pictureHeight / 2) - 1 : y;
	return (
		<imagelabel
			BackgroundTransparency={1}
			Image={art.image}
			Size={UDim2.fromScale(1, 1)}
			ScaleType={x === 0 && y === 0 ? Enum.ScaleType.Stretch : Enum.ScaleType.Slice}
			SliceCenter={new Rect(x, sliceY, width - x, pictureHeight - sliceY)}
			SliceScale={scale}
			ZIndex={zIndex}
		/>
	);
}
