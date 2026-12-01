// What a fight looks like: slash arcs, rings, bolts, damage numbers, warning circles and camera shake. Visual only.
// Everything is taken from small pools, so a long fight on a phone creates almost no new instances.
import { Players, RunService, TweenService, Workspace } from "@rbxts/services";
import { CombatFx } from "shared/features/combat";
import { findWeapon } from "shared/features/combat";
import { playSound } from "client/lib/sounds";
import { FONTS } from "client/lib/ui-kit";

const localPlayer = Players.LocalPlayer;

/** More free parts than this are destroyed instead of kept. */
const POOL_LIMIT = 60;
/** Warnings with more circles than this burst only here and there. */
const BURST_ALL_UP_TO = 8;
const free: Part[] = [];

function takePart(): Part {
	const pooled = free.pop();
	if (pooled !== undefined) {
		return pooled;
	}
	const part = new Instance("Part");
	part.Anchored = true;
	part.CanCollide = false;
	part.CanTouch = false;
	part.CanQuery = false;
	part.CastShadow = false;
	part.Material = Enum.Material.Neon;
	return part;
}

function give(part: Part): void {
	part.Parent = undefined;
	if (free.size() < POOL_LIMIT) {
		free.push(part);
	} else {
		part.Destroy();
	}
}

/** A neon part that tweens to a goal while fading out, then goes back to the pool. */
function flash(
	shape: Enum.PartType,
	size: Vector3,
	cframe: CFrame,
	color: Color3,
	seconds: number,
	goal: { Size?: Vector3; CFrame?: CFrame },
	transparency = 0.25,
): void {
	const part = takePart();
	part.Shape = shape;
	part.Size = size;
	part.CFrame = cframe;
	part.Color = color;
	part.Transparency = transparency;
	part.Parent = Workspace.Terrain;
	TweenService.Create(part, new TweenInfo(seconds, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
		...goal,
		Transparency: 1,
	}).Play();
	task.delay(seconds + 0.02, () => give(part));
}

/** A flat disc lying on the floor (a cylinder turned on its side). */
function flat(position: Vector3): CFrame {
	return new CFrame(position).mul(CFrame.Angles(0, 0, math.pi / 2));
}

function ring(position: Vector3, radius: number, color: Color3, seconds: number): void {
	flash(
		Enum.PartType.Cylinder,
		new Vector3(0.2, 2, 2),
		flat(position),
		color,
		seconds,
		{ Size: new Vector3(0.2, radius * 2, radius * 2) },
		0.45,
	);
}

/** A crescent of short bars in front of the attacker. `side` flips the direction of the cut. */
function slash(origin: CFrame, radius: number, arc: number, color: Color3, side: number, thick: number): void {
	const pieces = math.clamp(math.floor(arc / 20), 4, 10);
	const spread = math.rad(math.min(arc, 360));
	for (let i = 0; i < pieces; i++) {
		const share = pieces > 1 ? i / (pieces - 1) : 0.5;
		const angle = (share - 0.5) * spread * side;
		const length = (radius * spread) / pieces + 0.4;
		const at = origin
			.mul(CFrame.Angles(0, angle, 0))
			.mul(new CFrame(0, (share - 0.5) * side * 1.4, -radius * 0.75));
		task.delay(share * 0.06, () =>
			flash(
				Enum.PartType.Block,
				new Vector3(length, 0.15, thick * math.sin(math.pi * (0.15 + share * 0.7))),
				at,
				color,
				0.18,
				{
					CFrame: at.mul(new CFrame(0, 0, -1.2)),
				},
			),
		);
	}
}

function bolt(from: Vector3, to: Vector3, color: Color3): void {
	const length = to.sub(from).Magnitude;
	if (length < 0.5) {
		return;
	}
	const middle = CFrame.lookAt(from.add(to).div(2), to);
	flash(Enum.PartType.Block, new Vector3(0.45, 0.45, length), middle, color, 0.22, {
		Size: new Vector3(0.05, 0.05, length),
	});
}

function spark(position: Vector3, color: Color3, size: number): void {
	flash(Enum.PartType.Ball, new Vector3(1, 1, 1), new CFrame(position), color, 0.16, {
		Size: new Vector3(size, size, size),
	});
}

// ---------------------------------------------------------------- damage numbers

interface NumberSlot {
	readonly anchor: Part;
	readonly label: TextLabel;
}

const NUMBER_SLOTS = 24;
const numbers: NumberSlot[] = [];
let nextNumber = 0;

function numberSlot(): NumberSlot {
	if (numbers.size() < NUMBER_SLOTS) {
		const anchor = new Instance("Part");
		anchor.Anchored = true;
		anchor.CanCollide = false;
		anchor.CanQuery = false;
		anchor.CanTouch = false;
		anchor.Transparency = 1;
		anchor.Size = new Vector3(0.2, 0.2, 0.2);
		const gui = new Instance("BillboardGui");
		gui.Size = new UDim2(0, 90, 0, 40);
		gui.AlwaysOnTop = true;
		const label = new Instance("TextLabel");
		label.BackgroundTransparency = 1;
		label.Size = UDim2.fromScale(1, 1);
		label.Font = FONTS.display;
		const stroke = new Instance("UIStroke");
		stroke.Thickness = 2;
		stroke.Parent = label;
		label.Parent = gui;
		gui.Parent = anchor;
		const slot = { anchor, label };
		numbers.push(slot);
		return slot;
	}
	const slot = numbers[nextNumber];
	nextNumber = (nextNumber + 1) % NUMBER_SLOTS;
	return slot;
}

function damageNumber(position: Vector3, damage: number, crit: boolean): void {
	const slot = numberSlot();
	const jitter = new Vector3(math.random(-12, 12) / 10, 2.5, math.random(-12, 12) / 10);
	slot.anchor.Position = position.add(jitter);
	slot.label.Text = crit ? `${damage}!` : `${damage}`;
	slot.label.TextSize = crit ? 34 : 22;
	slot.label.TextColor3 = crit ? Color3.fromRGB(255, 200, 58) : Color3.fromRGB(255, 255, 255);
	slot.anchor.Parent = Workspace.Terrain;
	const goal = slot.anchor.Position.add(new Vector3(0, 2.5, 0));
	TweenService.Create(slot.anchor, new TweenInfo(0.55), { Position: goal }).Play();
	const shown = slot.label.Text;
	task.delay(0.6, () => {
		// A newer number may have taken this slot meanwhile.
		if (slot.label.Text === shown) {
			slot.anchor.Parent = undefined;
		}
	});
}

// ---------------------------------------------------------------- camera shake

let shakeUntil = 0;
let shakePower = 0;
let shaking: RBXScriptConnection | undefined;

export function shake(power: number, seconds: number): void {
	const now = os.clock();
	shakePower = math.max(power, now < shakeUntil ? shakePower : 0);
	shakeUntil = math.max(shakeUntil, now + seconds);
	if (shaking !== undefined) {
		return;
	}
	shaking = RunService.RenderStepped.Connect(() => {
		const humanoid = localPlayer.Character?.FindFirstChildOfClass("Humanoid");
		const done = os.clock() >= shakeUntil;
		if (humanoid !== undefined) {
			humanoid.CameraOffset = done
				? Vector3.zero
				: new Vector3(math.random(-10, 10) / 10, math.random(-10, 10) / 10, 0).mul(shakePower);
		}
		if (done) {
			shaking?.Disconnect();
			shaking = undefined;
		}
	});
}

// ---------------------------------------------------------------- one attack

export function drawAttack(fx: CombatFx): void {
	const attacker = Players.GetPlayerByUserId(fx.userId);
	const root = attacker?.Character?.FindFirstChild("HumanoidRootPart");
	if (root === undefined || !root.IsA("BasePart")) {
		return;
	}
	const rgb = findWeapon(fx.weapon)?.color ?? [255, 255, 255];
	const color = Color3.fromRGB(rgb[0], rgb[1], rgb[2]);
	const position = root.Position;
	const aim = fx.aim ?? new Vector3(root.CFrame.LookVector.X, 0, root.CFrame.LookVector.Z).Unit;
	const facing = CFrame.lookAt(position, position.add(aim));
	const feet = position.sub(new Vector3(0, 2.6, 0));
	const heavy = fx.step >= 3;

	if (fx.look === "swing") {
		if (fx.arc <= 40 && fx.reach > 20) {
			const target = fx.hits.size() > 0 ? fx.hits[0].position : position.add(aim.mul(fx.reach));
			bolt(position.add(aim.mul(2)), target, color);
		} else {
			slash(facing, fx.reach, fx.arc, color, fx.step % 2 === 0 ? -1 : 1, heavy ? 2.2 : 1.2);
		}
	} else if (fx.look === "spin") {
		slash(facing, fx.reach, 360, color, 1, 2);
		slash(facing.mul(new CFrame(0, 1.2, 0)), fx.reach * 0.7, 360, color, -1, 1.2);
	} else if (fx.look === "slam") {
		ring(feet, fx.reach, color, 0.4);
		ring(feet, fx.reach * 0.6, Color3.fromRGB(255, 255, 255), 0.3);
	} else if (fx.look === "wave") {
		const start = facing.mul(new CFrame(0, -0.5, -3));
		flash(Enum.PartType.Block, new Vector3(5, 3.5, 0.5), start, color, 0.35, {
			CFrame: start.mul(new CFrame(0, 0, -fx.reach)),
			Size: new Vector3(9, 4.5, 0.2),
		});
	} else if (fx.look === "lunge") {
		bolt(position, position.add(aim.mul(fx.reach)), color);
		slash(facing, fx.reach * 0.5, 60, color, 1, 2);
	} else if (fx.look === "bolt") {
		for (const hit of fx.hits) {
			bolt(position.add(new Vector3(0, 2, 0)), hit.position, color);
		}
		spark(position.add(aim.mul(3)), color, 4);
	} else {
		ring(feet, fx.reach, color, 0.5);
		const spots = fx.hits.size() > 0 ? fx.hits.map((hit) => hit.position) : [position.add(aim.mul(10))];
		spots.forEach((spot, index) => {
			task.delay(index * 0.05, () => {
				bolt(spot.add(new Vector3(0, 28, 0)), spot, color);
				spark(spot, color, 6);
			});
		});
	}

	// Numbers and shake only for the attacker: six players' numbers would cover a phone screen.
	if (fx.userId !== localPlayer.UserId) {
		return;
	}
	let crit = false;
	for (const hit of fx.hits) {
		damageNumber(hit.position, hit.damage, hit.crit);
		spark(hit.position, hit.crit ? Color3.fromRGB(255, 200, 58) : color, hit.crit ? 5 : 2.5);
		crit = crit || hit.crit;
	}
	if (fx.hits.size() > 0) {
		playSound("hit");
		if (fx.look !== "swing" || heavy || crit) {
			shake(fx.look !== "swing" ? 0.35 : 0.2, 0.18);
		}
	}
}

/** The red circle: an outline at full size and a disc that fills it exactly when the hit lands. */
export function drawWarning(points: ReadonlyArray<Vector3>, radius: number, seconds: number): void {
	const red = Color3.fromRGB(255, 50, 60);
	// A boss may mark thirty circles at once: then only every fourth one bursts, so a phone keeps its frame rate.
	const burstEvery = points.size() > BURST_ALL_UP_TO ? 4 : 1;
	points.forEach((point, index) => {
		const floor = point.sub(new Vector3(0, 2.9, 0));
		const full = new Vector3(0.1, radius * 2, radius * 2);
		const edge = takePart();
		edge.Shape = Enum.PartType.Cylinder;
		edge.Size = full;
		edge.CFrame = flat(floor);
		edge.Color = red;
		edge.Transparency = 0.8;
		edge.Parent = Workspace.Terrain;
		const fill = takePart();
		fill.Shape = Enum.PartType.Cylinder;
		fill.Size = new Vector3(0.14, 0.5, 0.5);
		fill.CFrame = flat(floor);
		fill.Color = red;
		fill.Transparency = 0.45;
		fill.Parent = Workspace.Terrain;
		TweenService.Create(fill, new TweenInfo(seconds, Enum.EasingStyle.Linear), {
			Size: new Vector3(0.14, radius * 2, radius * 2),
		}).Play();
		task.delay(seconds, () => {
			give(edge);
			give(fill);
			if (index % burstEvery === 0) {
				spark(floor.add(new Vector3(0, 1.5, 0)), red, radius);
			}
		});
	});
}
