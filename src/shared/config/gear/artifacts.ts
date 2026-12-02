// CONTENT PACK, not wired yet (decision 078). Six artifacts per world for the Museum. Every artifact has ONE fixed
// source (a secret room, a quest, a boss or a zone), so nothing is random and there are no frustrating duplicates.
import type { Named, WorldId } from "../world/worlds";

export type ArtifactSource = "secret" | "quest" | "boss" | "zone";

export interface ArtifactDef {
	readonly id: string;
	readonly world: WorldId;
	readonly name: Named;
	readonly source: ArtifactSource;
	/** The secret, quest, boss or zone id that gives it. */
	readonly sourceId: string;
}

/**
 * luck must only change FREE gameplay chances (rich veins, mutations). It must never touch chests, spins or anything
 * bought with crystals: paid random items must show their real odds (docs/COMPLIANCE.md).
 */
export type MuseumBonusKind = "money" | "luck" | "factory";

export interface MuseumSetDef {
	readonly world: WorldId;
	readonly title: Named;
	readonly bonus: MuseumBonusKind;
	/** Share added forever, e.g. 0.03 = +3%. Bonuses add up and are capped; none of them adds combat damage. */
	readonly amount: number;
}

/** The most any one kind of museum bonus can ever give. */
export const MUSEUM_BONUS_CAP = 0.15;

function artifact(
	world: WorldId,
	slug: string,
	en: string,
	uk: string,
	source: ArtifactSource,
	sourceId: string,
): ArtifactDef {
	return { id: `${world}_${slug}`, world, name: { en, uk }, source, sourceId };
}

export const ARTIFACTS: ReadonlyArray<ArtifactDef> = [
	artifact("mines", "lamp", "Miner's Lamp", "Лампа шахтаря", "zone", "mines_2"),
	artifact("mines", "spike", "Golden Rail Spike", "Золотий костиль", "secret", "mines_cart_vault"),
	artifact("mines", "whistle", "Foreman's Whistle", "Свисток бригадира", "secret", "mines_cracked_wall"),
	artifact("mines", "map", "Torn Tunnel Map", "Порвана карта тунелів", "quest", "mines_q1"),
	artifact("mines", "helmet", "First Helmet", "Перша каска", "quest", "mines_q3"),
	artifact("mines", "heart", "Guardian's Pebble", "Камінчик вартового", "boss", "golem"),

	artifact("caverns", "fork", "Tuning Crystal", "Камертон-кристал", "zone", "caverns_2"),
	artifact("caverns", "pearl", "Echo Pearl", "Перлина відлуння", "secret", "caverns_song"),
	artifact("caverns", "geode", "Twin Geode", "Подвійна жеода", "secret", "caverns_geode_wall"),
	artifact("caverns", "lens", "Prism Lens", "Призмова лінза", "quest", "caverns_q1"),
	artifact("caverns", "boat", "Glass Boat", "Скляний човник", "quest", "caverns_q3"),
	artifact("caverns", "core", "Golem's Spark", "Іскра голема", "boss", "crystal_golem"),

	artifact("depths", "seed", "Moon Seed", "Місячне насіння", "zone", "depths_2"),
	artifact("depths", "flute", "Reed Flute", "Очеретяна сопілка", "secret", "depths_sprouts"),
	artifact("depths", "nest", "Silk Nest", "Шовкове гніздо", "secret", "depths_root_wall"),
	artifact("depths", "amber", "Singing Amber", "Співучий бурштин", "secret", "depths_lever"),
	artifact("depths", "journal", "Botanist's Journal", "Щоденник ботаніка", "quest", "depths_q3"),
	artifact("depths", "bloom", "Heart Blossom", "Цвіт серця", "boss", "root_beast"),

	artifact("civilization", "coin", "Aurum Coin", "Монета Хранителів", "zone", "civilization_2"),
	artifact("civilization", "mask", "Keeper's Mask", "Маска Хранителя", "secret", "civilization_pillars"),
	artifact("civilization", "gear", "Sun Gear", "Сонячна шестерня", "secret", "civilization_plates"),
	artifact("civilization", "tablet", "Rune Tablet", "Рунна табличка", "quest", "civilization_q1"),
	artifact("civilization", "compass", "Brass Compass", "Латунний компас", "quest", "civilization_q3"),
	artifact("civilization", "eye", "Sentinel's Eye", "Око стража", "boss", "ancient_sentinel"),

	artifact("magma", "anvil", "Tiny Anvil", "Маленьке ковадло", "zone", "magma_2"),
	artifact("magma", "feather", "Ember Feather", "Жарке перо", "secret", "magma_stones"),
	artifact("magma", "mirror", "Obsidian Mirror", "Обсидіанове дзеркало", "secret", "magma_obsidian_wall"),
	artifact("magma", "bellows", "Old Bellows", "Старі міхи", "secret", "magma_lever"),
	artifact("magma", "tongs", "Smith's Tongs", "Ковальські кліщі", "quest", "magma_q3"),
	artifact("magma", "crown", "Titan's Cinder", "Жарина титана", "boss", "magma_titan"),

	artifact("frozen", "skate", "Ancient Skate", "Прадавній ковзан", "zone", "frozen_2"),
	artifact("frozen", "snowglobe", "Still Snowglobe", "Тиха снігова куля", "secret", "frozen_slide"),
	artifact("frozen", "lantern", "Cold Lantern", "Холодний ліхтар", "secret", "frozen_ice_wall"),
	artifact("frozen", "horn", "Warden's Horn", "Ріг наглядача", "quest", "frozen_q1"),
	artifact("frozen", "scarf", "Explorer's Scarf", "Шарф дослідника", "quest", "frozen_q3"),
	artifact("frozen", "shard", "Colossus Shard", "Скалка колоса", "boss", "frost_colossus"),

	artifact("core", "battery", "First Battery", "Перша батарея", "zone", "core_2"),
	artifact("core", "prism", "Pure Prism", "Чиста призма", "secret", "core_beams"),
	artifact("core", "key", "Reactor Key", "Ключ реактора", "secret", "core_plates"),
	artifact("core", "switch", "Last Switch", "Останній рубильник", "secret", "core_lever"),
	artifact("core", "blueprint", "Core Blueprint", "Креслення ядра", "quest", "core_q3"),
	artifact("core", "star", "Guardian's Star", "Зірка стража", "boss", "core_guardian"),
];

export const MUSEUM_SETS: ReadonlyArray<MuseumSetDef> = [
	{ world: "mines", title: { en: "Tunnel Scout", uk: "Розвідник тунелів" }, bonus: "money", amount: 0.03 },
	{ world: "caverns", title: { en: "Crystal Singer", uk: "Співець кристалів" }, bonus: "luck", amount: 0.05 },
	{ world: "depths", title: { en: "Deep Gardener", uk: "Садівник глибин" }, bonus: "factory", amount: 0.05 },
	{ world: "civilization", title: { en: "Lore Keeper", uk: "Хранитель знань" }, bonus: "money", amount: 0.05 },
	{ world: "magma", title: { en: "Fire Walker", uk: "Ходок по вогню" }, bonus: "factory", amount: 0.07 },
	{ world: "frozen", title: { en: "Ice Pathfinder", uk: "Слідопит льодів" }, bonus: "luck", amount: 0.07 },
	{ world: "core", title: { en: "Heart of the World", uk: "Серце світу" }, bonus: "money", amount: 0.07 },
];
