import { ReplicatedStorage, Workspace } from "@rbxts/services";
import { isLessEffects } from "client/features/settings";
import type { WeaponClassId } from "shared/config/combat/weapons";

type Strike =
	| "Jab"
	| "Sweep"
	| "Cleave"
	| "Spiral"
	| "Volley"
	| "Harvest"
	| "Void"
	| "Wave"
	| "Cross"
	| "Flurry"
	| "Shatter"
	| "Roll"
	| "Blink"
	| "Critical";
const combos: Record<WeaponClassId, Strike[]> = {
	spear: ["Jab", "Sweep", "Spiral"],
	scythe: ["Sweep", "Sweep", "Cleave"],
	sword: ["Sweep", "Sweep", "Cleave"],
	daggers: ["Cross", "Cross", "Void", "Flurry"],
};
const skills: Record<WeaponClassId, readonly [Strike, Strike]> = {
	spear: ["Volley", "Harvest"],
	scythe: ["Harvest", "Blink"],
	sword: ["Shatter", "Wave"],
	daggers: ["Void", "Cross"],
};
const free = new Map<Strike, Model[]>();
let active = 0;

export function showStrike(name: Strike, at: CFrame): void {
	const camera = Workspace.CurrentCamera;
	if (isLessEffects() || active >= 14 || (camera && camera.CFrame.Position.sub(at.Position).Magnitude > 80)) return;
	let cache = free.get(name);
	if (!cache) {
		cache = [];
		free.set(name, cache);
	}
	let model = cache.pop();
	if (!model) {
		const template = ReplicatedStorage.FindFirstChild("CombatScenes")
			?.FindFirstChild("Strikes")
			?.FindFirstChild(name);
		if (!template?.IsA("Model")) return;
		model = template.Clone();
	}
	const item = model;
	active++;
	item.PivotTo(at);
	item.Parent = Workspace.Terrain;
	task.delay(name === "Critical" ? 0.11 : name === "Jab" || name === "Cross" ? 0.14 : 0.22, () => {
		active--;
		item.Parent = undefined;
		if (cache.size() < 2) cache.push(item);
		else item.Destroy();
	});
}

export function showCombo(classId: WeaponClassId, step: number, at: CFrame): void {
	const combo = combos[classId];
	const shape = combo[step - 1];
	if (!shape) return;
	const tilt = classId === "sword" && step === 2 ? 42 : step === 2 ? -14 : 0;
	showStrike(shape, at.mul(CFrame.Angles(0, 0, math.rad(tilt))));
	if (classId === "sword" && step === combo.size()) showStrike("Jab", at);
	if (classId === "daggers" && step === combo.size()) showStrike("Shatter", at);
}

export function showCast(classId: WeaponClassId, slot: 0 | 1, at: CFrame): void {
	showStrike(skills[classId][slot], at);
	if (classId === "spear" && slot === 1) showStrike("Shatter", at);
	if (classId === "daggers" && slot === 1) showStrike("Blink", at);
}
