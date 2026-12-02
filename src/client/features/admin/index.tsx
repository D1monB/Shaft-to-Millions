// admin feature (client): the "Dev" button (only for the owner and developers) and its panel (decision 068).
// Public API of this feature. Other code imports only from this file.
import React from "@rbxts/react";
import { Players } from "@rbxts/services";
import { ADMIN_ROLE_ATTRIBUTE } from "shared/features/admin";
import { refreshHud, registerHudButton } from "client/features/hud";
import { openPanel } from "client/lib/panels";
import { AdminPanel } from "./admin-panel";
import { ownRole } from "./role";

/** Opens the developer panel; the fight screen has its own small button, because the HUD is hidden in the arena. */
export function openAdminPanel(): void {
	openPanel({ key: "admin", title: "Dev", icon: "👑", render: () => <AdminPanel /> });
}

export { ownRole } from "./role";

export function startAdminController(): void {
	registerHudButton("👑", "Dev", openAdminPanel, 901, "slate", () => ownRole() !== undefined);
	Players.LocalPlayer.GetAttributeChangedSignal(ADMIN_ROLE_ATTRIBUTE).Connect(refreshHud);
}
