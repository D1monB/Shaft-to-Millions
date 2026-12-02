import { useMotion } from "@rbxts/pretty-react-hooks";
import React from "@rbxts/react";

/** The handlers a hover-and-press animation needs, to spread into a button's `Event`. */
export interface HoverEvents {
	readonly MouseEnter: () => void;
	readonly MouseLeave: () => void;
	readonly MouseButton1Down: () => void;
	readonly MouseButton1Up: () => void;
}

const HOVER = 1.05;
const PRESS = 0.95;
const SPRING = { tension: 400, friction: 20 };

/**
 * One feel for every clickable thing: it grows a little under the cursor and dips when pressed. Put the returned scale
 * in a `<uiscale>` inside the button and spread the events into its `Event`. A button that cannot be used right now
 * (`enabled` false) stays still, so the player sees it is not live.
 */
export function useHoverScale(enabled = true, hover = HOVER, press = PRESS): [React.Binding<number>, HoverEvents] {
	const [scale, motion] = useMotion(1);
	const events: HoverEvents = {
		MouseEnter: () => motion.spring(enabled ? hover : 1, SPRING),
		MouseLeave: () => motion.spring(1, SPRING),
		MouseButton1Down: () => motion.spring(enabled ? press : 1, SPRING),
		MouseButton1Up: () => motion.spring(enabled ? hover : 1, SPRING),
	};
	return [scale, events];
}
