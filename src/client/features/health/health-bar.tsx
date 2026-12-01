// The health bar above the hotbar (redesigned, decision 071): a heart, a bar that turns from green to red, a pale
// "ghost" that drains slowly after a hit so the damage is seen, a red flash on damage and a pulse when low.
import { useMotion } from "@rbxts/pretty-react-hooks";
import React, { useEffect, useRef, useState } from "@rbxts/react";
import { Players } from "@rbxts/services";
import { Store, useStore } from "client/lib/store";
import { AMETHYST, COLORS, Diamond, FONTS, GlassLayers, RADIUS } from "client/lib/ui-kit";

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
const WIDTH = 260;
const HEIGHT = 26;
const SOCKET = 38;
const TICKS: readonly number[] = [0.2, 0.4, 0.6, 0.8];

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
			Size={new UDim2(0, WIDTH, 0, HEIGHT)}
			BackgroundTransparency={1}
		>
			<GlassLayers
				radius={RADIUS.round}
				tone="gold"
				top={AMETHYST.boardBottom}
				bottom={AMETHYST.panelTop}
				lift={3}
			/>
			{/* Red around the whole bar while health is low. */}
			{pulse && (
				<frame BackgroundTransparency={1} Size={UDim2.fromScale(1, 1)} ZIndex={1}>
					<uicorner CornerRadius={RADIUS.round} />
					<uistroke Color={RED} Thickness={4} />
				</frame>
			)}
			<frame
				Position={new UDim2(0, 4, 0, 4)}
				Size={new UDim2(1, -8, 1, -8)}
				BackgroundTransparency={1}
				ClipsDescendants={true}
				ZIndex={2}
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
						Color={new ColorSequence(Color3.fromRGB(255, 255, 255), Color3.fromRGB(150, 150, 150))}
					/>
				</frame>
				{/* Cuts and a line of light make the fill read as a segmented glass tube. */}
				{TICKS.map((at) => (
					<frame
						key={`tick_${at}`}
						BackgroundColor3={COLORS.black}
						BackgroundTransparency={0.65}
						BorderSizePixel={0}
						Position={UDim2.fromScale(at, 0)}
						Size={new UDim2(0, 2, 1, 0)}
						ZIndex={3}
					/>
				))}
				<frame
					BackgroundColor3={COLORS.white}
					BackgroundTransparency={0.72}
					BorderSizePixel={0}
					Position={new UDim2(0, 6, 0, 2)}
					Size={new UDim2(1, -12, 0, 4)}
					ZIndex={3}
				>
					<uicorner CornerRadius={RADIUS.round} />
				</frame>
				<frame
					BackgroundColor3={RED}
					BackgroundTransparency={flash}
					BorderSizePixel={0}
					Size={UDim2.fromScale(1, 1)}
					ZIndex={4}
				>
					<uicorner CornerRadius={RADIUS.round} />
				</frame>
			</frame>
			<Diamond x={WIDTH} y={HEIGHT / 2} size={13} />
			{/* The socket the heart sits in. */}
			<frame
				AnchorPoint={new Vector2(0.5, 0.5)}
				Position={new UDim2(0, 4, 0.5, 0)}
				Size={new UDim2(0, SOCKET, 0, SOCKET)}
				BackgroundTransparency={1}
				ZIndex={5}
			>
				<GlassLayers radius={RADIUS.round} tone="gold" top={AMETHYST.cellTop} lift={3} thickness={2.5} />
				<textlabel
					BackgroundTransparency={1}
					Size={UDim2.fromScale(1, 1)}
					Text="❤️"
					TextSize={pulse ? 28 : 23}
					ZIndex={2}
				/>
			</frame>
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
