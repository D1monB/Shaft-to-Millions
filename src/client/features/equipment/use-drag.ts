// Picking a thing up with the mouse or a finger and carrying it. With a mouse, moving while the button is held picks
// it up. A finger has to rest on it for a moment first, so that a swipe still scrolls the backpack.
import { useEffect, useRef, useState } from "@rbxts/react";
import { UserInputService } from "@rbxts/services";
import type { Entry } from "./inventory-entries";

/** Pixels the pointer moves before a mouse press becomes a drag. */
const MOUSE_SLACK = 8;
/** A finger that moved this far before the hold ran out is scrolling. */
const TOUCH_SLACK = 12;
const HOLD_SECONDS = 0.25;
/** The release of a drag also clicks the button under it: clicks this soon after a drag are ignored. */
const CLICK_GUARD_SECONDS = 0.15;

export interface Carried {
	readonly entry: Entry;
	readonly fromLoadout: boolean;
	/** The pointer, in screen pixels. */
	readonly point: Vector2;
}

export interface Drag {
	readonly carried?: Carried;
	/** Call from InputBegan of a thing that can be carried. */
	readonly press: (entry: Entry, fromLoadout: boolean, input: InputObject) => void;
	/** True right after a drag: the button's click is not a click. */
	readonly justDragged: () => boolean;
}

export function useDrag(onDrop: (carried: Carried) => void): Drag {
	const [carried, setCarried] = useState<Carried | undefined>(undefined);
	const drop = useRef(onDrop);
	drop.current = onDrop;
	const droppedAt = useRef(-1);
	const stop = useRef<() => void>();
	useEffect(() => () => stop.current?.(), []);

	const press = (entry: Entry, fromLoadout: boolean, input: InputObject) => {
		const touch = input.UserInputType === Enum.UserInputType.Touch;
		if (!touch && input.UserInputType !== Enum.UserInputType.MouseButton1) {
			return;
		}
		stop.current?.();
		const start = new Vector2(input.Position.X, input.Position.Y);
		let point = start;
		let active = false;
		let done = false;
		const pickUp = () => {
			active = true;
			setCarried({ entry, fromLoadout, point });
		};
		const moved = UserInputService.InputChanged.Connect((changed) => {
			const mine = touch ? changed === input : changed.UserInputType === Enum.UserInputType.MouseMovement;
			if (!mine) {
				return;
			}
			point = new Vector2(changed.Position.X, changed.Position.Y);
			if (active) {
				setCarried({ entry, fromLoadout, point });
				return;
			}
			const away = point.sub(start).Magnitude;
			if (touch && away > TOUCH_SLACK) {
				finish();
			} else if (!touch && away > MOUSE_SLACK) {
				pickUp();
			}
		});
		const ended = UserInputService.InputEnded.Connect((over) => {
			const mine = touch ? over === input : over.UserInputType === Enum.UserInputType.MouseButton1;
			if (!mine) {
				return;
			}
			if (active) {
				droppedAt.current = os.clock();
				drop.current({ entry, fromLoadout, point });
			}
			finish();
		});
		function finish() {
			if (done) {
				return;
			}
			done = true;
			moved.Disconnect();
			ended.Disconnect();
			stop.current = undefined;
			if (active) {
				setCarried(undefined);
			}
		}
		stop.current = finish;
		if (touch) {
			task.delay(HOLD_SECONDS, () => {
				if (!done && !active) {
					pickUp();
				}
			});
		}
	};

	return {
		carried,
		press,
		justDragged: () => os.clock() - droppedAt.current < CLICK_GUARD_SECONDS,
	};
}
