// What dropping a dragged thing does in the inventory. Pure, so it can be tested. It only picks which of the existing
// requests to send: the server still checks every one.

export type LoadoutSlotId =
	"helmet" | "chest" | "legs" | "boots" | "pickaxe" | "weapon" | "bag" | "speedAura" | "pickaxeAura";

export interface DragSource {
	/** Where the thing is worn; undefined for things with no slot on the character. */
	readonly slot?: LoadoutSlotId;
	readonly worn: boolean;
	/** Shop gear and the weapon are only swapped: one is always worn. */
	readonly removable: boolean;
	/** True when it was picked up from a slot of the character, not from the backpack. */
	readonly fromLoadout: boolean;
}

export type DropTarget =
	{ readonly kind: "slot"; readonly slot: LoadoutSlotId } | { readonly kind: "backpack" } | { readonly kind: "none" };

export type DropOutcome = "equip" | "unequip" | "wrong-slot" | "cannot-remove" | "nothing";

export function resolveDrop(source: DragSource, target: DropTarget): DropOutcome {
	if (target.kind === "slot") {
		if (source.slot !== target.slot) {
			return "wrong-slot";
		}
		return source.worn ? "nothing" : "equip";
	}
	if (target.kind === "backpack" && source.fromLoadout && source.worn) {
		return source.removable ? "unequip" : "cannot-remove";
	}
	return "nothing";
}

export interface Rect {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

export function isInside(rect: Rect, x: number, y: number): boolean {
	return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
}
