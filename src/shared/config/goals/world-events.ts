// CONTENT PACK, not wired yet (decision 078). One five-minute event per world, on a fixed clock that every server
// shares, so a missed one always comes back. No exclusive items.
import type { Named, WorldId } from "../world/worlds";

export interface WorldEventDef {
	readonly id: string;
	readonly world: WorldId;
	readonly name: Named;
	readonly text: Named;
	/** The event starts every this many minutes, shifted by `offset`, so worlds do not all start together. */
	readonly everyMinutes: number;
	readonly offsetMinutes: number;
	readonly durationMinutes: number;
	/** Multipliers while it runs. */
	readonly mutations: number;
	readonly ore: number;
}

function worldEvent(
	world: WorldId,
	offsetMinutes: number,
	en: string,
	uk: string,
	textEn: string,
	textUk: string,
	mutations: number,
	ore: number,
): WorldEventDef {
	return {
		id: `${world}_event`,
		world,
		name: { en, uk },
		text: { en: textEn, uk: textUk },
		everyMinutes: 30,
		offsetMinutes,
		durationMinutes: 5,
		mutations,
		ore,
	};
}

export const WORLD_EVENTS: ReadonlyArray<WorldEventDef> = [
	worldEvent(
		"mines",
		0,
		"Runaway Carts",
		"Утікачі-вагонетки",
		"Carts full of ore roll through the zones",
		"Вагонетки з рудою котяться зонами",
		1,
		1.5,
	),
	worldEvent(
		"caverns",
		4,
		"Crystal Storm",
		"Кристальна буря",
		"Creatures mutate far more often",
		"Істоти мутують набагато частіше",
		3,
		1,
	),
	worldEvent(
		"depths",
		8,
		"Great Bloom",
		"Великий цвіт",
		"Plants give double harvest",
		"Рослини дають подвійний урожай",
		1.5,
		2,
	),
	worldEvent(
		"civilization",
		12,
		"Awakening",
		"Пробудження",
		"Old machines wake and drop relics' dust",
		"Старі машини прокидаються",
		2,
		1.25,
	),
	worldEvent(
		"magma",
		16,
		"Eruption",
		"Виверження",
		"Glowing ore bursts from the floor",
		"Розпечена руда вистрілює з підлоги",
		1,
		2,
	),
	worldEvent(
		"frozen",
		20,
		"Aurora",
		"Сяйво",
		"Rare frost creatures appear",
		"З'являються рідкісні морозні істоти",
		3,
		1,
	),
	worldEvent(
		"core",
		24,
		"Reactor Surge",
		"Стрибок реактора",
		"The whole server stabilises the reactor",
		"Увесь сервер разом стабілізує реактор",
		2,
		1.5,
	),
];
