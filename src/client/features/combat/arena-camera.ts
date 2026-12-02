// In the arena the camera stays closer, so the fighter's arms, weapons and the roll can be seen (from the usual far
// follow distance the body hid the arms). Only the allowed zoom range of the player is narrowed; the player can still
// turn the camera and the previous range comes back the moment the fight is left. Visual only.
import { Players } from "@rbxts/services";

const player = Players.LocalPlayer;

/** How close and how far the camera may be in the arena (studs from the character). */
const ARENA_MIN_ZOOM = 9;
const ARENA_MAX_ZOOM = 15;

let saved: { readonly min: number; readonly max: number } | undefined;

export function setArenaCamera(inArena: boolean): void {
	if (inArena) {
		if (saved === undefined) {
			saved = { min: player.CameraMinZoomDistance, max: player.CameraMaxZoomDistance };
		}
		// Raise the minimum first, so the max never sits below the min for a moment.
		player.CameraMaxZoomDistance = ARENA_MAX_ZOOM;
		player.CameraMinZoomDistance = math.min(ARENA_MIN_ZOOM, ARENA_MAX_ZOOM);
	} else if (saved !== undefined) {
		player.CameraMinZoomDistance = saved.min;
		player.CameraMaxZoomDistance = saved.max;
		saved = undefined;
	}
}
