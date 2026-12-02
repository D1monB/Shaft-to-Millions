// World and zone gates, and the one "next goal" below ground. Pure: callers pass a plain snapshot of the player.
import { WORLDS, WorldDef, ZoneDef } from "shared/config/world/worlds";

export interface WorldSnapshot {
	readonly money: number;
	/** Lifetime earnings: never goes down. */
	readonly totalEarned: number;
	readonly miningPower: number;
	/** World ids and zone ids already paid for. */
	readonly openedWorlds: ReadonlyArray<string>;
	readonly openedZones: ReadonlyArray<string>;
}

export function findWorld(id: unknown): WorldDef | undefined {
	return WORLDS.find((world) => world.id === id);
}

export function findZone(id: unknown): { world: WorldDef; zone: ZoneDef; index: number } | undefined {
	for (const world of WORLDS) {
		for (let index = 0; index < world.zones.size(); index++) {
			if (world.zones[index].id === id) {
				return { world, zone: world.zones[index], index };
			}
		}
	}
	return undefined;
}

export function isWorldOpen(snapshot: WorldSnapshot, id: string): boolean {
	// The first world is everybody's from the start.
	return id === WORLDS[0].id || snapshot.openedWorlds.includes(id);
}

export function isZoneOpen(snapshot: WorldSnapshot, id: string): boolean {
	const found = findZone(id);
	if (found === undefined || !isWorldOpen(snapshot, found.world.id)) {
		return false;
	}
	return found.index === 0 || snapshot.openedZones.includes(id);
}

export type GateCheck = "ok" | "unknown" | "open" | "previous" | "earned" | "power" | "money";

export function checkWorld(snapshot: WorldSnapshot, id: string): GateCheck {
	const index = WORLDS.findIndex((world) => world.id === id);
	if (index < 0) {
		return "unknown";
	}
	const world = WORLDS[index];
	if (isWorldOpen(snapshot, id)) {
		return "open";
	}
	if (!isWorldOpen(snapshot, WORLDS[index - 1].id)) {
		return "previous";
	}
	// Written as "not enough" turned around, so NaN never passes a gate.
	if (!(snapshot.totalEarned >= world.earnedGate)) {
		return "earned";
	}
	if (!(snapshot.miningPower >= world.zones[0].miningPower)) {
		return "power";
	}
	return snapshot.money >= world.price ? "ok" : "money";
}

export function checkZone(snapshot: WorldSnapshot, id: string): GateCheck {
	const found = findZone(id);
	if (found === undefined) {
		return "unknown";
	}
	if (isZoneOpen(snapshot, id)) {
		return "open";
	}
	if (!isWorldOpen(snapshot, found.world.id) || !isZoneOpen(snapshot, found.world.zones[found.index - 1].id)) {
		return "previous";
	}
	if (!(snapshot.miningPower >= found.zone.miningPower)) {
		return "power";
	}
	return snapshot.money >= found.zone.price ? "ok" : "money";
}

export interface WorldGoal {
	readonly kind: "zone" | "world";
	readonly id: string;
	readonly price: number;
	readonly check: GateCheck;
	/** 0..1 toward the thing still missing. */
	readonly progress: number;
}

function share(have: number, wanted: number): number {
	return wanted <= 0 ? 1 : have === have ? math.clamp(have / wanted, 0, 1) : 0;
}

/**
 * The single next thing to open: the first closed zone of the open worlds in order, otherwise the next world.
 * Undefined when everything is open.
 */
export function nextWorldGoal(snapshot: WorldSnapshot): WorldGoal | undefined {
	for (const world of WORLDS) {
		if (!isWorldOpen(snapshot, world.id)) {
			const check = checkWorld(snapshot, world.id);
			const progress =
				check === "earned"
					? share(snapshot.totalEarned, world.earnedGate)
					: check === "power"
						? share(snapshot.miningPower, world.zones[0].miningPower)
						: share(snapshot.money, world.price);
			return { kind: "world", id: world.id, price: world.price, check, progress };
		}
		for (const zone of world.zones) {
			if (!isZoneOpen(snapshot, zone.id)) {
				const check = checkZone(snapshot, zone.id);
				const progress =
					check === "power"
						? share(snapshot.miningPower, zone.miningPower)
						: share(snapshot.money, zone.price);
				return { kind: "zone", id: zone.id, price: zone.price, check, progress };
			}
		}
	}
	return undefined;
}

export function worldOfMaterial(material: string): WorldDef | undefined {
	return WORLDS.find((world) => world.zones.some((zone) => zone.materials.includes(material)));
}

/**
 * For the save migration later: what a player of the old vertical shaft keeps open, by their deepest layer (1..5).
 * Generous on purpose: nobody may lose a place they had reached.
 */
export function zonesForOldLayer(layer: number): { worlds: string[]; zones: string[] } {
	const deepest = layer === layer ? math.clamp(math.floor(layer), 1, 5) : 1;
	const worlds = ["mines"];
	const zones = ["mines_1", "mines_2"];
	if (deepest >= 3) {
		zones.push("mines_3");
	}
	if (deepest >= 4) {
		worlds.push("caverns");
		zones.push("caverns_1");
	}
	if (deepest >= 5) {
		zones.push("caverns_2");
	}
	return { worlds, zones };
}
