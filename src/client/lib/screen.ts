// What the screen is like, for layouts that differ on a phone, and how tall Roblox's own top bar is.
import { useEffect, useState } from "@rbxts/react";
import { GuiService, UserInputService, Workspace } from "@rbxts/services";

/** A screen lower than this is laid out like a phone (a phone held sideways is about 320 to 480 high). */
const COMPACT_HEIGHT = 500;
/**
 * The room between the top right group and the screen edges, in UI units. A phone draws the UI at about 0.7x and a
 * computer at 1x to 1.4x, so both come out at about 12 to 17 real pixels.
 */
export function hudEdge(compact: boolean): number {
	return compact ? 18 : 12;
}

/** How far the compact hotbar reaches from the bottom edge, in UI units: what stands above it starts here. */
export const HOTBAR_COMPACT_TOP = 82;

/** The room above the top right group and the guide card, in UI units: a little more than at the sides. */
export function hudTop(compact: boolean): number {
	return compact ? 22 : 18;
}

/** The height of Roblox's top bar, used until the client reports the real one. */
const DEFAULT_TOPBAR = 58;

/**
 * True for a phone-sized or touch-first screen. The height counts too, in case a small screen does not report touch as
 * the preferred input (an emulator driven by a mouse). PreferredInput follows the device in use; TouchEnabled only says
 * a touch screen exists (a touch laptop has one too).
 */
function isCompactScreen(): boolean {
	const height = Workspace.CurrentCamera?.ViewportSize.Y ?? math.huge;
	return UserInputService.PreferredInput === Enum.PreferredInput.Touch || height < COMPACT_HEIGHT;
}

/** The height of Roblox's top bar in screen pixels. Its buttons sit on the left. */
function topbarHeight(): number {
	const height = GuiService.TopbarInset.Height;
	return height > 0 ? height : DEFAULT_TOPBAR;
}

/** A value read from the screen, read again when the screen, the input device or the top bar changes. */
function useScreenValue<T>(read: () => T): T {
	const [value, setValue] = useState(read);
	useEffect(() => {
		const update = () => setValue(() => read());
		const connections = [
			UserInputService.GetPropertyChangedSignal("PreferredInput").Connect(update),
			GuiService.GetPropertyChangedSignal("TopbarInset").Connect(update),
		];
		const camera = Workspace.CurrentCamera;
		if (camera !== undefined) {
			connections.push(camera.GetPropertyChangedSignal("ViewportSize").Connect(update));
		}
		update();
		return () => connections.forEach((connection) => connection.Disconnect());
	}, [read]);
	return value;
}

export function useCompactScreen(): boolean {
	return useScreenValue(isCompactScreen);
}

export function useTopbarHeight(): number {
	return useScreenValue(topbarHeight);
}
