// Saves the switches of the game menu: sound (decision 053) and fewer effects. The client applies them itself; the server only stores the
// choice, so it follows the player to every server.
import { SET_LESS_EFFECTS_REMOTE, SET_SOUND_REMOTE } from "shared/features/settings";
import { RateLimiter } from "shared/lib/rate-limiter";
import { getProfileData, markDirty } from "server/features/profile";
import { logAbuse, onClientRequest } from "server/lib/remotes";

function saveSwitch(remote: string, key: "soundOn" | "lessEffects") {
	return (player: Player, args: Array<unknown>) => {
		const [on] = args;
		if (args.size() !== 1 || !typeIs(on, "boolean")) {
			logAbuse(player, `${remote}: bad arguments`);
			return;
		}
		const data = getProfileData(player);
		if (data === undefined || data[key] === on) {
			return;
		}
		data[key] = on;
		markDirty(player);
	};
}

export function startSettingsService(): void {
	onClientRequest(SET_SOUND_REMOTE, new RateLimiter(4, 2), saveSwitch(SET_SOUND_REMOTE, "soundOn"));
	const effects = saveSwitch(SET_LESS_EFFECTS_REMOTE, "lessEffects");
	onClientRequest(SET_LESS_EFFECTS_REMOTE, new RateLimiter(4, 2), effects);
}
