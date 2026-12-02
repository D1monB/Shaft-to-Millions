// The map's "Codes" button sat on top of our hotbar. It is hidden on this client and offered in the menu instead,
// opening the map's own window: its checks and rewards stay the map author's.
import { Players } from "@rbxts/services";
import { MAP_PROMO } from "shared/config/world/map-contract";

/** Seconds to wait for the map's script to build its interface. */
const WAIT_SECONDS = 15;

let mapWindow: GuiObject | undefined;

export function hasMapCodes(): boolean {
	return mapWindow !== undefined && mapWindow.Parent !== undefined;
}

export function openMapCodes(): void {
	if (mapWindow !== undefined) {
		mapWindow.Visible = true;
	}
}

/** Finds the map's interface, if this place has one; `onFound` lets the menu show its entry. */
export function adoptMapCodes(onFound: () => void): void {
	task.spawn(() => {
		const gui = Players.LocalPlayer.WaitForChild("PlayerGui").WaitForChild(MAP_PROMO.gui, WAIT_SECONDS);
		const button = gui?.WaitForChild(MAP_PROMO.button, WAIT_SECONDS);
		const panel = gui?.WaitForChild(MAP_PROMO.window, WAIT_SECONDS);
		if (button?.IsA("GuiObject") === true && panel?.IsA("GuiObject") === true) {
			button.Visible = false;
			mapWindow = panel;
			onFound();
		}
	});
}
