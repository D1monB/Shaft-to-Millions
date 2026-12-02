// The body of one enemy in the world. The designer's model is used when ServerStorage/EnemyTemplates/<id> exists,
// otherwise a coloured placeholder. It is moved by constraints, not by setting CFrame, so clients see smooth motion.
import { ServerStorage, Workspace } from "@rbxts/services";
import { ENEMIES, EnemyId, MUTATIONS, MutationId } from "shared/config/combat/enemies";
import { FLYER_HOVER } from "shared/features/combat";

export const ENEMY_TEMPLATES_FOLDER = "EnemyTemplates";
/** Enough to stay put against gravity and pushes while standing still. */
const HOLD_SPEED = 8;

export interface EnemyActor {
	readonly position: () => Vector3;
	/** Half the body's width, for hit checks. */
	readonly radius: number;
	/** Walks toward a point at `speed` studs per second (0 = stand still) and looks at `face`. */
	readonly move: (target: Vector3, speed: number, face: Vector3) => void;
	readonly showHealth: (share: number) => void;
	readonly destroy: () => void;
}

function folder(): Folder {
	const existing = Workspace.FindFirstChild("ArenaEnemies");
	if (existing !== undefined && existing.IsA("Folder")) {
		return existing;
	}
	const created = new Instance("Folder");
	created.Name = "ArenaEnemies";
	created.Parent = Workspace;
	return created;
}

function weld(root: BasePart, other: BasePart): void {
	const joint = new Instance("WeldConstraint");
	joint.Part0 = root;
	joint.Part1 = other;
	joint.Parent = root;
}

function ghost(target: BasePart): void {
	target.Anchored = false;
	target.CanCollide = false;
	target.CanTouch = false;
	target.CanQuery = false;
	target.Massless = true;
}

function placeholderBody(model: Model, root: BasePart, color: Color3, size: number, boss: boolean): void {
	const piece = (name: string, pieceSize: Vector3, offset: Vector3, pieceColor: Color3, neon: boolean) => {
		const created = new Instance("Part");
		created.Name = name;
		created.Size = pieceSize;
		created.Color = pieceColor;
		created.Material = neon ? Enum.Material.Neon : Enum.Material.Slate;
		created.CFrame = root.CFrame.mul(new CFrame(offset));
		ghost(created);
		created.Parent = model;
		weld(root, created);
	};
	piece("Body", new Vector3(size, size * 0.8, size * 0.8), new Vector3(0, 0, 0), color, false);
	// Glowing eyes on the front show where it is looking.
	for (const side of [-1, 1]) {
		const eye = new Vector3(side * size * 0.22, size * 0.15, -size * 0.42);
		piece("Eye", new Vector3(size * 0.16, size * 0.12, 0.2), eye, Color3.fromRGB(255, 240, 140), true);
	}
	if (boss) {
		piece(
			"Crystal",
			new Vector3(size * 0.25, size * 0.6, size * 0.25),
			new Vector3(0, size * 0.65, 0),
			color,
			true,
		);
	}
}

function healthBar(root: BasePart, height: number, title: string): Frame {
	const gui = new Instance("BillboardGui");
	gui.Name = "Health";
	gui.Size = new UDim2(0, 80, 0, 22);
	gui.StudsOffsetWorldSpace = new Vector3(0, height, 0);
	gui.MaxDistance = 120;
	gui.AlwaysOnTop = true;
	const label = new Instance("TextLabel");
	label.BackgroundTransparency = 1;
	label.Size = new UDim2(1, 0, 0, 14);
	label.Text = title;
	label.TextSize = 14;
	label.Parent = gui;
	const back = new Instance("Frame");
	back.Position = new UDim2(0, 0, 0, 15);
	back.Size = new UDim2(1, 0, 0, 6);
	back.BackgroundColor3 = Color3.fromRGB(20, 14, 18);
	back.BorderSizePixel = 0;
	back.Parent = gui;
	const fill = new Instance("Frame");
	fill.Size = UDim2.fromScale(1, 1);
	fill.BackgroundColor3 = Color3.fromRGB(239, 68, 68);
	fill.BorderSizePixel = 0;
	fill.Parent = back;
	gui.Parent = root;
	return fill;
}

export function spawnEnemyActor(id: EnemyId, mutation: MutationId | undefined, position: Vector3): EnemyActor {
	const def = ENEMIES[id];
	const change = mutation === undefined ? undefined : MUTATIONS[mutation];
	const scale = change?.scale ?? 1;
	const size = def.size * scale;
	const rgb = change?.color ?? def.color;
	const color = Color3.fromRGB(rgb[0], rgb[1], rgb[2]);

	const template = ServerStorage.FindFirstChild(ENEMY_TEMPLATES_FOLDER)?.FindFirstChild(id);
	let model: Model;
	let root: BasePart;
	const custom = template !== undefined && template.IsA("Model") ? template.Clone() : undefined;
	if (custom !== undefined && custom.PrimaryPart !== undefined) {
		model = custom;
		root = custom.PrimaryPart;
		model.ScaleTo(scale);
		model.PivotTo(new CFrame(position));
		for (const child of model.GetDescendants()) {
			if (child.IsA("BasePart")) {
				ghost(child);
			}
		}
	} else {
		custom?.Destroy();
		model = new Instance("Model");
		const body = new Instance("Part");
		body.Name = "Root";
		body.Size = new Vector3(size, size * 0.8, size * 0.8);
		body.Transparency = 1;
		body.CFrame = new CFrame(position);
		ghost(body);
		body.Massless = false;
		body.Parent = model;
		model.PrimaryPart = body;
		root = body;
		placeholderBody(model, root, color, size, def.boss);
	}
	model.Name = id;
	model.ModelStreamingMode = Enum.ModelStreamingMode.Atomic;

	const attachment = new Instance("Attachment");
	attachment.Parent = root;
	const align = new Instance("AlignPosition");
	align.Mode = Enum.PositionAlignmentMode.OneAttachment;
	align.Attachment0 = attachment;
	align.MaxForce = 1e9;
	align.Responsiveness = 40;
	align.MaxVelocity = HOLD_SPEED;
	align.Position = position;
	align.Parent = root;
	const turn = new Instance("AlignOrientation");
	turn.Mode = Enum.OrientationAlignmentMode.OneAttachment;
	turn.Attachment0 = attachment;
	turn.MaxTorque = 1e9;
	turn.Responsiveness = 25;
	turn.CFrame = new CFrame();
	turn.Parent = root;

	const fill = healthBar(root, size * 0.8 + 1.5, change?.icon ?? "");
	model.Parent = folder();
	// The server owns the physics, so no player's device can move an enemy.
	root.SetNetworkOwner(undefined);

	let alive = true;
	// The height never follows the body: otherwise gravity would let it sink a little more on every step.
	const height = position.Y + (def.traits?.includes("flyer") === true ? FLYER_HOVER : 0);
	let held: Vector3 | undefined;
	return {
		position: () => root.Position,
		radius: size / 2,
		move: (target, speed, face) => {
			if (!alive) {
				return;
			}
			if (speed > 0) {
				held = undefined;
				align.MaxVelocity = speed;
				align.Position = new Vector3(target.X, height, target.Z);
			} else {
				// Standing still holds ONE spot, taken when it stopped.
				held = held ?? new Vector3(root.Position.X, height, root.Position.Z);
				align.MaxVelocity = HOLD_SPEED;
				align.Position = held;
			}
			const flat = new Vector3(face.X, root.Position.Y, face.Z);
			if (flat.sub(root.Position).Magnitude > 0.5) {
				turn.CFrame = CFrame.lookAt(root.Position, flat).Rotation;
			}
		},
		showHealth: (share) => {
			fill.Size = UDim2.fromScale(math.clamp(share, 0, 1), 1);
		},
		destroy: () => {
			alive = false;
			model.Destroy();
		},
	};
}
