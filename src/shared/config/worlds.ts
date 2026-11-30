// CONTENT PACK, not wired into the game yet (decision 078). The seven underground worlds: gates, zones, enemies and
// bosses. Names are kept here in English and Ukrainian; move them to config/i18n (all four languages) when wiring.
// All numbers are first estimates, never play-tested.

export type WorldId = "mines" | "caverns" | "depths" | "civilization" | "magma" | "frozen" | "core";

export interface Named {
	readonly en: string;
	readonly uk: string;
}

export interface ZoneDef {
	/** `<worldId>_<1..3>`: the same string the map author puts in the ZoneId attribute. */
	readonly id: string;
	readonly name: Named;
	/**
	 * Pickaxe power needed to open the zone (for a world's first zone: to open the world). Never above the strongest
	 * pickaxe, and never a raid result: a weak fighter can always mine on.
	 */
	readonly miningPower: number;
	/** One-time price. The first zone of a world is free once the world is open. */
	readonly price: number;
	/** World-local material ids (most are not in config/ores.ts yet). */
	readonly materials: ReadonlyArray<string>;
}

export interface Creature {
	readonly id: string;
	readonly name: Named;
}

export interface WorldDef {
	readonly id: WorldId;
	readonly name: Named;
	/** The world's own verb, so a new world is not just a new colour. */
	readonly twist: Named;
	/** Lifetime earnings and a one-time price. Lifetime earnings never go down, so a rebirth cannot lock a world. */
	readonly earnedGate: number;
	readonly price: number;
	/** Main and accent colours for the designer (RGB). */
	readonly colors: readonly [readonly [number, number, number], readonly [number, number, number]];
	readonly zones: readonly [ZoneDef, ZoneDef, ZoneDef];
	/** Three body types, reused across worlds with a new skin: crawler, flyer, brute. */
	readonly enemies: readonly [Creature, Creature, Creature];
	readonly miniBoss: Creature;
	readonly boss: Creature;
}

function n(en: string, uk: string): Named {
	return { en, uk };
}

function creature(id: string, en: string, uk: string): Creature {
	return { id, name: n(en, uk) };
}

function zone(id: string, name: Named, miningPower: number, price: number, materials: string[]): ZoneDef {
	return { id, name, miningPower, price, materials };
}

export const WORLDS: ReadonlyArray<WorldDef> = [
	{
		id: "mines",
		name: n("Forgotten Mines", "Забуті шахти"),
		twist: n("Mine carts and switch levers", "Вагонетки й стрілки на рейках"),
		earnedGate: 0,
		price: 0,
		colors: [
			[107, 74, 43],
			[242, 177, 60],
		],
		zones: [
			zone("mines_1", n("Lantern Gate", "Ліхтарна брама"), 1, 0, ["stone", "coal"]),
			// Cheap on purpose: the first new zone should open within about three minutes.
			zone("mines_2", n("Rail Yard", "Рейковий двір"), 1, 300, ["copper", "iron"]),
			zone("mines_3", n("Collapsed Hall", "Обвалена зала"), 2, 3_000, ["silver"]),
		],
		enemies: [
			creature("pebble_crawler", "Pebble Crawler", "Камінчастий повзун"),
			creature("lantern_wisp", "Lantern Wisp", "Ліхтарний вогник"),
			creature("rust_brute", "Rust Brute", "Іржавий здоровань"),
		],
		miniBoss: creature("mole_foreman", "Mole Foreman", "Кріт-бригадир"),
		boss: creature("golem", "Cave Guardian", "Вартовий печер"),
	},
	{
		id: "caverns",
		name: n("Crystal Caverns", "Кришталеві печери"),
		twist: n("Singing crystals played in order", "Співочі кристали, які треба зіграти по черзі"),
		earnedGate: 12_000,
		price: 4_000,
		colors: [
			[43, 79, 216],
			[60, 224, 208],
		],
		zones: [
			zone("caverns_1", n("Glimmer Pools", "Мерехтливі озера"), 2, 0, ["blue_crystal", "purple_crystal"]),
			zone("caverns_2", n("Echo Hall", "Зала відлуння"), 4, 60_000, ["energy_shard", "amethyst"]),
			zone("caverns_3", n("Prism Heart", "Серце призми"), 5, 250_000, ["crystal_core"]),
		],
		enemies: [
			creature("shardling", "Shardling", "Скалковик"),
			creature("prism_bat", "Prism Bat", "Призмовий кажан"),
			creature("geode_brute", "Geode Brute", "Жеодний здоровань"),
		],
		miniBoss: creature("echo_matriarch", "Echo Matriarch", "Матір відлуння"),
		boss: creature("crystal_golem", "Crystal Golem", "Кришталевий голем"),
	},
	{
		id: "depths",
		name: n("Living Depths", "Живі глибини"),
		twist: n("Water sprouts to grow bridges", "Поливай паростки, щоб виростити мости"),
		earnedGate: 800_000,
		price: 250_000,
		colors: [
			[38, 110, 70],
			[170, 255, 120],
		],
		zones: [
			zone("depths_1", n("Spore Meadow", "Спорова галявина"), 7, 0, ["glow_spores", "ancient_wood"]),
			zone("depths_2", n("Rootway", "Корінний шлях"), 9, 3_000_000, ["bio_crystal", "moonstone"]),
			zone("depths_3", n("Heartbloom", "Серцецвіт"), 11, 9_000_000, ["living_essence"]),
		],
		enemies: [
			creature("puffcap", "Puffcap", "Пухкошапка"),
			creature("seed_moth", "Seed Moth", "Насіннєвий метелик"),
			creature("thornback", "Thornback Beetle", "Колючий жук"),
		],
		miniBoss: creature("mother_moth", "Mother Moth", "Матір-метелиця"),
		boss: creature("root_beast", "Ancient Root Beast", "Прадавній коренезвір"),
	},
	{
		id: "civilization",
		name: n("Lost Civilization", "Загублена цивілізація"),
		twist: n("Turn pillars to match the mural", "Повертай колони, щоб скласти фреску"),
		earnedGate: 25_000_000,
		price: 8_000_000,
		colors: [
			[180, 150, 100],
			[70, 200, 190],
		],
		zones: [
			zone("civilization_1", n("Outer Steps", "Зовнішні сходи"), 11, 0, ["ancient_metal", "rune_stone"]),
			zone("civilization_2", n("Rune Library", "Рунна бібліотека"), 13, 60_000_000, ["relic", "ancient_energy"]),
			zone("civilization_3", n("Sun Vault", "Сонячне сховище"), 16, 180_000_000, ["civ_core"]),
		],
		enemies: [
			creature("cog_sentry", "Cog Sentry", "Шестерний вартовий"),
			creature("rune_wisp", "Rune Wisp", "Рунний вогник"),
			creature("stone_scribe", "Stone Scribe", "Кам'яний писар"),
		],
		miniBoss: creature("gatekeeper", "Gatekeeper", "Брамник"),
		boss: creature("ancient_sentinel", "Ancient Sentinel", "Прадавній страж"),
	},
	{
		id: "magma",
		name: n("Magma Realm", "Магмове царство"),
		twist: n("Stepping stones that sink in time", "Камені-сходинки, що тонуть за ритмом"),
		earnedGate: 500_000_000,
		price: 150_000_000,
		colors: [
			[80, 20, 15],
			[255, 120, 30],
		],
		zones: [
			zone("magma_1", n("Ember Shelf", "Жаринний уступ"), 16, 0, ["obsidian", "magma_ore"]),
			zone("magma_2", n("Lava Falls", "Лавоспади"), 18, 900_000_000, ["infernal_crystal", "volcanic_core"]),
			zone("magma_3", n("Forge Throne", "Горновий трон"), 20, 2_500_000_000, ["fire_essence"]),
		],
		enemies: [
			creature("cinder_imp", "Cinder Imp", "Жаринник"),
			creature("ash_flit", "Ash Flit", "Попелястий пурхунчик"),
			creature("basalt_brute", "Basalt Brute", "Базальтовий здоровань"),
		],
		miniBoss: creature("flame_herald", "Flame Herald", "Вісник полум'я"),
		boss: creature("magma_titan", "Magma Titan", "Магмовий титан"),
	},
	{
		id: "frozen",
		name: n("Frozen Abyss", "Крижана безодня"),
		twist: n("Slide on ice until you hit something", "Ковзай по льоду, доки щось не зупинить"),
		earnedGate: 7_000_000_000,
		price: 2_000_000_000,
		colors: [
			[40, 70, 120],
			[190, 240, 255],
		],
		zones: [
			zone("frozen_1", n("Snowdrift Mouth", "Заметене гирло"), 20, 0, ["frost_crystal", "frozen_metal"]),
			zone("frozen_2", n("Glass Lake", "Скляне озеро"), 22, 9_000_000_000, ["eternal_ice", "glacial_core"]),
			zone("frozen_3", n("Frozen Throne", "Крижаний престол"), 25, 25_000_000_000, ["frost_essence"]),
		],
		enemies: [
			creature("frost_pup", "Frost Pup", "Морозне щеня"),
			creature("icicle_bat", "Icicle Bat", "Бурульковий кажан"),
			creature("glacier_brute", "Glacier Brute", "Льодовиковий здоровань"),
		],
		miniBoss: creature("snow_warden", "Snow Warden", "Сніговий наглядач"),
		boss: creature("frost_colossus", "Frost Colossus", "Крижаний колос"),
	},
	{
		id: "core",
		name: n("The Core", "Ядро"),
		twist: n("Aim light beams with mirrors", "Спрямовуй промені дзеркалами"),
		earnedGate: 90_000_000_000,
		price: 30_000_000_000,
		colors: [
			[30, 15, 55],
			[255, 90, 220],
		],
		zones: [
			zone("core_1", n("Outer Ring", "Зовнішнє кільце"), 25, 0, ["core_fragment"]),
			zone("core_2", n("Reactor Bridges", "Мости реактора"), 25, 90_000_000_000, ["pure_energy"]),
			zone("core_3", n("Heart Chamber", "Палата серця"), 25, 200_000_000_000, [
				"ancient_essence",
				"reality_crystal",
			]),
		],
		enemies: [
			creature("spark_drone", "Spark Drone", "Іскровий дрон"),
			creature("null_sprite", "Null Sprite", "Порожній дух"),
			creature("core_knight", "Core Knight", "Лицар ядра"),
		],
		miniBoss: creature("prism_warden", "Prism Warden", "Призмовий наглядач"),
		boss: creature("core_guardian", "Core Guardian", "Страж ядра"),
	},
];
