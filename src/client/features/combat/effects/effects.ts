// What a fight looks like: slash arcs, rings, bolts, damage numbers, warning circles and camera shake. Visual only.
// Everything is taken from small pools, so a long fight on a phone creates almost no new instances.
import { Players, RunService, TweenService, Workspace } from "@rbxts/services";
import { CombatFx, TelegraphShape, laneBox } from "shared/features/combat";
import { findWeapon } from "shared/features/combat";
import { COMBAT_ART, CombatArtName } from "shared/config/animation/combat-art";
import { CLASS_FEEL, SwingBeat, SwingDraw, swingBeatOf, swingFeel } from "shared/config/animation/class-feel";
import { WEAPON_CLASSES, WeaponClassId } from "shared/config/combat/weapons";
import { ENEMY_HIT_LOOKS, MAX_HIT_STOP, feelOf } from "shared/config/animation/combat-fx";
import { COMBAT_COLORS, skillLookOf } from "shared/config/animation/skill-looks";
import { SOUNDS } from "shared/config/ui/sounds";
import { ELEMENT_LOOKS, Palette, paletteOf } from "shared/config/animation/element-looks";
import type { Rgb } from "shared/config/animation/skill-looks";
import type { WeaponElement } from "shared/config/combat/weapons";
import { isLessEffects, pulseWeapon, weaponGlowTint } from "client/features/settings";
import { burst as burstParticles } from "./particles";
import { combatTexture } from "./combat-textures";
import { flashEnemies, punchFov } from "./camera-feel";
import { afterMarker, freezeClip, isClipPlaying } from "../animation/clip-player";
import { playCombatContact } from "client/lib/sounds";
import { FONTS } from "client/lib/ui-kit";

const localPlayer = Players.LocalPlayer;
const WHITE = Color3.fromRGB(255, 255, 255);
const CRIT_GOLD = Color3.fromRGB(...COMBAT_COLORS.gold);
const COMBAT_VIOLET = Color3.fromRGB(...COMBAT_COLORS.shadow);
const ENERGY = Color3.fromRGB(...COMBAT_COLORS.energy);

/** More free parts than this are destroyed instead of kept. */
const POOL_LIMIT = 60;
const REMOTE_FX_DISTANCE = 80;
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
	if (isLessEffects()) {
		return;
	}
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
	// A thin soft ring picture when it exists (slot thin_shockwave_ring); otherwise the code-made disc below.
	if (
		flatSprite(
			"thin_shockwave_ring",
			new CFrame(position.add(new Vector3(0, 0.1, 0))),
			radius * 0.5,
			radius * 2,
			color,
			seconds,
		)
	) {
		return;
	}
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

// ---------------------------------------------------------------- textured layers (decision 121)
// Pictures from config/combat-art.ts, laid ON TOP of the code-drawn effects. A slot with no picture, or the fewer
// effects setting, draws nothing extra, so the fight looks the same as before until the textures are uploaded.

interface Sprite {
	readonly part: Part;
	readonly gui: BillboardGui;
	readonly label: ImageLabel;
}

const freeSprites: Sprite[] = [];
let activeSprites = 0;

function takeSprite(): Sprite {
	const pooled = freeSprites.pop();
	if (pooled !== undefined) {
		return pooled;
	}
	const part = new Instance("Part");
	part.Anchored = true;
	part.CanCollide = false;
	part.CanTouch = false;
	part.CanQuery = false;
	part.Transparency = 1;
	part.Size = new Vector3(0.2, 0.2, 0.2);
	const gui = new Instance("BillboardGui");
	gui.AlwaysOnTop = true;
	gui.LightInfluence = 0;
	gui.Parent = part;
	const label = new Instance("ImageLabel");
	label.BackgroundTransparency = 1;
	label.Size = UDim2.fromScale(1, 1);
	label.Parent = gui;
	return { part, gui, label };
}

/** A picture that always faces the camera: it grows a little and fades out (hit glow, spark streak, starburst). */
function sprite(name: CombatArtName, position: Vector3, color: Color3, size: number, seconds: number): void {
	if (isLessEffects() || activeSprites >= POOL_LIMIT) {
		return;
	}
	const image = combatTexture(name);
	if (image === "") {
		return;
	}
	const item = takeSprite();
	activeSprites++;
	item.part.Position = position;
	item.label.Image = image;
	item.label.ImageColor3 = color;
	item.label.ImageTransparency = 0;
	// A random turn, so the same picture does not look stamped on every hit.
	item.label.Rotation = math.random(0, 359);
	item.gui.Size = UDim2.fromScale(size * 0.6, size * 0.6);
	item.part.Parent = Workspace.Terrain;
	const info = new TweenInfo(seconds, Enum.EasingStyle.Quad, Enum.EasingDirection.Out);
	TweenService.Create(item.gui, info, { Size: UDim2.fromScale(size, size) }).Play();
	TweenService.Create(item.label, new TweenInfo(seconds, Enum.EasingStyle.Quad, Enum.EasingDirection.In), {
		ImageTransparency: 1,
	}).Play();
	task.delay(seconds + 0.02, () => {
		activeSprites--;
		item.part.Parent = undefined;
		if (freeSprites.size() < POOL_LIMIT) {
			freeSprites.push(item);
		} else {
			item.part.Destroy();
		}
	});
}

interface SlashSprite {
	readonly part: Part;
	readonly decal: Decal;
}

const freeSlashes: SlashSprite[] = [];
let activeSlashes = 0;

function takeSlash(): SlashSprite {
	const pooled = freeSlashes.pop();
	if (pooled !== undefined) {
		return pooled;
	}
	const part = new Instance("Part");
	part.Anchored = true;
	part.CanCollide = false;
	part.CanTouch = false;
	part.CanQuery = false;
	part.CastShadow = false;
	part.Transparency = 1;
	const decal = new Instance("Decal");
	decal.Face = Enum.NormalId.Top;
	decal.Parent = part;
	return { part, decal };
}

/**
 * A picture lying flat that grows from `from` to `to` studs across and fades. Used for crescents, crosses and ground rings.
 * Returns false (nothing drawn) when its slot has no picture yet or the player chose fewer effects, so the caller can draw
 * its code-made version instead.
 */
function flatSprite(
	name: CombatArtName,
	at: CFrame,
	from: number,
	to: number,
	color: Color3,
	seconds: number,
	arrive?: CFrame,
): boolean {
	if (isLessEffects() || activeSlashes >= POOL_LIMIT) {
		return false;
	}
	const image = combatTexture(name);
	if (image === "") {
		return false;
	}
	const item = takeSlash();
	activeSlashes++;
	item.part.Size = new Vector3(from, 0.05, from);
	item.part.CFrame = at;
	item.decal.Texture = image;
	item.decal.Color3 = color;
	item.decal.Transparency = 0;
	item.part.Parent = Workspace.Terrain;
	if (from !== to || arrive !== undefined) {
		TweenService.Create(item.part, new TweenInfo(seconds, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
			Size: new Vector3(to, 0.05, to),
			CFrame: arrive ?? at,
		}).Play();
	}
	TweenService.Create(item.decal, new TweenInfo(seconds, Enum.EasingStyle.Quad, Enum.EasingDirection.In), {
		Transparency: 1,
	}).Play();
	// Back to the pool a beat after the tweens end (a part given back too early would flicker on its next use).
	task.delay(seconds + 0.04, () => {
		activeSlashes--;
		item.part.Parent = undefined;
		if (freeSlashes.size() < POOL_LIMIT) {
			freeSlashes.push(item);
		} else {
			item.part.Destroy();
		}
	});
	return true;
}

/**
 * Use the soft-alpha crescent for directional cuts. Partial wide sweeps use a few overlapping,
 * timed crescents to suggest the path without drawing a solid wall of segments.
 */
function slash(
	origin: CFrame,
	radius: number,
	arc: number,
	color: Color3,
	side: number,
	thick: number,
	seconds = 0.18,
	art: CombatArtName = "crescent_slash",
): void {
	if (isLessEffects()) {
		return;
	}
	const texture = COMBAT_ART[art] !== "" ? art : "crescent_slash";
	const pieces = arc > 200 ? 3 : 1;
	for (let i = 0; i < pieces; i++) {
		const turn = pieces === 1 ? 0 : (i - 1) * math.rad(arc / 3) * side;
		const at = origin.mul(CFrame.Angles(0, turn, math.rad(14 * side))).mul(new CFrame(0, 0.5, -radius * 0.54));
		const size = radius * (pieces === 1 ? 1.15 : 0.86);
		task.delay(i * 0.035, () => {
			flatSprite(texture, at, size * 0.77, size, color, seconds);
			if (thick >= 1.8) {
				flatSprite(
					texture,
					at.mul(new CFrame(0, 0.09, 0)),
					size * 0.69,
					size * 0.86,
					color.Lerp(WHITE, 0.55),
					seconds * 0.65,
				);
			}
		});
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

function damageNumber(position: Vector3, damage: number, crit: boolean, tint?: Color3): void {
	const slot = numberSlot();
	const jitter = new Vector3(math.random(-12, 12) / 10, 2.5, math.random(-12, 12) / 10);
	slot.anchor.Position = position.add(jitter);
	slot.label.Text = crit ? `${damage}!` : `${damage}`;
	slot.label.TextSize = crit ? 34 : tint !== undefined ? 28 : 22;
	slot.label.TextColor3 = crit ? Color3.fromRGB(255, 200, 58) : (tint ?? Color3.fromRGB(255, 255, 255));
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
let shakeStart = 0;
let shakePower = 0;
let shaking: RBXScriptConnection | undefined;

/** Studs of camera offset per point of `power`: the table's numbers are strengths, this keeps them gentle on the eyes. */
const SHAKE_STUDS = 0.4;
/** How fast the smooth noise wobbles (per second). Lower is a slower sway, higher a nervous buzz. */
const SHAKE_SPEED = 16;

/**
 * A short camera wobble that starts at `power` and dies away smoothly (no per-frame random jumps, no sudden stop).
 * Skipped entirely when the player chose fewer effects.
 */
export function shake(power: number, seconds: number): void {
	if (isLessEffects() || !(power > 0) || !(seconds > 0)) {
		return;
	}
	const now = os.clock();
	if (now >= shakeUntil || power >= shakePower) {
		shakeStart = now;
		shakePower = power;
	}
	shakeUntil = math.max(shakeUntil, now + seconds);
	if (shaking !== undefined) {
		return;
	}
	shaking = RunService.RenderStepped.Connect(() => {
		const humanoid = localPlayer.Character?.FindFirstChildOfClass("Humanoid");
		const clock = os.clock();
		const done = clock >= shakeUntil;
		if (humanoid !== undefined) {
			// Envelope 1 -> 0 over the whole shake, squared so most of the motion is at the start (the blow).
			const left = math.clamp((shakeUntil - clock) / math.max(shakeUntil - shakeStart, 0.01), 0, 1);
			const strength = shakePower * SHAKE_STUDS * left * left;
			humanoid.CameraOffset = done
				? Vector3.zero
				: new Vector3(
						math.noise(clock * SHAKE_SPEED, 0.37, 0) * 2 * strength,
						math.noise(clock * SHAKE_SPEED, 5.91, 0) * 2 * strength,
						0,
					);
		}
		if (done) {
			shaking?.Disconnect();
			shaking = undefined;
		}
	});
}

// ---------------------------------------------------------------- one attack

/** A few soft balls that swell and fade: smoke. */
function smoke(position: Vector3, color: Color3): void {
	for (let i = 0; i < 6; i++) {
		const offset = new Vector3(math.random(-10, 10) / 7, math.random(0, 14) / 10, math.random(-10, 10) / 7);
		flash(
			Enum.PartType.Ball,
			new Vector3(1.6, 1.6, 1.6),
			new CFrame(position.add(offset)),
			color,
			0.5,
			{ Size: new Vector3(4.2, 4.2, 4.2) },
			0.4,
		);
	}
}

const DASH_WAKE = {
	sword: [3.5, 7.8, 0.21],
	daggers: [2.4, 8.7, 0.17],
	spear: [2.1, 9.2, 0.2],
	scythe: [4.1, 8.1, 0.24],
} as const;

/** The dodge leaves a wake behind the runner. Its shape does not mark a strike. */
export function drawDodge(position: Vector3, way: Vector3, classId: WeaponClassId = "sword", backstep = false): void {
	if (isLessEffects() || way.Magnitude < 0.001) {
		return;
	}
	const palette: Palette = { core: COMBAT_COLORS.gold, edge: COMBAT_COLORS.energy };
	const [from, to, seconds] = DASH_WAKE[classId];
	pulseWeapon("charge");
	const start = CFrame.lookAt(position, position.sub(way));
	const feet = position.sub(new Vector3(0, 2.4, 0));
	const wake = start.mul(new CFrame(0, -0.5, 0.7)).mul(CFrame.Angles(0, -math.pi / 2, 0));
	flatSprite(
		backstep ? "crescent_slash_long" : "spark_streak",
		wake,
		from,
		to,
		weaponGlowTint(),
		seconds,
		wake.add(way.Unit.mul(3.2)),
	);
	flatSprite("thin_shockwave_ring", new CFrame(feet), 1.8, 3.2, ENERGY, 0.17);
	burstParticles(
		{ at: start, size: new Vector3(1.6, 0.6, 2), spread: 22, amount: 1 },
		[
			{ kind: "spark", count: 6 },
			{ kind: "mote", count: 4 },
		],
		palette,
	);
}

/** Weapon-space silhouettes only. Character motion belongs to the R15 clip. */
export function drawSpearStroke(facing: CFrame, action: "jab" | "cut" | "finisher" | "pierce", reach: number): void {
	if (isLessEffects()) return;
	const ahead = facing.mul(new CFrame(0, 0.6, -reach * 0.42));
	if (action === "cut") {
		const arc = ahead.mul(CFrame.Angles(0, math.rad(-20), math.rad(18)));
		flatSprite("crescent_slash_long", arc, reach * 0.37, reach * 0.55, ENERGY, 0.18);
		return;
	}
	if (action === "finisher") {
		const descending = ahead.mul(CFrame.Angles(0, 0, math.rad(72)));
		flatSprite(
			"crescent_slash_long",
			descending,
			reach * 0.45,
			reach * 0.73,
			ENERGY,
			0.23,
			descending.sub(new Vector3(0, 1.8, 0)),
		);
		return;
	}
	const pierce = action === "pierce";
	const span = reach * (pierce ? 0.72 : 0.38);
	const line = ahead.mul(CFrame.Angles(0, math.pi / 2, 0));
	const tip = line.add(facing.LookVector.mul(span * 0.22));
	flatSprite("spark_streak", line, span * 0.6, span, pierce ? CRIT_GOLD : ENERGY, pierce ? 0.21 : 0.13, tip);
	if (pierce) {
		const crossSection = ahead.mul(CFrame.Angles(math.rad(82), 0, 0));
		flatSprite(
			"thin_shockwave_ring",
			crossSection,
			1.4,
			4.2,
			ENERGY,
			0.2,
			crossSection.add(facing.LookVector.mul(span * 0.45)),
		);
	}
}
function drawSwing(draw: SwingDraw, facing: CFrame, fx: CombatFx, heavy: boolean): void {
	if (draw === "thrust") {
		drawSpearStroke(facing, heavy ? "finisher" : fx.step === 2 ? "cut" : "jab", fx.reach);
		return;
	}
	const side = fx.step % 2 === 0 ? -1 : 1;
	const turn = math.rad(18 * side);
	const at = facing.mul(new CFrame(0, 0.45, -fx.reach * 0.53)).mul(CFrame.Angles(0, turn, 0));
	const size = fx.reach * (heavy ? 1.06 : 0.7);
	const tint = (fx.userId === localPlayer.UserId ? ENERGY.Lerp(weaponGlowTint(), 0.38) : ENERGY).Lerp(WHITE, 0.22);
	if (draw === "wide_crescent") {
		const blade = at.mul(CFrame.Angles(0, 0, math.rad(heavy ? 64 : side * 16)));
		const finish = blade.mul(CFrame.Angles(0, math.rad(heavy ? 26 : side * 58), 0));
		flatSprite(
			"crescent_slash_long",
			blade,
			size * 0.76,
			size,
			tint,
			heavy ? 0.28 : 0.21,
			finish.add(new Vector3(0, heavy ? -1.6 : side * 0.55, 0)),
		);
		return;
	}
	if (draw === "crescent") {
		if (heavy) {
			const point = at.mul(CFrame.Angles(0, math.pi / 2 - turn, 0));
			flatSprite(
				"spark_streak",
				point,
				size * 0.52,
				size,
				CRIT_GOLD,
				0.16,
				point.add(facing.LookVector.mul(1.6)),
			);
		} else {
			const tilt = fx.step === 2 ? 48 : -12;
			const blade = at.mul(CFrame.Angles(0, 0, math.rad(tilt)));
			flatSprite(
				"crescent_slash_long",
				blade,
				size * 0.75,
				size,
				tint,
				0.17,
				blade.add(new Vector3(0, fx.step === 2 ? 1.15 : 0, 0)),
			);
		}
		return;
	}
	const blades = at.mul(CFrame.Angles(0, 0, math.rad(heavy ? 0 : side * 26)));
	flatSprite(
		heavy ? "cross_slash" : "dagger_pair_v2",
		blades,
		size * 0.71,
		size,
		heavy ? CRIT_GOLD : tint,
		heavy ? 0.18 : 0.12,
	);
	if (fx.step === 3 && !heavy) {
		const reverse = blades.mul(CFrame.Angles(0, math.pi, 0));
		flatSprite("crescent_slash_long", reverse, size * 0.48, size * 0.8, ENERGY, 0.16);
	}
}

/** What a blow is dressed in: the weapon's element and class, and a skill's own colours when it has them. */
interface Dress {
	readonly element: WeaponElement;
	readonly classId: WeaponClassId;
	readonly skillColor?: Rgb;
	readonly skillCore?: Rgb;
}

function paletteFor(dress: Dress): Palette {
	const base = paletteOf(dress.element, dress.classId);
	return { core: dress.skillCore ?? base.core, edge: dress.skillColor ?? base.edge };
}

const colorOf = (c: Rgb): Color3 => Color3.fromRGB(c[0], c[1], c[2]);

/** A broken wave expands once around the fighter. */
function impulse(centre: Vector3, radius: number): void {
	const ground = new CFrame(centre.add(new Vector3(0, 0.15, 0)));
	flatSprite("shockwave_burst_v2", ground, radius * 0.6, radius * 1.4, WHITE, 0.24);
}

/** A brief skill charge at the player's feet; does not advertise an attack area. */
export function drawSkillCharge(position: Vector3, slot: 0 | 1): void {
	if (isLessEffects()) return;
	const tint = weaponGlowTint();
	const at = new CFrame(position.sub(new Vector3(0, 2.45, 0)));
	flatSprite("shockwave_ring_v2", at, 2.4, 3.8, tint, 0.19);
	burstParticles(
		{ at: at.mul(CFrame.Angles(math.pi / 2, 0, 0)), size: new Vector3(1.7, 0.2, 1.7), spread: 32, amount: 1 },
		[{ kind: "mote", count: slot === 0 ? 4 : 6 }],
		{ core: COMBAT_COLORS.gold, edge: COMBAT_COLORS.shadow },
	);
}

/** The low wake expands as the raised cutting edge rolls across it. */
export function drawSpearSweep(facing: CFrame, reach: number, mine = true): void {
	if (isLessEffects()) return;
	const diameter = reach * 1.88;
	const edge = mine ? ENERGY.Lerp(weaponGlowTint(), 0.22) : ENERGY;
	const waist = facing.mul(new CFrame(0, -0.4, 0));
	const turn = waist.mul(CFrame.Angles(0, math.rad(68), 0));
	flatSprite(
		"crescent_slash_long",
		turn,
		diameter,
		diameter,
		ENERGY,
		0.29,
		turn.mul(CFrame.Angles(0, math.rad(90), 0)),
	);
	if (!mine) return;

	const start = turn.mul(CFrame.Angles(math.rad(-12), 0, math.rad(16)));
	flatSprite(
		"crescent_slash_long",
		start,
		diameter * 0.82,
		diameter * 0.82,
		edge.Lerp(CRIT_GOLD, 0.6),
		0.22,
		start.mul(CFrame.Angles(0, math.rad(70), 0)),
	);
	const wake = waist.mul(new CFrame(0, -1.65, 0));
	flatSprite("spear_rune_ring", wake, diameter, diameter, ENERGY, 0.36);
}

/** A waist-high spiral follows the sweep, then a thinner wake rolls out at foot level. */
function drawSpin(facing: CFrame, feet: Vector3, reach: number, mine: boolean): void {
	const at = facing.mul(new CFrame(0, -0.25, 0));
	const size = reach * 1.8;
	flatSprite(
		"crescent_slash_long",
		at.mul(CFrame.Angles(0, math.rad(-70), 0)),
		size * 0.72,
		size,
		ENERGY,
		0.32,
		at.mul(CFrame.Angles(0, math.rad(60), 0)),
	);
	if (mine) {
		task.delay(0.055, () => {
			const wake = new CFrame(feet.add(new Vector3(0, 0.12, 0)));
			flatSprite(
				"crescent_slash_long",
				wake.mul(CFrame.Angles(0, math.pi, 0)),
				size * 0.58,
				size,
				CRIT_GOLD,
				0.25,
				wake.mul(CFrame.Angles(0, math.rad(280), 0)),
			);
		});
	}
}

/**
 * What only the strong moments of the attacker's own blows add: a fan of streaks and a round pulse for a finisher and the
 * skills, a thin fan along the path for the dashes. Nothing for a light hit, nothing with fewer effects, nothing for other
 * players (their blows already cost particles).
 */
function accentFx(facing: CFrame, fx: CombatFx, dress: Dress, heavy: boolean): void {
	if (isLessEffects()) {
		return;
	}
	const palette = paletteFor(dress);
	const feet = facing.Position.sub(new Vector3(0, 2.5, 0));
	if (fx.look === "swing") {
		if (heavy && dress.classId !== "spear") {
			impulse(feet, fx.reach * 0.55);
		}
	} else if (fx.look === "lunge" || fx.look === "wave") {
		if (dress.classId === "spear") return;
		const streak = facing.mul(new CFrame(0, 0.15, -fx.reach * 0.55));
		flatSprite("speed_lines", streak, fx.reach * 0.5, fx.reach * 0.9, colorOf(palette.core), 0.17);
	} else if (fx.look !== "spin") {
		impulse(feet, fx.reach * 0.75);
	}
}

/**
 * Particles left in the air by the swing or the skill, shaped like it: along the arc, along a line (the spear, the shadow
 * step, the blade wave), in a wedge (the flurry, the reap) or in a dome round the fighter. Other players get half as
 * many, a finisher almost twice.
 */
function dressSwing(draw: SwingDraw, facing: CFrame, fx: CombatFx, dress: Dress, heavy: boolean, mine: boolean): void {
	const look = ELEMENT_LOOKS[dress.element];
	const palette = paletteFor(dress);
	const amount = (mine ? 1 : 0.5) * (heavy ? 1.8 : 1);
	const chordOf = (share: number) =>
		math.min(2 * fx.reach * math.sin(math.rad(math.min(fx.arc, 180)) / 2) * share, fx.reach * 1.8);
	if (fx.look === "lunge" || fx.look === "wave") {
		// A line along the path: the shadow step leaves violet smoke at both ends, the wave a streak of sparks.
		const mid = facing.mul(new CFrame(0, 0.5, -fx.reach / 2));
		burstParticles(
			{ at: mid, size: new Vector3(0.6, 0.6, fx.reach), spread: 14, amount: amount * 1.3 },
			[
				{ kind: "spark", count: 6 },
				{ kind: "mote", count: 6 },
			],
			palette,
		);
		if (fx.look === "lunge" && dress.classId !== "spear") {
			const start = facing.Position.sub(new Vector3(0, 2.2, 0));
			const arrival = start.add(facing.LookVector.mul(fx.reach));
			for (const spot of [start, arrival]) {
				burstParticles(
					{
						at: CFrame.lookAt(spot, spot.add(new Vector3(0, 1, 0))),
						size: new Vector3(2, 0.3, 2),
						spread: 40,
						amount,
					},
					[{ kind: "smoke", count: 4 }],
					palette,
				);
			}
		}
		return;
	}
	if (fx.look === "spin" && fx.arc < 340) {
		// A wedge: the real zone of the flurry or the reap, sparks and motes thrown across it.
		const at = facing.mul(new CFrame(0, 0.6, -fx.reach * 0.55));
		burstParticles(
			{ at, size: new Vector3(math.max(chordOf(0.8), 1), 0.3, fx.reach * 0.5), spread: 30, amount: amount * 1.3 },
			[
				{ kind: "spark", count: 9 },
				{ kind: "mote", count: 6 },
			],
			palette,
		);
		return;
	}
	if (fx.look !== "swing") {
		// Any other skill: a dome of the element's particles lifting from the ground round the fighter.
		const ground = facing.Position.sub(new Vector3(0, 2.4, 0));
		const side = math.min(fx.reach * 1.4, 30);
		burstParticles(
			{
				at: CFrame.lookAt(ground, ground.add(new Vector3(0, 1, 0))),
				size: new Vector3(side, 0.3, side),
				spread: 35,
				amount: amount * 1.6,
			},
			[...look.swing, ...look.hit],
			palette,
		);
		return;
	}
	if (draw === "thrust") {
		if (!heavy) return;
		const mid = facing.mul(new CFrame(0, 0.4, -fx.reach / 2));
		burstParticles({ at: mid, size: new Vector3(0.4, 0.4, fx.reach), spread: 10, amount }, look.swing, palette);
		return;
	}
	const at = facing.mul(new CFrame(0, 0.6, -fx.reach * 0.7));
	burstParticles(
		{ at, size: new Vector3(math.max(chordOf(0.9), 1), 0.3, 0.3), spread: 26, amount },
		look.swing,
		palette,
	);
}

/** The particles thrown off an enemy that was hit, away from the attacker; a crit throws more. */
function dressHit(position: Vector3, away: Vector3, dress: Dress, crit: boolean, heavy: boolean): void {
	const look = ELEMENT_LOOKS[dress.element];
	const centre = position.add(new Vector3(0, 1, 0));
	const direction = away.add(new Vector3(0, 0.35, 0));
	burstParticles(
		{
			at: CFrame.lookAt(centre, centre.add(direction)),
			size: new Vector3(1, 1, 1),
			spread: 55,
			amount: crit ? 1.8 : heavy ? 1.4 : 1,
		},
		look.hit,
		paletteFor(dress),
	);
}

/**
 * Draws a blow. `swingSeconds` is the attacker's own swing time (haste included): it limits how long the hit pause may
 * last, so a fast class is never frozen through its next swing. Unknown = the class's plain swing time.
 */
export function drawAttack(fx: CombatFx, swingSeconds?: number): void {
	const attacker = Players.GetPlayerByUserId(fx.userId);
	const root = attacker?.Character?.FindFirstChild("HumanoidRootPart");
	if (root === undefined || !root.IsA("BasePart")) {
		return;
	}
	const weapon = findWeapon(fx.weapon);
	// A skill with its own look (the dagger flurry, the shadow step) is drawn in its icon's colours, not the weapon's.
	const skillLook = weapon === undefined ? undefined : skillLookOf(weapon.class, fx.look);
	const daggerSkill = weapon?.class === "daggers";
	const rgb = skillLook?.color ?? weapon?.color ?? [255, 255, 255];
	const color = Color3.fromRGB(rgb[0], rgb[1], rgb[2]);
	const position = root.Position;
	const mine = fx.userId === localPlayer.UserId;
	const clipDrawsBlade = mine && fx.look === "swing" && isClipPlaying();
	const camera = Workspace.CurrentCamera;
	if (
		!mine &&
		(isLessEffects() ||
			(camera !== undefined && camera.CFrame.Position.sub(position).Magnitude > REMOTE_FX_DISTANCE))
	) {
		return;
	}
	const aim = fx.aim ?? new Vector3(root.CFrame.LookVector.X, 0, root.CFrame.LookVector.Z).Unit;
	const facing = CFrame.lookAt(position, position.add(aim));
	const feet = position.sub(new Vector3(0, 2.6, 0));
	// Which beat of THIS class's combo it is: only its last hit is the heavy one (the dagger combo has four hits).
	const weaponClass = weapon === undefined ? undefined : WEAPON_CLASSES[weapon.class];
	const beat = swingBeatOf(fx.step, weaponClass === undefined ? 3 : weaponClass.combo.size());
	const heavy = beat === "last";
	const localSpear = mine && weapon?.class === "spear";

	if (!isLessEffects()) {
		if (fx.look === "swing") {
			// The local spear's cast starts on its pose marker. This packet still supplies the contact.
			if (!localSpear) {
				const draw = weapon === undefined ? "crescent" : CLASS_FEEL[weapon.class].draw;
				if (!clipDrawsBlade) {
					drawSwing(draw, facing, fx, heavy);
				} else if (!heavy) {
					afterMarker("Swing", MAX_IMPACT_WAIT, () => drawSwing(draw, facing, fx, heavy));
				}
			}
		} else if (fx.look === "spin") {
			// A skill that does not reach all round (the scythe's reap, the dagger flurry) shows only its real wedge.
			const wedge = fx.arc < 340;
			if (!wedge) {
				if (weapon?.class !== "spear") drawSpin(facing, feet, fx.reach, mine);
				else if (!mine) drawSpearSweep(facing, fx.reach, false);
			} else if (daggerSkill) {
				const fan = facing.mul(new CFrame(0, 0.45, -fx.reach * 0.5));
				flatSprite("skill_q_fan_v2", fan, fx.reach * 0.54, fx.reach, ENERGY, 0.23);
				if (mine) {
					task.delay(0.085, () =>
						flatSprite("cross_slash", fan, fx.reach * 0.42, fx.reach * 0.68, CRIT_GOLD, 0.15),
					);
				}
			} else {
				const core = ENERGY.Lerp(WHITE, 0.18);
				slash(facing, fx.reach, fx.arc, core, 1, 1, 0.31, "crescent_slash_long");
				if (mine) {
					const rise = facing
						.mul(new CFrame(0, -0.5, -fx.reach * 0.28))
						.mul(CFrame.Angles(0, 0, math.rad(-24)));
					flatSprite(
						"scythe_hook_v2",
						rise,
						fx.reach * 0.57,
						fx.reach * 0.82,
						COMBAT_VIOLET.Lerp(core, 0.53),
						0.25,
						rise.add(new Vector3(0, 1.15, 0)),
					);
				}
			}
		} else if (fx.look === "slam") {
			sprite("energy_swirl", feet, color, math.min(fx.reach, 9), 0.28);
		} else if (fx.look === "wave") {
			const start = facing.mul(new CFrame(0, 0.15, -2));
			const arrive = facing.mul(new CFrame(0, 0.15, -fx.reach));
			flatSprite("crescent_slash_long", start, 3.8, 7, ENERGY.Lerp(WHITE, 0.22), 0.27, arrive);
			if (mine) {
				const lower = new Vector3(0, 0.46, 0);
				flatSprite(
					"crescent_slash_long",
					start.sub(lower),
					4.3,
					7.7,
					COMBAT_VIOLET.Lerp(ENERGY, 0.43),
					0.31,
					arrive.sub(lower),
				);
			}
		} else if (fx.look === "lunge") {
			if (weapon?.class === "spear") {
				if (!mine) drawSpearStroke(facing, "pierce", fx.reach);
			} else {
				const streak = facing.mul(new CFrame(0, 0.45, -fx.reach * 0.37)).mul(CFrame.Angles(0, math.pi / 2, 0));
				flatSprite("spark_streak", streak, fx.reach * 0.46, fx.reach * 0.72, CRIT_GOLD, 0.2);
			}
			if (daggerSkill && !isLessEffects()) {
				// The shadow step leaves a dark wake. A paired edge resolves at the end of the server-shaped strike.
				const arrival = position.add(aim.mul(fx.reach));
				sprite("skill_e_vortex_v2", position, ENERGY, 5, 0.24);
				sprite("soft_smoke_puff", arrival, color, 5, 0.28);
				const exit = CFrame.lookAt(arrival, arrival.add(aim)).mul(CFrame.Angles(0, math.rad(-24), 0));
				flatSprite("cross_slash", exit, 2.4, 4.6, CRIT_GOLD, 0.19);
			}
		} else if (fx.look === "bolt") {
			for (const hit of fx.hits) {
				bolt(position.add(new Vector3(0, 2, 0)), hit.position, color);
			}
			spark(position.add(aim.mul(3)), color, 4);
		} else if (weapon?.class === "scythe" && fx.look === "storm") {
			// A harvest draws energy inward along the confirmed contacts.
			const centre = position.add(new Vector3(0, 0.8, 0));
			sprite("skill_e_vortex_v2", centre, ENERGY, 5, 0.26);
			for (let i = 0; i < math.min(fx.hits.size(), 3); i++) {
				const spot = fx.hits[i].position;
				task.delay(i * 0.035, () => {
					if (isLessEffects()) return;
					const direction = centre.sub(spot);
					if (direction.Magnitude < 0.1) return;
					const start = CFrame.lookAt(spot, centre).mul(CFrame.Angles(0, math.pi / 2, 0));
					flatSprite("crystal_shard", start, 3.8, 1.1, CRIT_GOLD, 0.2, start.add(direction));
				});
			}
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
	}

	const dress: Dress = {
		element: weapon?.element ?? "none",
		classId: weapon?.class ?? "sword",
		skillColor: skillLook?.color,
		skillCore: skillLook?.core,
	};
	if (!clipDrawsBlade)
		dressSwing(
			weaponClass === undefined || weapon === undefined ? "crescent" : CLASS_FEEL[weapon.class].draw,
			facing,
			fx,
			dress,
			heavy,
			mine,
		);
	if (mine && !clipDrawsBlade) {
		accentFx(facing, fx, dress, heavy);
	}

	// Numbers and shake only for the attacker: six players' numbers would cover a phone screen.
	if (!mine) {
		return;
	}
	// The blow is felt when the clip lands it ("Hit" marker), not when the server's answer arrives (it is usually early),
	// but never later than a short beat.
	const land = () => {
		if (clipDrawsBlade && heavy && weapon !== undefined && !isLessEffects()) {
			const draw = CLASS_FEEL[weapon.class].draw;
			if (!localSpear) drawSwing(draw, facing, fx, true);
			dressSwing(draw, facing, fx, dress, true, true);
			accentFx(facing, fx, dress, true);
		}
		feelImpact(
			fx,
			color,
			heavy,
			weaponClass === undefined || weapon === undefined
				? undefined
				: { classId: weapon.class, beat, swingSeconds: swingSeconds ?? weaponClass.swingSeconds },
			dress,
		);
	};
	afterMarker("Hit", clipDrawsBlade ? (weaponClass?.swingSeconds ?? MAX_IMPACT_WAIT) : MAX_IMPACT_WAIT, land);
}

/** The longest the felt impact is held back to meet the animation. */
const MAX_IMPACT_WAIT = 0.3;

/** Numbers, sparks, sound, shake, field of view punch, hit stop and the enemy's flash: the moment a blow lands. */
/** What a skill leaves on the enemy it hits, in the skill's colour. At most a few enemies get it (phones). */
function skillHitFx(look: CombatFx["look"], position: Vector3, color: Color3, classId: WeaponClassId): void {
	if (look === "spin" && classId === "daggers") {
		// Two small crossed cuts: the flurry's claws landing.
		for (const tilt of [25, -25]) {
			slash(
				new CFrame(position).mul(CFrame.Angles(0, math.random() * 2 * math.pi, math.rad(tilt))),
				3.2,
				110,
				color,
				tilt > 0 ? 1 : -1,
				1.1,
			);
		}
	} else if (look === "lunge" && classId === "daggers") {
		// The shadow stepping through: smoke on the enemy.
		smoke(position, color);
		sprite("soft_smoke_puff", position, color, 7, 0.4);
	} else if (look !== "lunge") {
		ring(position.sub(new Vector3(0, 2.5, 0)), 4, color, 0.3);
	}
}

/** Chips in the enemy's own colour (stone, crystal, embers, goo), so different enemies feel different to hit. */
function enemyHitFx(enemy: string | undefined, position: Vector3): void {
	const look = enemy === undefined ? undefined : ENEMY_HIT_LOOKS[enemy];
	if (look === undefined || isLessEffects()) {
		return;
	}
	const color = Color3.fromRGB(look.color[0], look.color[1], look.color[2]);
	spark(position.add(new Vector3(0, 1, 0)), color, 3 * look.burst);
	if (look.ring) {
		ring(position.sub(new Vector3(0, 2.5, 0)), 3.5 * look.burst, color, 0.25);
	}
}

/** Limit per-hit decoration so a wide attack in a crowd only adds a handful of effects. */
const MAX_HIT_ACCENTS = 4;

/** What a plain swing needs to be felt per class. Undefined for a skill or an unknown weapon. */
interface SwingInfo {
	readonly classId: WeaponClassId;
	readonly beat: SwingBeat;
	readonly swingSeconds: number;
}

function feelImpact(fx: CombatFx, color: Color3, heavy: boolean, swing: SwingInfo | undefined, dress: Dress): void {
	const critical = fx.hits.find((hit) => hit.crit);
	const primary = critical ?? fx.hits[0];
	if (primary === undefined) return;
	const crit = critical !== undefined;
	// A skill hits in its own colour: the number, the burst on the enemy and the glow of the enemy; a plain swing stays white.
	const skill = fx.look !== "swing";
	const reduced = isLessEffects();
	let accents = 0;
	const palette = paletteFor(dress);
	const contactColor = WHITE.Lerp(weaponGlowTint(), 0.28);
	pulseWeapon(crit ? "critical" : heavy || skill ? "impact" : "tap");
	for (const hit of fx.hits) {
		damageNumber(hit.position, hit.damage, hit.crit, skill ? color : undefined);
		if (reduced || (hit !== primary && (!skill || accents >= MAX_HIT_ACCENTS - 1))) {
			continue;
		}
		if (hit !== primary) accents++;
		const strong = hit === primary && (crit || heavy || skill);
		const spear = dress.classId === "spear";
		const accent = hit.crit ? CRIT_GOLD : contactColor;
		sprite(
			"hit_flash_glow",
			hit.position,
			accent,
			strong ? (spear ? 6.4 : 5) : 1.8,
			strong ? (spear ? 0.12 : 0.16) : 0.065,
		);
		if (hit === primary && (crit || heavy || skill)) {
			const diameter = spear ? (hit.crit ? 11 : 8.5) : hit.crit ? 9 : heavy ? 7.5 : 5.2;
			flatSprite(
				spear ? "spear_rune_ring" : "shockwave_ring_v2",
				new CFrame(hit.position.sub(new Vector3(0, 2.2, 0))),
				spear ? diameter : diameter * 0.45,
				diameter,
				accent,
				spear ? 0.26 : 0.2,
			);
		}
		if (strong && (heavy || fx.look === "slam")) {
			sprite("crystal_shard", hit.position.sub(new Vector3(0, 1.3, 0)), ENERGY, 3.5, 0.18);
		}
		if (strong) {
			const direction = fx.aim ?? new Vector3(0, 0, -1);
			const sparks = CFrame.lookAt(hit.position, hit.position.add(direction)).mul(
				CFrame.Angles(0, math.pi / 2, 0),
			);
			// A spear's strongest contact follows the line of the point; other classes fan sparks around the contact.
			if (spear && (fx.look === "lunge" || fx.look === "swing")) {
				flatSprite("directional_sparks_v2", sparks, 6.4, 6.4, accent, 0.18);
			} else if (spear) {
				flatSprite("directional_sparks_v2", sparks, 4.5, 4.5, accent, 0.13);
			} else {
				flatSprite("directional_sparks_v2", sparks, 2.5, 4.5, accent, 0.12);
			}
			if (hit.crit)
				sprite(spear ? "spear_gold_impact" : "critical_gold_v2", hit.position, WHITE, spear ? 12 : 6, 0.21);
			if (spear && fx.look === "spin") {
				const contact = hit.position.add(new Vector3(0, 0.55, 0));
				sprite("spear_vortex", contact, WHITE, 14.5, 0.35);
				sprite("directional_sparks_v2", contact, hit.crit ? CRIT_GOLD : WHITE, 9.5, 0.18);
			}
			dressHit(hit.position, direction, dress, hit.crit, heavy);
		}
		if (!strong || !skill) {
			continue;
		}
		enemyHitFx(hit.enemy, hit.position);
		sprite("hit_flash_glow", hit.position, colorOf(palette.edge), 5, 0.16);
		if (skill && !spear && !hit.crit && !heavy) {
			skillHitFx(fx.look, hit.position, color, dress.classId);
		}
	}
	// A crit changes the sound and the sparks, but only the combo's last hit or a skill moves the camera: crits are
	// frequent, and a camera that jumps on each of them tires the eyes.
	// A plain swing feels like its class; a skill keeps the feel of its look.
	const feel =
		fx.look === "swing" && swing !== undefined
			? swingFeel(swing.classId, swing.beat, swing.swingSeconds)
			: feelOf(fx.look, heavy);
	// A free slot (no sound picked yet) falls back to the old shared hit sound, so nothing goes silent.
	if (crit) {
		playCombatContact("crit");
	} else if (skill) {
		playCombatContact("hitSkill", SOUNDS.hitHeavy.assetId !== "" ? "hitHeavy" : "hit");
	} else {
		playCombatContact(heavy ? "hitHeavy" : "hitLight");
	}
	if (fx.look !== "swing" || heavy) {
		shake(feel.shake, feel.shakeSeconds);
	}
	if (!isLessEffects()) {
		const pause = crit ? math.max(feel.hitStop, 0.035) : feel.hitStop;
		freezeClip(math.min(pause, MAX_HIT_STOP));
	}
	punchFov(feel.fov, feel.fovSeconds);
	flashEnemies([primary.position], feel.flash, crit ? CRIT_GOLD : skill ? color : contactColor);
}

/** Fire is ground that burns; a warning never draws more than this many discs of it. */
const MAX_FIRE_DISCS = 6;

/** A lane: one outline box and a box that grows along it, so the hit lands when it reaches the end. */
function drawLane(first: Vector3, last: Vector3, radius: number, seconds: number, color: Color3): void {
	const box = laneBox({ x: first.X, z: first.Z }, { x: last.X, z: last.Z }, radius);
	if (box === undefined) {
		return;
	}
	const floorY = first.Y - 2.9;
	const dir = new Vector3(box.dir.x, 0, box.dir.z);
	const start = new Vector3(box.start.x, floorY, box.start.z);
	const aim = (at: Vector3) => CFrame.lookAt(at, at.add(dir));
	const edge = takePart();
	edge.Shape = Enum.PartType.Block;
	edge.Size = new Vector3(box.width, 0.1, box.length);
	edge.CFrame = aim(start.add(dir.mul(box.length / 2)));
	edge.Color = color;
	edge.Transparency = 0.8;
	edge.Parent = Workspace.Terrain;
	const fill = takePart();
	fill.Shape = Enum.PartType.Block;
	fill.Size = new Vector3(box.width, 0.14, 0.5);
	fill.CFrame = aim(start.add(dir.mul(0.25)));
	fill.Color = color;
	fill.Transparency = 0.45;
	fill.Parent = Workspace.Terrain;
	TweenService.Create(fill, new TweenInfo(seconds, Enum.EasingStyle.Linear), {
		Size: new Vector3(box.width, 0.14, box.length),
		CFrame: aim(start.add(dir.mul(box.length / 2))),
	}).Play();
	// A moment after the tween ends, so a late step never touches a part that was already reused.
	task.delay(seconds + 0.02, () => {
		give(edge);
		give(fill);
		spark(start.add(dir.mul(box.length)).add(new Vector3(0, 1.5, 0)), color, radius);
	});
}

/** Ground that burns for the whole time: an outline and a steady glow that fades, not a fill that ends in one hit. */
function drawFire(points: ReadonlyArray<Vector3>, radius: number, seconds: number): void {
	const orange = Color3.fromRGB(255, 130, 40);
	for (let index = 0; index < points.size(); index++) {
		const point = points[index];
		if (index >= MAX_FIRE_DISCS) {
			break;
		}
		const floor = point.sub(new Vector3(0, 2.9, 0));
		const disc = takePart();
		disc.Shape = Enum.PartType.Cylinder;
		disc.Size = new Vector3(0.14, radius * 2, radius * 2);
		disc.CFrame = flat(floor);
		disc.Color = orange;
		disc.Transparency = 0.55;
		disc.Parent = Workspace.Terrain;
		TweenService.Create(disc, new TweenInfo(seconds, Enum.EasingStyle.Linear), { Transparency: 0.95 }).Play();
		task.delay(seconds + 0.02, () => give(disc));
	}
}

/**
 * The red warning: a circle (an outline at full size and a disc that fills it exactly when the hit lands), a lane of one
 * box, or the fire a bomb leaves.
 */
export function drawWarning(
	points: ReadonlyArray<Vector3>,
	radius: number,
	seconds: number,
	shape: TelegraphShape = "circle",
): void {
	const red = Color3.fromRGB(255, 50, 60);
	if (shape === "lane" && points.size() >= 2) {
		drawLane(points[0], points[points.size() - 1], radius, seconds, red);
		return;
	}
	if (shape === "fire") {
		drawFire(points, radius, seconds);
		return;
	}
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
		task.delay(seconds + 0.02, () => {
			give(edge);
			give(fill);
			if (index % burstEvery === 0) {
				spark(floor.add(new Vector3(0, 1.5, 0)), red, radius);
			}
		});
	});
}
