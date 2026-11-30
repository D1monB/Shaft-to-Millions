// CONTENT PACK, not wired yet (decision 078). Three short quest chains per world that walk the player into the
// combat caves and the secret rooms. Fixed rewards.
import { WORLDS, Named, WorldDef } from "./worlds";

export type ExpeditionEvent = "mine" | "defeat" | "solve" | "reach";

export interface ExpeditionStep {
	readonly event: ExpeditionEvent;
	/** mine: material id. defeat: creature id. solve: secret id. reach: zone id. */
	readonly target: string;
	readonly count: number;
}

export interface ExpeditionDef {
	readonly id: string;
	readonly world: string;
	readonly name: Named;
	readonly steps: ReadonlyArray<ExpeditionStep>;
	/** Multiplied by the world's tier when wired; the artifact comes from config/artifacts.ts (source "quest"). */
	readonly essence: number;
}

const step = (event: ExpeditionEvent, target: string, count = 1): ExpeditionStep => ({ event, target, count });

/** The secret room each world's second chain leads to. */
const CHAIN_SECRET: { readonly [world: string]: string } = {
	mines: "mines_cart_vault",
	caverns: "caverns_song",
	depths: "depths_sprouts",
	civilization: "civilization_pillars",
	magma: "magma_stones",
	frozen: "frozen_slide",
	core: "core_beams",
};

/** The same three shapes in every world: learn, explore, prove yourself. */
function chainsOf(world: WorldDef, tier: number): ExpeditionDef[] {
	const [first, second, third] = world.zones;
	const [small, flyer, brute] = world.enemies;
	return [
		{
			id: `${world.id}_q1`,
			world: world.id,
			name: { en: "First Steps", uk: "Перші кроки" },
			steps: [step("mine", first.materials[0], 40), step("defeat", small.id, 6), step("reach", second.id)],
			essence: 10 * tier,
		},
		{
			id: `${world.id}_q2`,
			world: world.id,
			name: { en: "What Hides Below", uk: "Що ховається внизу" },
			steps: [
				step("defeat", flyer.id, 8),
				step("solve", CHAIN_SECRET[world.id]),
				step("mine", second.materials[0], 60),
			],
			essence: 18 * tier,
		},
		{
			id: `${world.id}_q3`,
			world: world.id,
			name: { en: "The Warden", uk: "Вартовий" },
			steps: [step("reach", third.id), step("defeat", brute.id, 5), step("defeat", world.miniBoss.id)],
			essence: 30 * tier,
		},
	];
}

function buildAll(): ExpeditionDef[] {
	const all: ExpeditionDef[] = [];
	WORLDS.forEach((world, index) => {
		for (const chain of chainsOf(world, index + 1)) {
			all.push(chain);
		}
	});
	return all;
}

// After buildAll: in Luau a function cannot be called above the line that defines it.
export const EXPEDITIONS: ReadonlyArray<ExpeditionDef> = buildAll();
