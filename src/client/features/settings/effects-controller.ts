// "Fewer effects" in the "More" menu, and the auras of players far away drawn simpler or not at all. The server
// builds the auras; what is changed here stays on this client.
import { Lighting, Players, ReplicatedStorage, TweenService, Workspace } from "@rbxts/services";
import { equippedWeapon, HELD_WEAPON_NAME, WEAPON_TRAIL_NAME } from "shared/features/combat";
import { AURA_DETAIL, AuraDetail, SET_LESS_EFFECTS_REMOTE, auraDetail } from "shared/features/settings";
import { registerSettingsButton } from "client/features/hud";
import { getView, onViewChanged } from "client/features/profile";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { COMBAT_COLORS } from "shared/config/animation/skill-looks";
import { paletteOf } from "shared/config/animation/element-looks";
import type { WeaponDef } from "shared/config/combat/weapons";

/** The name the server gives the attachment that holds a character's aura (equipment service). */
const AURA_NAME = "EquipmentVisuals";
/** The server's own particle rate, remembered on this client before the first change. */
const BASE_RATE = "BaseRate";

let lessEffects = false;
let synced = false;
const shadowsByDefault = Lighting.GlobalShadows;

function draw(aura: Instance, detail: AuraDetail): void {
	for (const child of aura.GetChildren()) {
		if (child.IsA("ParticleEmitter")) {
			const saved = child.GetAttribute(BASE_RATE);
			const base = typeIs(saved, "number") ? saved : child.Rate;
			child.SetAttribute(BASE_RATE, base);
			child.Rate = detail === "simple" ? base * AURA_DETAIL.simpleRate : base;
			child.Enabled = detail !== "off";
		} else if (child.IsA("PointLight") || child.IsA("Sparkles")) {
			child.Enabled = detail === "full";
		}
	}
}

let bladePassing = false;
let bladeGlow: PointLight | undefined;
let glowTween: Tween | undefined;
let styledWeapon: Instance | undefined;
const DEFAULT_CORE = Color3.fromRGB(...COMBAT_COLORS.energy);
const DEFAULT_EDGE = Color3.fromRGB(...COMBAT_COLORS.shadow);
const GOLD = Color3.fromRGB(...COMBAT_COLORS.gold);
const IDLE_GLOW = 0.32;
let glowCore = DEFAULT_CORE;
let glowEdge = DEFAULT_EDGE;
let bladeTrailColor = new ColorSequence(DEFAULT_CORE, DEFAULT_EDGE);

function refreshWeaponGlow(held: Instance, weapon: WeaponDef | undefined): void {
	const root = Players.LocalPlayer.Character?.FindFirstChild("HumanoidRootPart");
	const aura = root?.FindFirstChild(AURA_NAME)?.FindFirstChildWhichIsA("ParticleEmitter");
	const auraColor = aura?.Color.Keypoints[0]?.Value;
	const element =
		weapon !== undefined && weapon.element !== "none" ? paletteOf(weapon.element, weapon.class) : undefined;
	const core = element === undefined ? DEFAULT_CORE : DEFAULT_CORE.Lerp(Color3.fromRGB(...element.core), 0.25);
	const edge = element === undefined ? DEFAULT_EDGE : DEFAULT_EDGE.Lerp(Color3.fromRGB(...element.edge), 0.5);
	const nextCore = auraColor === undefined ? core : core.Lerp(auraColor, 0.22);
	const nextEdge = auraColor === undefined ? edge : edge.Lerp(auraColor, 0.3);
	const changed = styledWeapon !== held || nextCore !== glowCore || nextEdge !== glowEdge;
	if (styledWeapon !== held) {
		glowTween?.Cancel();
		bladeGlow?.Destroy();
		bladeGlow = undefined;
		styledWeapon = held;
	}
	glowCore = nextCore;
	glowEdge = nextEdge;
	if (changed) {
		bladeTrailColor = new ColorSequence([
			new ColorSequenceKeypoint(0, glowCore.Lerp(Color3.fromRGB(255, 255, 255), 0.24)),
			new ColorSequenceKeypoint(0.44, glowCore),
			new ColorSequenceKeypoint(1, glowEdge),
		]);
	}
	const handle = held.IsA("Model") ? held.PrimaryPart : undefined;
	if (bladeGlow === undefined && !lessEffects && handle?.IsA("BasePart")) {
		const template = ReplicatedStorage.FindFirstChild("CombatScenes")
			?.FindFirstChild("Effects")
			?.FindFirstChild("Accent");
		const light = template?.IsA("PointLight") ? template.Clone() : new Instance("PointLight");
		light.Name = "CombatBladeGlow";
		if (template === undefined) light.Range = 5;
		light.Brightness = IDLE_GLOW;
		light.Color = glowCore;
		const tip = handle.FindFirstChild("TrailTip");
		light.Parent = tip?.IsA("Attachment") ? tip : handle;
		bladeGlow = light;
	}
	if (bladeGlow !== undefined) {
		bladeGlow.Enabled = !lessEffects;
		if (changed || lessEffects) {
			glowTween?.Cancel();
			bladeGlow.Color = glowCore;
			bladeGlow.Brightness = IDLE_GLOW;
		}
	}
}

export function weaponGlowTint(): Color3 {
	return glowCore;
}

/** Reuse one light for the local weapon. New impulses replace the previous fade. */
export function pulseWeapon(kind: "tap" | "charge" | "impact" | "critical"): void {
	const light = bladeGlow;
	if (lessEffects || light?.Parent === undefined || !light.IsDescendantOf(Workspace)) return;
	// A light tap in the next beat should not interrupt an active hard-hit pulse.
	if (kind === "tap" && light.Brightness > 0.85) return;
	const brightness = kind === "critical" ? 1.65 : kind === "impact" ? 1.3 : kind === "charge" ? 1.05 : 0.72;
	glowTween?.Cancel();
	light.Color = kind === "critical" ? GOLD : glowCore;
	light.Brightness = brightness;
	glowTween = TweenService.Create(light, new TweenInfo(kind === "tap" ? 0.09 : 0.19, Enum.EasingStyle.Quad), {
		Brightness: IDLE_GLOW,
		Color: glowCore,
	});
	glowTween.Play();
}

function styleLocalWeapon(held: Instance, scythe: boolean): void {
	// The procedural blade curves forward of the shaft. Follow the outer edge between its last two pieces.
	const handle = held.FindFirstChild("Handle");
	if (scythe && handle?.IsA("BasePart")) {
		let outer: Vector3 | undefined;
		let inner: Vector3 | undefined;
		for (const part of held.GetChildren()) {
			if (!part.IsA("Part") || part.Name !== "Piece") continue;
			const point = handle.CFrame.PointToObjectSpace(part.Position);
			if (!outer || point.Z < outer.Z) {
				inner = outer;
				outer = point;
			} else if (!inner || point.Z < inner.Z) {
				inner = point;
			}
		}
		const base = handle.FindFirstChild("TrailBase");
		const tip = handle.FindFirstChild("TrailTip");
		if (inner && outer && base?.IsA("Attachment") && tip?.IsA("Attachment")) {
			base.Position = inner;
			tip.Position = outer;
		}
	}
	for (const part of held.GetDescendants()) {
		if (part.IsA("Trail") && part.Name === WEAPON_TRAIL_NAME) {
			part.Enabled = bladePassing && !lessEffects;
			part.Lifetime = math.min(part.Lifetime, scythe ? 0.085 : 0.11);
			part.LightEmission = 0.12;
			part.Color = bladeTrailColor;
			if (lessEffects) {
				part.Clear();
			}
		} else if (part.IsA("Part") && part.Name === "Piece" && part.Material === Enum.Material.Neon) {
			part.Material = Enum.Material.Metal;
			part.Color = part.Color.Lerp(Color3.fromRGB(42, 33, 65), 0.62);
		}
	}
}

function styleLocalWeapons(held: Instance[]): void {
	const primary = held[0];
	if (primary === undefined) return;
	const view = getView();
	const weapon = view === undefined ? undefined : equippedWeapon(view.combat);
	refreshWeaponGlow(primary, weapon);
	for (const model of held) styleLocalWeapon(model, weapon?.class === "scythe");
}

/** Called only when the animation crosses an edge of the active blade pass. */
export function setBladePassing(on: boolean): void {
	if (bladePassing === on) {
		return;
	}
	bladePassing = on;
	styleLocalWeapons(
		Players.LocalPlayer.Character?.GetChildren().filter((child) => child.Name === HELD_WEAPON_NAME) ?? [],
	);
}

function refresh(): void {
	const camera = Workspace.CurrentCamera;
	if (camera === undefined) {
		return;
	}
	for (const player of Players.GetPlayers()) {
		const root = player.Character?.FindFirstChild("HumanoidRootPart");
		const aura = root?.FindFirstChild(AURA_NAME);
		if (root !== undefined && root.IsA("BasePart") && aura !== undefined) {
			const distance = root.Position.sub(camera.CFrame.Position).Magnitude;
			draw(aura, auraDetail(distance, player === Players.LocalPlayer, lessEffects));
		}
		// The ribbons behind a held weapon: gone with fewer effects (and for other players), else only while near.
		const held = player.Character?.GetChildren().filter((child) => child.Name === HELD_WEAPON_NAME) ?? [];
		if (held.size() > 0 && root !== undefined && root.IsA("BasePart")) {
			if (player === Players.LocalPlayer) {
				styleLocalWeapons(held);
				continue;
			}
			const near = root.Position.sub(camera.CFrame.Position).Magnitude <= AURA_DETAIL.simpleWithin;
			for (const model of held) {
				for (const part of model.GetDescendants()) {
					if (part.IsA("Trail") && part.Name === WEAPON_TRAIL_NAME) {
						part.Enabled = !lessEffects && near;
						if (!part.Enabled) part.Clear();
					}
				}
			}
		}
	}
}

function apply(on: boolean): void {
	lessEffects = on;
	Lighting.GlobalShadows = on ? false : shadowsByDefault;
	refresh();
}

function toggle(): void {
	apply(!lessEffects);
	sendToServer(SET_LESS_EFFECTS_REMOTE, lessEffects);
}

/** True while the player has chosen fewer effects: other features skip their optional flourishes. */
export function isLessEffects(): boolean {
	return lessEffects;
}

export function startEffectsController(): void {
	// The saved choice arrives with the first profile view; later views must not undo a click made since.
	onViewChanged((view) => {
		if (!synced) {
			synced = true;
			apply(view.lessEffects === true);
		}
	});
	registerSettingsButton(
		"✨",
		() => (lessEffects ? t("settings.lessEffectsOn") : t("settings.lessEffectsOff")),
		toggle,
		86,
	);
	task.spawn(() => {
		for (;;) {
			task.wait(AURA_DETAIL.interval);
			refresh();
		}
	});
}
