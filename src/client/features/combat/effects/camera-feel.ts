// Short camera and screen flourishes for a fight: a field of view punch and the white flash of an enemy that was hit.
// Visual only, and every one of them is skipped when the player chose fewer effects.
import { Debris, TweenService, Workspace } from "@rbxts/services";
import { MAX_FLASH, MAX_FOV } from "shared/config/animation/combat-fx";
import { isLessEffects } from "client/features/settings";

let baseFov: number | undefined;
let returning: Tween | undefined;

/** Widens the field of view by `degrees` at once and eases it back, so a blow seems to push the screen outward. */
export function punchFov(degrees: number, seconds: number): void {
	const camera = Workspace.CurrentCamera;
	if (camera === undefined || isLessEffects() || !(degrees > 0) || !(seconds > 0)) {
		return;
	}
	// The resting value is remembered from before the first punch, so overlapping punches never drift it.
	if (baseFov === undefined || returning === undefined) {
		baseFov = camera.FieldOfView;
	}
	returning?.Cancel();
	const base = baseFov;
	camera.FieldOfView = base + math.min(degrees, MAX_FOV);
	const tween = TweenService.Create(camera, new TweenInfo(seconds, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
		FieldOfView: base,
	});
	returning = tween;
	tween.Completed.Once(() => {
		if (returning === tween) {
			returning = undefined;
			baseFov = undefined;
		}
	});
	tween.Play();
}

const ENEMIES_FOLDER = "ArenaEnemies";
const FLASH_NAME = "HitFlash";
/** An enemy counts as the one hit when its middle is this close to where the blow landed. */
const FLASH_REACH = 9;
/** Highlights are limited by the engine; a few at a time is plenty and cheap. */
const MAX_FLASHES = 6;

/** Makes the enemies standing at the given points glow white for a moment. */
export function flashEnemies(
	points: ReadonlyArray<Vector3>,
	seconds: number,
	color: Color3 = Color3.fromRGB(255, 255, 255),
): void {
	const folder = Workspace.FindFirstChild(ENEMIES_FOLDER);
	if (folder === undefined || isLessEffects() || !(seconds > 0)) {
		return;
	}
	const length = math.min(seconds, MAX_FLASH);
	const done = new Set<Instance>();
	for (const point of points) {
		if (done.size() >= MAX_FLASHES) {
			break;
		}
		for (const child of folder.GetChildren()) {
			if (
				!child.IsA("Model") ||
				done.has(child) ||
				child.GetPivot().Position.sub(point).Magnitude > FLASH_REACH
			) {
				continue;
			}
			done.add(child);
			let light = child.FindFirstChild(FLASH_NAME);
			if (light === undefined || !light.IsA("Highlight")) {
				const created = new Instance("Highlight");
				created.Name = FLASH_NAME;
				created.FillColor = Color3.fromRGB(255, 255, 255);
				created.OutlineTransparency = 1;
				created.DepthMode = Enum.HighlightDepthMode.Occluded;
				created.Parent = child;
				light = created;
			}
			const highlight = light as Highlight;
			highlight.FillColor = color;
			highlight.FillTransparency = 0.25;
			TweenService.Create(highlight, new TweenInfo(length, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
				FillTransparency: 1,
			}).Play();
			// The highlight is kept for the next blow only while the enemy lives; it goes away with the model.
			Debris.AddItem(highlight, length + 0.5);
			break;
		}
	}
}
