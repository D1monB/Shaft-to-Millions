// health feature (client): our own health bar above the hotbar instead of Roblox's small default one
// (decisions 067, 071). Public API of this feature. Other code imports only from this file.
import { StarterGui } from "@rbxts/services";
import { watchHealth } from "./health-bar";

export { HealthBar, useHealth } from "./health-bar";

export function startHealthController(): void {
	watchHealth();
	pcall(() => StarterGui.SetCoreGuiEnabled(Enum.CoreGuiType.Health, false));
}
