// Fighting on the player's device: input, the dash, animations and what the server says about the arena.
// It only sends intent ("attack", "skill 1", "dodge"); the server decides every hit.
import { Players, RunService, UserInputService } from "@rbxts/services";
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
import { setFightLocomotion, startFightLocomotion } from "./animation/locomotion";
import { afterMarker, playClip, stopClip } from "./animation/clip-player";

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

// ---------------------------------------------------------------- intents

let comboStep = 0;
let comboUntil = 0;
let comboClass: WeaponDef["class"] | undefined;
/** The skill just cast: its effects from the server wait for the clip's "VFX" marker. */
let skillRelease: { look: CombatFx["look"]; character: Model } | undefined;
/** The longest those effects wait. */
const MAX_RELEASE_WAIT = 0.5;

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
	}
	comboStep = comboStep > 0 && now <= comboUntil ? (comboStep % weaponClass.combo.size()) + 1 : 1;
	comboUntil = now + swing + 1.2;
	const animations = COMBAT_ANIMATIONS[weapon.class].attacks;
	const id = animations.size() > 0 ? animations[(comboStep - 1) % animations.size()] : "";
	// The finisher is given twice the time of a light hit: it is the heavy one, it must not be squeezed into 0.3 s.
	const last = comboStep === weaponClass.combo.size();
	const fitSeconds = last ? swing * 2 : swing;
	const swingSound = swingFeel(weapon.class, swingBeatOf(comboStep, weaponClass.combo.size()), swing).castSound;
	const spearStroke = last ? "finisher" : comboStep === 2 ? "cut" : "jab";
	const playSwing = () => {
		playSound(swingSound);
		if (weapon.class === "spear") {
			drawSpearStroke(fighter.root.CFrame, spearStroke, weaponClass.shape.reach);
		}
	};
	if (!playClip(fighter.humanoid, id, { seconds: fitSeconds, onRelease: playSwing })) playSwing();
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
		if (skillId === "pierce") drawSpearStroke(fighter.root.CFrame, "pierce", skill.shape.reach);
		if (skillId === "sweep") drawSpearSweep(fighter.root.CFrame, skill.shape.reach);
	};
	const charge = () => {
		pulseWeapon("charge");
		drawSkillCharge(fighter.root.Position, slot);
	};
	const id = slot === 0 ? animations.skill1 : animations.skill2;
	const animated = playClip(fighter.humanoid, id, { onRelease: castSound, onCharge: charge });
	skillRelease = animated ? { look: skill.vfx, character: fighter.character } : undefined;
	if (!animated) {
		castSound();
		charge();
	}
	sendToServer(SKILL_REMOTE, slot + 1);
}

/** How long the dash lasts; the speed fades out (quick start, soft stop) instead of ending in a sudden halt. */
const DASH_SECONDS = 0.4;

/** One press, a short fast dash toward where you walk. Small enough for the server's movement check. */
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
	// Turn toward the way you move first, so the dash clip goes "forward" along it.
	const weapon = currentWeapon();
	const animations = weapon === undefined ? undefined : COMBAT_ANIMATIONS[weapon.class];
	const movingBack = way.Dot(fighter.root.CFrame.LookVector) < -0.5;
	const backstep = animations !== undefined && animations.backstep !== "" && movingBack;
	if (!backstep) face(new Vector3(way.X, 0, way.Z));
	const id = (backstep ? animations?.backstep : animations?.dash) ?? "";
	playClip(fighter.humanoid, id, { seconds: DASH_SECONDS });
	drawDodge(
		fighter.root.Position,
		new Vector3(way.X, 0, way.Z),
		weapon?.class,
		weapon?.class === "spear" ? movingBack : backstep,
	);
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
	onServerMessage(ARENA_STATE_REMOTE, (view) => {
		const updated = view as ArenaView;
		if (!updated.inside) {
			holding = false;
			stopClip();
			skillRelease = undefined;
			comboStep = 0;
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
			afterMarker("VFX", MAX_RELEASE_WAIT, () => {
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
			if (holding) {
				pcall(attack);
			}
		}
	});
}
