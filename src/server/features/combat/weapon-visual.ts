// The weapon in the character's hand while in the arena. The designer's model is used when
// ServerStorage/WeaponTemplates/<id> exists (a Model with a PrimaryPart "Handle" at the grip, blade pointing up,
// -Z forward), otherwise a placeholder shaped like the class.
import { ServerStorage } from "@rbxts/services";
import { WeaponClassId, WeaponDef } from "shared/config/weapons";
import { HELD_WEAPON_NAME, WEAPON_GRIP_NAME } from "shared/features/combat";

export const WEAPON_TEMPLATES_FOLDER = "WeaponTemplates";

/** Blade width, blade length, handle length per class (studs). */
const SHAPES: { readonly [K in WeaponClassId]: readonly [number, number, number] } = {
	sword: [0.35, 3.2, 0.9],
	greatsword: [0.7, 4.4, 1.3],
	// Longer than a real dagger and a little wide: from the arena camera a short blade was invisible.
	daggers: [0.32, 2.0, 0.7],
	spear: [0.3, 1.4, 5],
	hammer: [1.8, 1.1, 3],
	scythe: [0.25, 0.9, 4.4],
	gauntlets: [1.2, 1.2, 0.1],
	staff: [0.9, 0.9, 4],
};

/** How thin the flat blades are (studs): a blade, not a plank. */
const BLADE_THICKNESS = 0.07;
/** Classes whose blade gets a small cross-guard. */
const GUARDED: ReadonlySet<WeaponClassId> = new Set<WeaponClassId>(["daggers", "sword", "greatsword"]);

function piece(model: Model, handle: BasePart, size: Vector3, offset: CFrame, color: Color3, neon: boolean): void {
	const created = new Instance("Part");
	created.Name = "Piece";
	created.Size = size;
	created.Color = color;
	created.Material = neon ? Enum.Material.Neon : Enum.Material.Metal;
	created.CFrame = handle.CFrame.mul(offset);
	created.Parent = model;
	const joint = new Instance("WeldConstraint");
	joint.Part0 = handle;
	joint.Part1 = created;
	joint.Parent = handle;
}

/**
 * A glowing streak that follows the blade tip while the weapon moves (decision 123). It is a Trail between two
 * attachments on the handle: nothing is drawn while the weapon stands still, and in a swing it paints the arc, which
 * is what makes light and heavy blows read from afar. Purely visual, so it lives on the weapon model.
 */
function addTrail(handle: BasePart, from: number, to: number, color: Color3, rare: boolean): void {
	const base = new Instance("Attachment");
	base.Name = "TrailBase";
	base.Position = new Vector3(0, from, 0);
	base.Parent = handle;
	const tip = new Instance("Attachment");
	tip.Name = "TrailTip";
	tip.Position = new Vector3(0, to, 0);
	tip.Parent = handle;
	const trail = new Instance("Trail");
	trail.Attachment0 = base;
	trail.Attachment1 = tip;
	trail.Color = new ColorSequence(color);
	// Rarer weapons leave a slightly longer, brighter streak.
	trail.Lifetime = rare ? 0.18 : 0.14;
	trail.MinLength = 0.05;
	trail.FaceCamera = true;
	trail.LightEmission = 0.5;
	// A thin streak, not a wall: at the arena camera a full-width trail covered the character.
	trail.Transparency = new NumberSequence([new NumberSequenceKeypoint(0, 0.4), new NumberSequenceKeypoint(1, 1)]);
	trail.WidthScale = new NumberSequence([new NumberSequenceKeypoint(0, 0.6), new NumberSequenceKeypoint(1, 0)]);
	trail.Parent = handle;
}

function placeholder(weapon: WeaponDef): Model {
	const [width, blade, grip] = SHAPES[weapon.class];
	const model = new Instance("Model");
	const handle = new Instance("Part");
	handle.Name = "Handle";
	handle.Size = new Vector3(0.3, math.max(grip, 0.3), 0.3);
	handle.Color = Color3.fromRGB(80, 56, 40);
	handle.Material = Enum.Material.Wood;
	handle.Parent = model;
	model.PrimaryPart = handle;
	const color = Color3.fromRGB(weapon.color[0], weapon.color[1], weapon.color[2]);
	const glow = weapon.rarity !== "common";
	const tip = new CFrame(0, grip / 2 + blade / 2, 0);
	if (weapon.class === "scythe") {
		piece(model, handle, new Vector3(0.25, blade, 2.6), new CFrame(0, grip / 2, -1.2), color, glow);
	} else if (weapon.class === "hammer") {
		piece(model, handle, new Vector3(1.1, blade, width), tip, color, glow);
	} else if (weapon.class === "staff") {
		piece(model, handle, new Vector3(width, width, width), tip, color, true);
	} else {
		piece(model, handle, new Vector3(BLADE_THICKNESS, blade, width), tip, color, glow);
		if (GUARDED.has(weapon.class)) {
			// A small dark bar where blade meets grip, so it reads as a dagger or sword in the hand.
			piece(
				model,
				handle,
				new Vector3(0.14, 0.12, width + 0.3),
				new CFrame(0, grip / 2, 0),
				Color3.fromRGB(60, 60, 72),
				false,
			);
		}
	}
	// The streak runs along the working part: the blade (or the head of a hammer or staff).
	addTrail(handle, grip / 2 + blade * 0.55, grip / 2 + blade, color, glow);
	return model;
}

function fromTemplate(id: string): Model | undefined {
	const template = ServerStorage.FindFirstChild(WEAPON_TEMPLATES_FOLDER)?.FindFirstChild(id);
	if (template === undefined || !template.IsA("Model")) {
		return undefined;
	}
	const clone = template.Clone();
	if (clone.PrimaryPart === undefined) {
		clone.Destroy();
		return undefined;
	}
	return clone;
}

export function removeWeapon(character: Model): void {
	for (const child of character.GetDescendants()) {
		if (child.Name === HELD_WEAPON_NAME || child.Name === WEAPON_GRIP_NAME) {
			child.Destroy();
		}
	}
}

export function holdWeapon(character: Model, weapon: WeaponDef): void {
	removeWeapon(character);
	const hands = weapon.class === "daggers" || weapon.class === "gauntlets" ? ["Right", "Left"] : ["Right"];
	for (const side of hands) {
		const hand = character.FindFirstChild(`${side}Hand`) ?? character.FindFirstChild(`${side} Arm`);
		if (hand === undefined || !hand.IsA("BasePart")) {
			continue;
		}
		const model = fromTemplate(weapon.id) ?? placeholder(weapon);
		const handle = model.PrimaryPart as BasePart; // both builders above guarantee it
		model.Name = HELD_WEAPON_NAME;
		for (const child of model.GetDescendants()) {
			if (child.IsA("BasePart")) {
				child.Anchored = false;
				child.CanCollide = false;
				child.CanTouch = false;
				child.CanQuery = false;
				child.Massless = true;
			}
		}
		// A Weld (not a WeldConstraint) so the client can turn it for the swing animation.
		const joint = new Instance("Weld");
		joint.Name = WEAPON_GRIP_NAME;
		joint.Part0 = hand;
		joint.Part1 = handle;
		// The blade leans forward out of the fist.
		joint.C0 =
			weapon.class === "gauntlets"
				? new CFrame()
				: new CFrame(0, -0.2, 0).mul(CFrame.Angles(math.rad(-75), 0, 0));
		model.Parent = character;
		joint.Parent = hand;
	}
}
