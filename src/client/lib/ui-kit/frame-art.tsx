import React from "@rbxts/react";
import { UI_FRAMES, UiFrameName } from "shared/config/ui-frames";

/** The painted frame with this name, filling its parent, or undefined while no picture is set (draw it from code). */
export function frameArt(name: UiFrameName | undefined, zIndex = 0): React.Element | undefined {
	const art = name === undefined ? undefined : UI_FRAMES[name];
	if (art === undefined || art.image === "") {
		return undefined;
	}
	const [width, height] = art.size;
	const [x, y] = art.border;
	return (
		<imagelabel
			BackgroundTransparency={1}
			Image={art.image}
			Size={UDim2.fromScale(1, 1)}
			ScaleType={Enum.ScaleType.Slice}
			SliceCenter={new Rect(x, y, width - x, height - y)}
			SliceScale={art.scale}
			ZIndex={zIndex}
		/>
	);
}
