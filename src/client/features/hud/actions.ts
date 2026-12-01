// What the fixed buttons of the main screen do. The HUD draws them; each feature says what happens, so the HUD never
// imports a panel. A button whose feature set nothing is hidden.
import { PlayerView } from "shared/features/profile";

export type HudAction =
	| "shop"
	| "quests"
	| "inventory"
	| "money"
	| "crystals"
	| "friends"
	| "gift"
	| "profile"
	| "factory"
	| "arena"
	| "armory";

const actions = new Map<HudAction, () => void>();
const conditions = new Map<HudAction, () => boolean>();
const badges = new Map<HudAction, (view: PlayerView) => boolean>();

/** With `visible`, the button shows only while it returns true; call refreshHud when that changes. */
export function setHudAction(name: HudAction, run: () => void, visible?: () => boolean): void {
	actions.set(name, run);
	if (visible !== undefined) {
		conditions.set(name, visible);
	}
}

export function hudAction(name: HudAction): (() => void) | undefined {
	return (conditions.get(name)?.() ?? true) ? actions.get(name) : undefined;
}

export function runHudAction(name: HudAction): void {
	actions.get(name)?.();
}

/** A red "!" on the button while `ready` says there is something to take. */
export function setHudBadge(name: HudAction, ready: (view: PlayerView) => boolean): void {
	badges.set(name, ready);
}

export function hasHudBadge(name: HudAction, view: PlayerView): boolean {
	return badges.get(name)?.(view) ?? false;
}
