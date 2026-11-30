// Fighting on the player's device: input, the dash, swing animations and what the server says about the arena.
// It only sends intent ("attack", "skill 1", "dodge"); the server decides every hit.
import { Players, RunService, TweenService, UserInputService } from "@rbxts/services";
import { COMBAT_ANIMATIONS, DODGE_ANIMATION } from "shared/config/combat-animations";
import { SKILLS, WEAPON_CLASSES, WeaponDef } from "shared/config/weapons";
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
import { Store } from "client/lib/store";
import { getView } from "client/features/profile";
import { drawAttack, drawWarning } from "./effects";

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

/** Plays the designer's animation; false when there is none, so the placeholder runs instead. */
function playAnimation(humanoid: Humanoid, id: string): boolean {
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
		track.Priority = Enum.AnimationPriority.Action;
		tracks.set(id, track);
	}
	track.Play(0.05);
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
	comboStep = now <= comboUntil ? (comboStep % weaponClass.combo.size()) + 1 : 1;
	comboUntil = now + swing + 1.2;
	const animations = COMBAT_ANIMATIONS[weapon.class].attacks;
	const id = animations.size() > 0 ? animations[(comboStep - 1) % animations.size()] : "";
	if (!playAnimation(fighter.humanoid, id)) {
		swingWeapon(fighter.character, comboStep);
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
	const skill = SKILLS[WEAPON_CLASSES[weapon.class].skills[slot]];
	const total = skill.cooldownSeconds * (1 - bonusesOf(arena.blessings).focus);
	skillWaits[slot].set({ until: now + total, total });
	const animations = COMBAT_ANIMATIONS[weapon.class];
	if (!playAnimation(fighter.humanoid, slot === 0 ? animations.skill1 : animations.skill2)) {
		swingWeapon(fighter.character, 3);
	}
	sendToServer(SKILL_REMOTE, slot + 1);
}

const DASH_SECONDS = 0.18;

/** A short dash where the player is walking. Small enough for the server's movement check. */
export function dodge(): void {
	const fighter = body();
	const now = os.clock();
	if (!arenaStore.get().inside || fighter === undefined || now < dodgeWait.get().until) {
		return;
	}
	dodgeWait.set({ until: now + DODGE_COOLDOWN_SECONDS, total: DODGE_COOLDOWN_SECONDS });
	sendToServer(DODGE_REMOTE);
	playAnimation(fighter.humanoid, DODGE_ANIMATION);
	const walking = fighter.humanoid.MoveDirection;
	const way = walking.Magnitude > 0.1 ? walking.Unit : fighter.root.CFrame.LookVector;
	const speed = DODGE_STUDS / DASH_SECONDS;
	const connection: RBXScriptConnection = RunService.Heartbeat.Connect(() => {
		const done = os.clock() - now >= DASH_SECONDS || !fighter.root.IsDescendantOf(game.Workspace);
		const fall = fighter.root.AssemblyLinearVelocity.Y;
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
	onServerMessage(ARENA_STATE_REMOTE, (view) => {
		const updated = view as ArenaView;
		if (!updated.inside) {
			holding = false;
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
	onServerMessage(ARENA_TELEGRAPH_REMOTE, (points, radius, seconds) =>
		drawWarning(points as Vector3[], radius as number, seconds as number),
	);
	onServerUnreliable(COMBAT_FX_REMOTE, (raw) => {
		const fx = raw as CombatFx;
		if (fx.userId === player.UserId && fx.aim !== undefined) {
			face(fx.aim);
		}
		drawAttack(fx);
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
			if (holding) {
				pcall(attack);
			}
		}
	});
}
