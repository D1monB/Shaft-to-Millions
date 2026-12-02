// "Fewer effects" in the "More" menu, and the auras of players far away drawn simpler or not at all. The server
// builds the auras; what is changed here stays on this client.
import { Lighting, Players, Workspace } from "@rbxts/services";
import { equippedWeapon, HELD_WEAPON_NAME, WEAPON_TRAIL_NAME } from "shared/features/combat";
import { AURA_DETAIL, AuraDetail, SET_LESS_EFFECTS_REMOTE, auraDetail } from "shared/features/settings";
import { registerSettingsButton } from "client/features/hud";
import { getView, onViewChanged } from "client/features/profile";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";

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

function styleScythe(held: Instance): void {
	// The procedural blade curves forward of the shaft. Follow the outer edge between its last two pieces.
	const handle = held.FindFirstChild("Handle");
	if (handle?.IsA("BasePart")) {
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
			part.Lifetime = 0.085;
			part.LightEmission = 0.12;
			if (!part.Enabled) {
				part.Clear();
			}
		} else if (part.IsA("Part") && part.Name === "Piece" && part.Material === Enum.Material.Neon) {
			part.Material = Enum.Material.Metal;
		}
	}
}

/** Called only when the pose crosses an edge of the active blade pass. */
export function setBladePassing(on: boolean): void {
	if (bladePassing === on) {
		return;
	}
	bladePassing = on;
	const held = Players.LocalPlayer.Character?.FindFirstChild(HELD_WEAPON_NAME);
	const view = getView();
	if (held && view && equippedWeapon(view.combat)?.class === "scythe") {
		styleScythe(held);
	}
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
		const held = player.Character?.FindFirstChild(HELD_WEAPON_NAME);
		if (held !== undefined && root !== undefined && root.IsA("BasePart")) {
			const view = getView();
			if (player === Players.LocalPlayer && view && equippedWeapon(view.combat)?.class === "scythe") {
				styleScythe(held);
				continue;
			}
			const near = root.Position.sub(camera.CFrame.Position).Magnitude <= AURA_DETAIL.simpleWithin;
			const show = !lessEffects && (player === Players.LocalPlayer || near);
			for (const part of held.GetDescendants()) {
				if (part.IsA("Trail") && part.Name === WEAPON_TRAIL_NAME) {
					part.Enabled = show;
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
