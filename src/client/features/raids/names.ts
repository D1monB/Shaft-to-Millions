import { Players } from "@rbxts/services";

/** The display name of a player on this server; "?" for one who has left. */
export function nameOf(userId: number): string {
	return Players.GetPlayerByUserId(userId)?.DisplayName ?? "?";
}
