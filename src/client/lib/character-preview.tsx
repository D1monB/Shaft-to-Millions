// The player's own character in a ViewportFrame, standing on a pedestal. A copy of the looks only: nothing in it
// runs, and it never touches the real character.
import React, { useEffect, useRef, useState } from "@rbxts/react";
import { Players, UserInputService } from "@rbxts/services";

/** Time for the server to change what the character holds or wears before it is copied again. */
const SETTLE_SECONDS = 0.6;
/** Radians the character turns for each pixel dragged: a swipe across the preview is about half a turn. */
const TURN_PER_PIXEL = 0.012;

/** What the camera circles around. */
interface Stage {
	readonly camera: Camera;
	readonly centre: Vector3;
	/** The flat direction the character faces. */
	readonly facing: Vector3;
	readonly distance: number;
	readonly lift: number;
}

function aim(stage: Stage, turn: number): void {
	const direction = CFrame.Angles(0, turn, 0).VectorToWorldSpace(stage.facing);
	const eye = stage.centre.add(direction.mul(stage.distance)).add(new Vector3(0, stage.lift, 0));
	stage.camera.CFrame = CFrame.lookAt(eye, stage.centre);
}

/**
 * Dragging across the preview turns the character all the way round. The camera circles it, so nothing is rebuilt;
 * the angle is kept when the character is copied again.
 */
function useTurning() {
	const stage = useRef<Stage>();
	const turn = useRef(0);
	const stop = useRef<() => void>();
	useEffect(() => () => stop.current?.(), []);
	const press = (input: InputObject) => {
		const touch = input.UserInputType === Enum.UserInputType.Touch;
		if (!touch && input.UserInputType !== Enum.UserInputType.MouseButton1) {
			return;
		}
		stop.current?.();
		let last = input.Position.X;
		const moved = UserInputService.InputChanged.Connect((changed) => {
			if (touch ? changed !== input : changed.UserInputType !== Enum.UserInputType.MouseMovement) {
				return;
			}
			// Dragging to the right brings the character's left side round, as if it were pushed.
			turn.current -= (changed.Position.X - last) * TURN_PER_PIXEL;
			last = changed.Position.X;
			if (stage.current !== undefined) {
				aim(stage.current, turn.current);
			}
		});
		const ended = UserInputService.InputEnded.Connect((over) => {
			if (touch ? over === input : over.UserInputType === Enum.UserInputType.MouseButton1) {
				stop.current?.();
			}
		});
		stop.current = () => {
			moved.Disconnect();
			ended.Disconnect();
			stop.current = undefined;
		};
	};
	return { stage, turn, press };
}

const PEDESTAL_RADIUS = 2.3;
const RUNES = 14;

/** A round stone with a glowing ring and rune marks, its top at `top`. It is built from parts: no assets needed. */
function buildPedestal(top: Vector3): Model {
	const pedestal = new Instance("Model");
	const disc = (radius: number, height: number, below: number, color: Color3, material: Enum.Material) => {
		const part = new Instance("Part");
		part.Shape = Enum.PartType.Cylinder;
		part.Size = new Vector3(height, radius * 2, radius * 2);
		// A cylinder's round faces look along X, so it is stood up.
		part.CFrame = new CFrame(top.sub(new Vector3(0, below + height / 2, 0))).mul(CFrame.Angles(0, 0, math.pi / 2));
		part.Color = color;
		part.Material = material;
		part.Anchored = true;
		part.Parent = pedestal;
	};
	const stone = Color3.fromRGB(56, 46, 74);
	const light = Color3.fromRGB(104, 132, 236);
	disc(PEDESTAL_RADIUS, 0.22, 0, Color3.fromRGB(86, 72, 108), Enum.Material.Slate);
	// Rune marks lying on the top, pointing outwards.
	for (let index = 0; index < RUNES; index++) {
		const mark = new Instance("Part");
		mark.Size = new Vector3(index % 2 === 0 ? 0.12 : 0.28, 0.03, index % 2 === 0 ? 0.42 : 0.12);
		mark.CFrame = new CFrame(top.add(new Vector3(0, 0.005, 0)))
			.mul(CFrame.Angles(0, (index / RUNES) * math.pi * 2, 0))
			.mul(new CFrame(0, 0, PEDESTAL_RADIUS - 0.45));
		mark.Color = light;
		mark.Material = Enum.Material.SmoothPlastic;
		mark.Anchored = true;
		mark.Parent = pedestal;
	}
	disc(PEDESTAL_RADIUS + 0.06, 0.07, 0.22, light, Enum.Material.SmoothPlastic);
	disc(PEDESTAL_RADIUS + 0.25, 0.55, 0.3, stone, Enum.Material.Slate);
	disc(PEDESTAL_RADIUS + 0.31, 0.07, 0.85, light, Enum.Material.SmoothPlastic);
	for (let index = 0; index < RUNES; index++) {
		const angle = (index / RUNES) * math.pi * 2;
		const rune = new Instance("Part");
		rune.Size = new Vector3(0.14, index % 2 === 0 ? 0.3 : 0.2, 0.06);
		rune.CFrame = new CFrame(top.sub(new Vector3(0, 0.57, 0)))
			.mul(CFrame.Angles(0, angle, 0))
			.mul(new CFrame(0, 0, PEDESTAL_RADIUS + 0.25))
			.mul(CFrame.Angles(0, 0, index % 3 === 0 ? 0.5 : 0));
		rune.Color = light;
		rune.Material = Enum.Material.SmoothPlastic;
		rune.Anchored = true;
		rune.Parent = pedestal;
	}
	return pedestal;
}

function copyOfCharacter(): Model | undefined {
	const character = Players.LocalPlayer.Character;
	if (character === undefined) {
		return undefined;
	}
	const archivable = character.Archivable;
	character.Archivable = true;
	const copy = character.Clone();
	character.Archivable = archivable;
	for (const child of copy.GetDescendants()) {
		if (child.IsA("LuaSourceContainer") || child.IsA("Sound") || child.IsA("LayerCollector")) {
			child.Destroy();
		}
	}
	return copy;
}

export interface CharacterPreviewProps {
	/** Changes when what the character shows changes, so the copy is made again. */
	readonly signature: string;
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
	/** How far from each side the dragging area starts: the slots at the sides keep their own taps. */
	readonly turnInset: number;
}

/** Counts the player's new bodies, so the copy is made again after a respawn. */
function useRespawns(): number {
	const [count, setCount] = useState(0);
	useEffect(() => {
		let seen = 0;
		const connection = Players.LocalPlayer.CharacterAdded.Connect(() => {
			seen += 1;
			setCount(seen);
		});
		return () => connection.Disconnect();
	}, []);
	return count;
}

export function CharacterPreview(props: CharacterPreviewProps) {
	const frame = useRef<ViewportFrame>();
	const shown = useRef(false);
	const respawns = useRespawns();
	// Two refs and a handler: the refs never change, so listing them below does not redraw anything.
	const { stage, turn, press } = useTurning();
	useEffect(() => {
		const viewport = frame.current;
		if (viewport === undefined) {
			return;
		}
		let alive = true;
		const draw = () => {
			if (!alive) {
				return;
			}
			const model = copyOfCharacter();
			const root = model?.FindFirstChild("HumanoidRootPart");
			if (model === undefined || root === undefined || !root.IsA("BasePart")) {
				model?.Destroy();
				// The body is still being built: try again shortly.
				task.delay(SETTLE_SECONDS, draw);
				return;
			}
			const [box, size] = model.GetBoundingBox();
			const camera = new Instance("Camera");
			camera.FieldOfView = 28;
			const look = root.CFrame.LookVector;
			const shownStage: Stage = {
				camera,
				// Around the character's own axis, and a little lower, so the pedestal is in the picture.
				centre: new Vector3(root.Position.X, box.Position.Y - 0.75, root.Position.Z),
				facing: new Vector3(look.X, 0, look.Z).Unit,
				// The widest side counts too, so a long tool is not cut off while turning.
				// Room for the whole character and the pedestal below, with a little air.
				distance: math.max(size.Y + 2.8, 7) * 2.1,
				// Looking a little from above shows the top of the pedestal.
				lift: size.Y * 0.26,
			};
			stage.current = shownStage;
			aim(shownStage, turn.current);
			// The old copy goes only now, so the picture never blinks. The viewport takes its children with it.
			viewport.ClearAllChildren();
			camera.Parent = viewport;
			viewport.CurrentCamera = camera;
			model.Parent = viewport;
			const feet = box.Position.Y - size.Y / 2;
			buildPedestal(new Vector3(root.Position.X, feet, root.Position.Z)).Parent = viewport;
			shown.current = true;
		};
		// At once when the window opens; a moment later after a change.
		task.delay(shown.current ? SETTLE_SECONDS : 0, draw);
		return () => {
			alive = false;
		};
	}, [props.signature, respawns, stage, turn]);
	return (
		<>
			<viewportframe
				ref={frame}
				BackgroundTransparency={1}
				Position={new UDim2(0, props.x, 0, props.y)}
				Size={new UDim2(0, props.width, 0, props.height)}
				Ambient={Color3.fromRGB(190, 190, 205)}
				LightColor={Color3.fromRGB(255, 255, 255)}
				LightDirection={new Vector3(-0.5, -1, -0.5)}
				ZIndex={4}
			/>
			{/* Takes the drag that turns the character. */}
			<textbutton
				AutoButtonColor={false}
				BackgroundTransparency={1}
				Position={new UDim2(0, props.x + props.turnInset, 0, props.y)}
				Size={new UDim2(0, props.width - props.turnInset * 2, 0, props.height)}
				Text=""
				ZIndex={5}
				Event={{ InputBegan: (_, input) => press(input) }}
			/>
		</>
	);
}
