// Fighting on the player's device: input, the dash, swing animations and what the server says about the arena.
// It only sends intent ("attack", "skill 1", "dodge"); the server decides every hit.
import { Players, RunService, TweenService, UserInputService } from "@rbxts/services";
import { COMBAT_POSES, DASH_POSE, PoseSpec } from "shared/config/animation/combat-poses";
import { swingBeatOf, swingFeel } from "shared/config/animation/class-feel";
import { FEEL, feelOf } from "shared/config/animation/combat-fx";
import { COMBAT_SKILL_CAST } from "shared/config/ui/sounds";
import { COMBAT_ANIMATIONS } from "shared/config/animation/combat-animations";
import { SKILLS, WEAPON_CLASSES, WeaponDef } from "shared/config/combat/weapons";
import {
	ARENA_STATE_REMOTE,
	ARENA_TELEGRAPH_REMOTE,
	ATTACK_REMOTE,
	ArenaView,
	COMBAT_FX_REMOTE,
	CombatFx,
	DODGE_COOLDOWN_SECONDS,
	DODGE_REMOTE,
	DODGE_STUDS,
	OUTSIDE_VIEW,
	SKILL_REMOTE,
	WEAPON_GRIP_NAME,
	bonusesOf,
	equippedWeapon,
} from "shared/features/combat";
import { closePanel } from "client/lib/panels";
import { onServerMessage, onServerUnreliable, sendToServer } from "client/lib/remotes";
import { playSound, playSoundOr } from "client/lib/sounds";
import { Store } from "client/lib/store";
import { getView } from "client/features/profile";
import {
	drawAttack,
	drawWarning,
	drawDodge,
	drawSkillCharge,
	drawSpearSweep,
	drawSpearStroke,
} from "./effects/effects";
import { pulseWeapon } from "client/features/settings";
import { punchFov } from "./effects/camera-feel";
import { setArenaCamera } from "./effects/arena-camera";
import { playRoll, stopRoll } from "./animation/dodge-roll";
import { setFightLocomotion, startFightLocomotion } from "./animation/locomotion";
import { startRunLayer } from "./animation/run-layer";
import { playPose, stopPose } from "./animation/pose-player";
import { COMBO_SCENES, studioScene } from "./animation/studio-scenes";
import { updateSpearGrip } from "./animation/spear-grip";
import { playSpearAnimation, stopSpearAnimation } from "./animation/spear-animator";

const player = Players.LocalPlayer;

export const arenaStore = new Store<ArenaView>(OUTSIDE_VIEW);

/** When a button can be used again (os.clock) and how long its whole wait is, for the HUD. */
export interface Wait {
	readonly until: number;
	readonly total: number;
}

const READY: Wait = { until: 0, total: 1 };
export const skillWaits = [new Store<Wait>(READY), new Store<Wait>(READY)] as const;
export const dodgeWait = new Store<Wait>(READY);

let attackReadyAt = 0;
let holding = false;

export function currentWeapon(): WeaponDef | undefined {
	const view = getView();
	return view === undefined ? undefined : equippedWeapon(view.combat);
}

/** The swing time of the weapon in hand with the haste blessing: how long the player's own swing lasts. */
function ownSwingSeconds(): number | undefined {
	const weapon = currentWeapon();
	return weapon === undefined
		? undefined
		: WEAPON_CLASSES[weapon.class].swingSeconds * (1 - bonusesOf(arenaStore.get().blessings).haste);
}

function body(): { humanoid: Humanoid; root: BasePart; character: Model } | undefined {
	const character = player.Character;
	const humanoid = character?.FindFirstChildOfClass("Humanoid");
	const root = character?.FindFirstChild("HumanoidRootPart");
	if (character === undefined || humanoid === undefined || root === undefined || !root.IsA("BasePart")) {
		return undefined;
	}
	return humanoid.Health > 0 ? { character, humanoid, root } : undefined;
}

// ---------------------------------------------------------------- animation

const tracks = new Map<string, AnimationTrack>();

/** Stops every combat clip at once (leaving the arena, dying), so nothing keeps playing outside the fight. */
function stopCombatAnimations(): void {
	for (const [, track] of tracks) {
		track.Stop(0.1);
	}
}

/** Plays the designer's animation; false when there is none, so the placeholder runs instead. */
function playAnimation(humanoid: Humanoid, id: string, seconds?: number): boolean {
	if (id === "") {
		return false;
	}
	const animator = humanoid.FindFirstChildOfClass("Animator");
	if (animator === undefined) {
		return false;
	}
	let track = tracks.get(id);
	if (track === undefined) {
		const animation = new Instance("Animation");
		animation.AnimationId = id;
		const [ok, loaded] = pcall(() => animator.LoadAnimation(animation));
		if (!ok) {
			return false;
		}
		track = loaded as AnimationTrack;
		// A blow, a skill or a roll plays once; a generated clip may come marked as looping.
		track.Looped = false;
		// Above the arena's walk / run / stand clips (they are Action), so a blow or a roll always wins over them.
		track.Priority = Enum.AnimationPriority.Action2;
		tracks.set(id, track);
	}
	// Fit the clip into `seconds` (a swing must not outlast its own cooldown): faster or slower, but never extreme.
	// The length is 0 until the clip has loaded; then it plays at its own speed.
	const speed =
		seconds !== undefined && seconds > 0 && track.Length > 0 ? math.clamp(track.Length / seconds, 0.7, 2.5) : 1;
	track.Play(0.05, 1, speed);
	return true;
}

const restingGrips = new Map<Weld, CFrame>();

/** The placeholder swing: the weapon sweeps through the fist and comes back. */
function swingWeapon(character: Model, step: number): void {
	for (const descendant of character.GetDescendants()) {
		if (descendant.Name !== WEAPON_GRIP_NAME || !descendant.IsA("Weld")) {
			continue;
		}
		let rest = restingGrips.get(descendant);
		if (rest === undefined) {
			rest = descendant.C0;
			restingGrips.set(descendant, rest);
			descendant.Destroying.Once(() => restingGrips.delete(descendant));
		}
		const home = rest;
		const side = step % 2 === 0 ? -1 : 1;
		descendant.C0 = rest.mul(CFrame.Angles(math.rad(55), 0, math.rad(70 * side)));
		TweenService.Create(descendant, new TweenInfo(0.12, Enum.EasingStyle.Quad), {
			C0: rest.mul(CFrame.Angles(math.rad(-80), 0, math.rad(-60 * side))),
		}).Play();
		task.delay(0.14, () => {
			TweenService.Create(descendant, new TweenInfo(0.14), { C0: home }).Play();
		});
	}
}

// ---------------------------------------------------------------- intents

let comboStep = 0;
let comboUntil = 0;
let comboTake = -1;
let comboClass: WeaponDef["class"] | undefined;
let skillRelease: { look: CombatFx["look"]; at: number; character: Model } | undefined;

export function attack(): void {
	const weapon = currentWeapon();
	const fighter = body();
	const arena = arenaStore.get();
	const now = os.clock();
	if (!arena.inside || weapon === undefined || fighter === undefined || now < attackReadyAt) {
		return;
	}
	const weaponClass = WEAPON_CLASSES[weapon.class];
	const swing = weaponClass.swingSeconds * (1 - bonusesOf(arena.blessings).haste);
	attackReadyAt = now + swing;
	skillRelease = undefined;
	if (comboClass !== weapon.class) {
		comboClass = weapon.class;
		comboStep = 0;
		comboTake = -1;
	}
	comboStep = comboStep > 0 && now <= comboUntil ? (comboStep % weaponClass.combo.size()) + 1 : 1;
	if (comboStep === 1) comboTake += 1;
	comboUntil = now + swing + 1.2;
	const animations = COMBAT_ANIMATIONS[weapon.class].attacks;
	const id = animations.size() > 0 ? animations[(comboStep - 1) % animations.size()] : "";
	// The finisher is given twice the time of a light hit: it is the heavy one, it must not be squeezed into 0.3 s.
	const last = comboStep === weaponClass.combo.size();
	const airborne = fighter.humanoid.FloorMaterial === Enum.Material.Air;
	const fitSeconds = last ? swing * 2 : swing;
	const swingSound = swingFeel(weapon.class, swingBeatOf(comboStep, weaponClass.combo.size()), swing).castSound;
	const playSwing = () => {
		playSound(swingSound);
		if (weapon.class === "spear" && !(last && airborne)) {
			drawSpearStroke(fighter.root.CFrame, last ? "finisher" : "light");
		}
	};
	const pose = COMBAT_POSES[weapon.class]?.attacks[comboStep - 1];
	const takes = COMBO_SCENES[weapon.class];
	const take = takes[comboTake % takes.size()];
	if (weapon.class === "spear") updateSpearGrip(fighter.character);
	const scene = studioScene(weapon.class, last && airborne ? "DropFinisher" : take[comboStep - 1]);
	stopSpearAnimation();
	if (
		weapon.class === "spear" &&
		scene !== undefined &&
		playSpearAnimation(fighter.humanoid, scene, swing, playSwing)
	) {
		stopPose();
	} else if (playAnimation(fighter.humanoid, id, fitSeconds)) {
		stopPose();
		playSwing();
	} else if (scene !== undefined) {
		playPose(fighter.character, scene, swing, playSwing);
	} else if (weapon.class === "spear") {
		stopPose();
		playSwing();
	} else {
		if (pose !== undefined) {
			playPose(fighter.character, pose, swing, pose.trailStart === undefined ? undefined : playSwing);
		} else {
			swingWeapon(fighter.character, comboStep);
		}
		if (pose?.trailStart === undefined) playSwing();
	}
	sendToServer(ATTACK_REMOTE);
}

export function castSkill(slot: 0 | 1): void {
	const weapon = currentWeapon();
	const fighter = body();
	const arena = arenaStore.get();
	const now = os.clock();
	if (!arena.inside || weapon === undefined || fighter === undefined || now < skillWaits[slot].get().until) {
		return;
	}
	const skillId = WEAPON_CLASSES[weapon.class].skills[slot];
	const skill = SKILLS[skillId];
	const total = skill.cooldownSeconds * (1 - bonusesOf(arena.blessings).focus);
	skillWaits[slot].set({ until: now + total, total });
	const animations = COMBAT_ANIMATIONS[weapon.class];
	const castSound = () => {
		playSoundOr(COMBAT_SKILL_CAST[skillId], feelOf(skill.vfx, false).castSound);
		if (skillId === "pierce") drawSpearStroke(fighter.root.CFrame, "pierce");
		if (skillId === "sweep") drawSpearSweep(fighter.root.CFrame, skill.shape.reach);
	};
	const charge = () => {
		pulseWeapon("charge");
		drawSkillCharge(fighter.root.Position, slot);
	};
	if (weapon.class === "spear") updateSpearGrip(fighter.character);
	stopSpearAnimation();
	const animated = playAnimation(fighter.humanoid, slot === 0 ? animations.skill1 : animations.skill2);
	const scene = animated ? undefined : studioScene(weapon.class, slot === 0 ? "SkillQ" : "SkillE");
	skillRelease =
		scene === undefined
			? undefined
			: { look: skill.vfx, at: os.clock() + scene.vfxAt, character: fighter.character };
	if (scene !== undefined) {
		if (weapon.class === "spear" && playSpearAnimation(fighter.humanoid, scene, undefined, castSound, charge)) {
			stopPose();
		} else {
			playPose(fighter.character, scene, undefined, castSound, charge);
		}
	} else {
		if (animated || weapon.class === "spear") {
			stopPose();
		} else {
			const pose: PoseSpec | undefined =
				COMBAT_POSES[weapon.class]?.skills[WEAPON_CLASSES[weapon.class].skills[slot]];
			if (pose !== undefined) {
				playPose(fighter.character, pose);
			} else {
				swingWeapon(fighter.character, 3);
			}
		}
		castSound();
		charge();
	}
	sendToServer(SKILL_REMOTE, slot + 1);
}

/**
 * How long the dodge lasts: the dash and the somersault together. A bit longer than a blink, so the body is seen to
 * roll, but the speed fades out (quick start, soft stop) instead of a hard 55 studs a second that ended in a sudden halt.
 */
const DASH_SECONDS = 0.4;

/** A Dark Souls style roll: one press, a short fast forward somersault toward where you walk. Small enough for the server's movement check. */
export function dodge(): void {
	const fighter = body();
	const now = os.clock();
	if (!arenaStore.get().inside || fighter === undefined || now < dodgeWait.get().until) {
		return;
	}
	dodgeWait.set({ until: now + DODGE_COOLDOWN_SECONDS, total: DODGE_COOLDOWN_SECONDS });
	skillRelease = undefined;
	sendToServer(DODGE_REMOTE);
	playSound(FEEL.dodge.castSound);
	punchFov(FEEL.dodge.fov, FEEL.dodge.fovSeconds);
	const walking = fighter.humanoid.MoveDirection;
	const way = walking.Magnitude > 0.1 ? walking.Unit : fighter.root.CFrame.LookVector;
	// Roll toward the way you move: turn the body first, the somersault then goes "forward" along it.
	const weapon = currentWeapon();
	if (weapon?.class === "spear") updateSpearGrip(fighter.character);
	const backstep = weapon?.class === "spear" && way.Dot(fighter.root.CFrame.LookVector) < -0.5;
	if (!backstep) face(new Vector3(way.X, 0, way.Z));
	const wake = () => drawDodge(fighter.root.Position, new Vector3(way.X, 0, way.Z), weapon?.class, backstep);
	const scene = weapon === undefined ? undefined : studioScene(weapon.class, backstep ? "BackstepCut" : "DashF");
	stopSpearAnimation();
	if (weapon?.class === "spear") {
		if (scene === undefined) {
			stopPose();
			wake();
		} else if (playSpearAnimation(fighter.humanoid, scene, DASH_SECONDS, wake)) {
			stopPose();
		} else {
			playPose(fighter.character, scene, DASH_SECONDS, wake);
		}
	} else if (scene !== undefined) {
		wake();
		playPose(fighter.character, scene, DASH_SECONDS);
	} else if (!playRoll(fighter.character, fighter.humanoid, DASH_SECONDS)) {
		wake();
		playPose(fighter.character, DASH_POSE);
	} else {
		wake();
	}
	// Speed starts at twice the average and fades to zero, so the distance is the same (DODGE_STUDS) and the stop is soft.
	const peak = (2 * DODGE_STUDS) / DASH_SECONDS;
	const connection: RBXScriptConnection = RunService.Heartbeat.Connect(() => {
		const elapsed = os.clock() - now;
		const done = elapsed >= DASH_SECONDS || !fighter.root.IsDescendantOf(game.Workspace);
		const fall = fighter.root.AssemblyLinearVelocity.Y;
		const speed = peak * (1 - math.clamp(elapsed / DASH_SECONDS, 0, 1));
		fighter.root.AssemblyLinearVelocity = done
			? new Vector3(0, fall, 0)
			: new Vector3(way.X * speed, fall, way.Z * speed);
		if (done) {
			connection.Disconnect();
		}
	});
}

/** The finger or button holding the attack: only its own release ends the hold, even outside the button. */
let holdInput: InputObject | undefined;

/** Held attack: keeps swinging at the weapon's own speed until that same input ends. */
export function holdAttack(input: InputObject): void {
	holdInput = input;
	holding = true;
	attack();
}

/** Turns the character toward what it just hit. Only a turn, never a move. */
function face(aim: Vector3): void {
	const fighter = body();
	if (fighter !== undefined) {
		fighter.root.CFrame = CFrame.lookAt(fighter.root.Position, fighter.root.Position.add(aim));
	}
}

const KEYS: ReadonlyArray<readonly [Enum.KeyCode, () => void]> = [
	[Enum.KeyCode.Q, () => castSkill(0)],
	[Enum.KeyCode.E, () => castSkill(1)],
	[Enum.KeyCode.F, dodge],
	[Enum.KeyCode.ButtonX, () => castSkill(0)],
	[Enum.KeyCode.ButtonY, () => castSkill(1)],
	[Enum.KeyCode.ButtonB, dodge],
];

function isAttackInput(input: InputObject): boolean {
	return input.UserInputType === Enum.UserInputType.MouseButton1 || input.KeyCode === Enum.KeyCode.ButtonR2;
}

export function startCombatInput(): void {
	// The arena's walk, run and stand animations are on only while inside (empty ids in config/locomotion.ts = standard).
	arenaStore.subscribe((view) => {
		setFightLocomotion(view.inside);
		setArenaCamera(view.inside);
	});
	startFightLocomotion();
	startRunLayer();
	onServerMessage(ARENA_STATE_REMOTE, (view) => {
		const updated = view as ArenaView;
		if (!updated.inside) {
			updateSpearGrip(undefined);
			holding = false;
			stopPose();
			stopSpearAnimation();
			stopRoll();
			stopCombatAnimations();
			skillRelease = undefined;
			comboStep = 0;
			comboTake = -1;
			attackReadyAt = 0;
			skillWaits[0].set(READY);
			skillWaits[1].set(READY);
			dodgeWait.set(READY);
		}
		// The arena panel and its dim backdrop must not stay over the fight.
		if (updated.inside && !arenaStore.get().inside) {
			closePanel();
		}
		arenaStore.set(updated);
	});
	onServerMessage(ARENA_TELEGRAPH_REMOTE, (points, radius, seconds, shape) =>
		drawWarning(
			points as Vector3[],
			radius as number,
			seconds as number,
			shape === "lane" || shape === "fire" ? shape : "circle",
		),
	);
	onServerUnreliable(COMBAT_FX_REMOTE, (raw) => {
		const fx = raw as CombatFx;
		if (fx.userId === player.UserId && fx.aim !== undefined) {
			face(fx.aim);
		}
		const release = skillRelease;
		const swing = ownSwingSeconds();
		if (fx.userId === player.UserId && release?.look === fx.look) {
			skillRelease = undefined;
			const delay = math.max(0, release.at - os.clock());
			if (delay === 0) {
				drawAttack(fx, swing);
				return;
			}
			task.delay(delay, () => {
				if (arenaStore.get().inside && player.Character === release.character) drawAttack(fx, swing);
			});
		} else {
			drawAttack(fx, swing);
		}
	});

	UserInputService.InputBegan.Connect((input, processed) => {
		if (processed || !arenaStore.get().inside) {
			return;
		}
		if (isAttackInput(input)) {
			holdAttack(input);
			return;
		}
		for (const [key, action] of KEYS) {
			if (input.KeyCode === key) {
				action();
			}
		}
	});
	UserInputService.InputEnded.Connect((input) => {
		if (input === holdInput || isAttackInput(input)) {
			holding = false;
			holdInput = undefined;
		}
	});
	task.spawn(() => {
		for (;;) {
			task.wait(0.05);
			updateSpearGrip(
				arenaStore.get().inside && currentWeapon()?.class === "spear" ? player.Character : undefined,
			);
			if (holding) {
				pcall(attack);
			}
		}
	});
}
