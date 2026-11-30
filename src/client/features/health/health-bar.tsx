// The health bar above the hotbar (redesigned, decision 071): a heart, a bar that turns from green to red, a pale
// "ghost" that drains slowly after a hit so the damage is seen, a red flash on damage and a pulse when low.
import { useMotion } from "@rbxts/pretty-react-hooks";
import React, { useEffect, useRef, useState } from "@rbxts/react";
import { Players } from "@rbxts/services";
import { Store, useStore } from "client/lib/store";
import { COLORS, FONTS, RADIUS, STROKE } from "client/lib/ui-kit";

interface Health {
	readonly now: number;
	readonly max: number;
}

const healthStore = new Store<Health>({ now: 100, max: 100 });

function watch(character: Model): void {
	task.spawn(() => {
		const humanoid = character.WaitForChild("Humanoid", 10);
		if (humanoid === undefined || !humanoid.IsA("Humanoid")) {
			return;
		}
		const read = () =>
			healthStore.set({ now: math.max(0, math.ceil(humanoid.Health)), max: math.max(1, humanoid.MaxHealth) });
		humanoid.HealthChanged.Connect(read);
		read();
	});
}

export function useHealth(): Health {
	return useStore(healthStore);
}

export function watchHealth(): void {
	const player = Players.LocalPlayer;
	player.CharacterAdded.Connect(watch);
	if (player.Character !== undefined) {
		watch(player.Character);
	}
}

const GREEN = Color3.fromRGB(74, 222, 110);
const YELLOW = Color3.fromRGB(250, 200, 60);
const RED = Color3.fromRGB(239, 68, 68);

/** Green when healthy, yellow around half, red when low. */
function colorFor(ratio: number): Color3 {
	return ratio > 0.5 ? YELLOW.Lerp(GREEN, (ratio - 0.5) * 2) : RED.Lerp(YELLOW, math.max(ratio, 0) * 2);
}

/** Pixels from the bottom edge: just above the pickaxe tray. */
const BOTTOM = 128;
const LOW = 0.3;

export function HealthBar() {
	const health = useStore(healthStore);
	const ratio = math.clamp(health.now / health.max, 0, 1);
	const [fill, fillMotion] = useMotion(ratio);
	const [ghost, ghostMotion] = useMotion(ratio);
	const [flash, flashMotion] = useMotion(1);
	const [pulse, setPulse] = useState(false);
	const last = useRef(ratio);
	useEffect(() => {
		fillMotion.spring(ratio, { tension: 300, friction: 30 });
		// The ghost follows slowly, so the lost part stays visible for a moment.
		ghostMotion.spring(ratio, { tension: 50, friction: 18 });
		if (ratio < last.current) {
			flashMotion.immediate(0.35);
			flashMotion.spring(1, { tension: 120, friction: 20 });
		}
		last.current = ratio;
	}, [ratio, fillMotion, ghostMotion, flashMotion]);
	const low = ratio <= LOW;
	useEffect(() => {
		if (!low) {
			setPulse(false);
			return;
		}
		let running = true;
		task.spawn(() => {
			while (running) {
				setPulse((on) => !on);
				task.wait(0.45);
			}
		});
		return () => {
			running = false;
		};
	}, [low]);
	return (
		<frame
			AnchorPoint={new Vector2(0.5, 1)}
			Position={new UDim2(0.5, 0, 1, -BOTTOM)}
			Size={new UDim2(0, 260, 0, 26)}
			BackgroundColor3={Color3.fromRGB(20, 14, 18)}
		>
			<uicorner CornerRadius={RADIUS.round} />
			<uistroke Color={pulse ? RED : COLORS.outline} Thickness={pulse ? 3 : STROKE.thick} />
			<frame
				Position={new UDim2(0, 3, 0, 3)}
				Size={new UDim2(1, -6, 1, -6)}
				BackgroundTransparency={1}
				ClipsDescendants={true}
			>
				<frame
					BackgroundColor3={Color3.fromRGB(255, 236, 200)}
					BorderSizePixel={0}
					Size={ghost.map((value) => new UDim2(math.clamp(value, 0, 1), 0, 1, 0))}
				>
					<uicorner CornerRadius={RADIUS.round} />
				</frame>
				<frame
					BackgroundColor3={colorFor(ratio)}
					BorderSizePixel={0}
					Size={fill.map((value) => new UDim2(math.clamp(value, 0, 1), 0, 1, 0))}
					ZIndex={2}
				>
					<uicorner CornerRadius={RADIUS.round} />
					<uigradient
						Rotation={90}
						Color={new ColorSequence(Color3.fromRGB(255, 255, 255), Color3.fromRGB(180, 180, 180))}
					/>
				</frame>
				<frame
					BackgroundColor3={RED}
					BackgroundTransparency={flash}
					BorderSizePixel={0}
					Size={UDim2.fromScale(1, 1)}
					ZIndex={3}
				>
					<uicorner CornerRadius={RADIUS.round} />
				</frame>
			</frame>
			<textlabel
				AnchorPoint={new Vector2(0.5, 0.5)}
				Position={new UDim2(0, 4, 0.5, 0)}
				Size={new UDim2(0, 40, 0, 40)}
				BackgroundTransparency={1}
				Text="❤️"
				TextSize={pulse ? 34 : 28}
				ZIndex={5}
			/>
			<textlabel
				BackgroundTransparency={1}
				Size={UDim2.fromScale(1, 1)}
				Font={FONTS.display}
				Text={`${health.now} / ${math.ceil(health.max)}`}
				TextSize={16}
				TextColor3={COLORS.white}
				ZIndex={4}
			>
				<uistroke Color={COLORS.outline} Thickness={2} />
			</textlabel>
		</frame>
	);
}
