// Gives the character our walk / run (everywhere) and idle (arena only) animations, and puts the standard ones back
// where a set has none.
// Roblox's own `Animate` script keeps the animations of each state in a container (a StringValue named "idle", "walk",
// ...); it reloads a state when children of its container are added or removed, so we replace the Animation children.
// Nothing here touches movement or the server: the speed of the character is unchanged, only how it looks.
import { Players, RunService } from "@rbxts/services";
import {
	ANIMATE_CONTAINER,
	COMBAT_LOCOMOTION,
	LOCOMOTION_STATES,
	WALK_ANIMATION_MAX_SPEED,
	WORLD_LOCOMOTION,
} from "shared/config/animation/locomotion";
import { capPlaybackSpeed } from "shared/features/combat";

const player = Players.LocalPlayer;

let inFight = false;
/** The standard Animation children of a container, kept while ours are in place, so they can be put back. */
const originals = new Map<Instance, Instance[]>();

function animationsOf(container: Instance): Instance[] {
	return container.GetChildren().filter((child) => child.IsA("Animation"));
}

function applyTo(character: Model): void {
	const animate = character.FindFirstChild("Animate");
	if (animate === undefined) {
		return;
	}
	for (const state of LOCOMOTION_STATES) {
		const container = animate.FindFirstChild(ANIMATE_CONTAINER[state]);
		if (container === undefined) {
			continue;
		}
		const wanted = inFight ? COMBAT_LOCOMOTION[state] : WORLD_LOCOMOTION[state];
		const saved = originals.get(container);
		if (wanted !== "") {
			const current = animationsOf(container);
			const name = current[0]?.Name ?? "Animation1";
			if (saved === undefined) {
				originals.set(
					container,
					current.map((animation) => animation.Clone()),
				);
			}
			current.forEach((animation) => animation.Destroy());
			const replacement = new Instance("Animation");
			replacement.Name = name;
			replacement.AnimationId = wanted;
			replacement.Parent = container;
		} else if (saved !== undefined) {
			animationsOf(container).forEach((animation) => animation.Destroy());
			saved.forEach((animation) => (animation.Parent = container));
			originals.delete(container);
		}
	}
}

function whenReady(character: Model): void {
	task.spawn(() => {
		// `Animate` is added a moment after the character appears.
		if (character.WaitForChild("Animate", 10) !== undefined && character.Parent !== undefined) {
			applyTo(character);
		}
	});
}

/** Switches the arena animations on or off. Safe to call at any time; a character without `Animate` is left alone. */
export function setFightLocomotion(on: boolean): void {
	if (inFight === on) {
		return;
	}
	inFight = on;
	const character = player.Character;
	if (character !== undefined) {
		applyTo(character);
	}
}

/** Keeps the walk and run clips from playing faster than WALK_ANIMATION_MAX_SPEED, whatever the character's speed. */
function capWalkAnimation(): void {
	const animator = player.Character?.FindFirstChildOfClass("Humanoid")?.FindFirstChildOfClass("Animator");
	if (animator === undefined) {
		return;
	}
	for (const track of animator.GetPlayingAnimationTracks()) {
		const container = track.Animation?.Parent?.Name;
		if (container !== ANIMATE_CONTAINER.walk && container !== ANIMATE_CONTAINER.run) {
			continue;
		}
		const capped = capPlaybackSpeed(track.Speed, WALK_ANIMATION_MAX_SPEED);
		if (capped !== track.Speed) {
			track.AdjustSpeed(capped);
		}
	}
}

/** Applies the set to every new character (a new one starts with the standard animations), and to the current one. */
export function startFightLocomotion(): void {
	// pcall: a failure in a visual must never stop the game loop (CLAUDE.md pitfalls).
	RunService.PreSimulation.Connect(() => pcall(capWalkAnimation));
	player.CharacterAdded.Connect((character) => {
		originals.clear();
		whenReady(character);
	});
	if (player.Character !== undefined) {
		whenReady(player.Character);
	}
}
