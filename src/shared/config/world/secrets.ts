// CONTENT PACK, not wired yet (decision 078). Secret rooms. Each world has its own kind of puzzle; none needs words
// or sound to be solved.
import type { Named, WorldId } from "./worlds";

/**
 * wall: hit it until it breaks. sequence: press numbered things in the right order (levers, crystals, plates,
 * pillars, mirrors, sprouts). slide: reach the goal on an ice grid where you slide until something stops you.
 */
export type SecretPuzzle =
	| { readonly kind: "wall"; readonly health: number; readonly minPower: number }
	| { readonly kind: "sequence"; readonly parts: number; readonly order: ReadonlyArray<number> }
	| { readonly kind: "slide"; readonly map: ReadonlyArray<string> };

export interface SecretDef {
	readonly id: string;
	readonly world: WorldId;
	readonly zone: string;
	readonly name: Named;
	/** What the player sees and does, for the designer. */
	readonly look: Named;
	readonly puzzle: SecretPuzzle;
}

function secret(
	world: WorldId,
	zone: number,
	slug: string,
	en: string,
	uk: string,
	lookEn: string,
	lookUk: string,
	puzzle: SecretPuzzle,
): SecretDef {
	return {
		id: `${world}_${slug}`,
		world,
		zone: `${world}_${zone}`,
		name: { en, uk },
		look: { en: lookEn, uk: lookUk },
		puzzle,
	};
}

const wall = (health: number, minPower: number): SecretPuzzle => ({ kind: "wall", health, minPower });
const sequence = (parts: number, order: number[]): SecretPuzzle => ({ kind: "sequence", parts, order });
/** S start, G goal, # rock, . ice. */
const slide = (map: string[]): SecretPuzzle => ({ kind: "slide", map });

export const SECRETS: ReadonlyArray<SecretDef> = [
	secret(
		"mines",
		2,
		"cart_vault",
		"Cart Vault",
		"Вагонеткове сховище",
		"3 rail levers; lamps above show the order",
		"3 стрілки; ліхтарі над ними показують порядок",
		sequence(3, [2, 0, 1]),
	),
	secret(
		"mines",
		3,
		"cracked_wall",
		"Cracked Wall",
		"Тріснута стіна",
		"a wall with glowing cracks",
		"стіна зі світними тріщинами",
		wall(30, 2),
	),
	secret(
		"caverns",
		2,
		"song",
		"Singing Crystals",
		"Співочі кристали",
		"4 crystals light up in a melody to repeat",
		"4 кристали спалахують мелодією, яку треба повторити",
		sequence(4, [0, 2, 1, 3, 2]),
	),
	secret(
		"caverns",
		3,
		"geode_wall",
		"Hollow Geode",
		"Порожниста жеода",
		"a giant geode shell",
		"оболонка велетенської жеоди",
		wall(80, 5),
	),
	secret(
		"depths",
		1,
		"sprouts",
		"Sleeping Bridge",
		"Сплячий міст",
		"water 3 sprouts, shortest first",
		"полий 3 паростки, від найменшого",
		sequence(3, [1, 2, 0]),
	),
	secret(
		"depths",
		2,
		"lever",
		"Root Lever",
		"Корінь-важіль",
		"pull 2 hidden roots",
		"потягни 2 сховані корені",
		sequence(2, [1, 0]),
	),
	secret(
		"depths",
		3,
		"root_wall",
		"Woven Roots",
		"Сплетене коріння",
		"a curtain of thick roots",
		"завіса з товстого коріння",
		wall(160, 9),
	),
	secret(
		"civilization",
		1,
		"pillars",
		"Mural Pillars",
		"Колони з фрескою",
		"turn 4 pillars in the mural's order",
		"поверни 4 колони в порядку фрески",
		sequence(4, [3, 1, 0, 2]),
	),
	secret(
		"civilization",
		3,
		"plates",
		"Sun Plates",
		"Сонячні плити",
		"step on 5 plates along the carved sun rays",
		"наступи на 5 плит уздовж променів сонця",
		sequence(5, [0, 3, 1, 4, 2]),
	),
	secret(
		"magma",
		1,
		"stones",
		"Sinking Stones",
		"Камені, що тонуть",
		"cross stones in the order they glow",
		"пройди камені в порядку їхнього світіння",
		sequence(5, [0, 2, 4, 3, 1]),
	),
	secret(
		"magma",
		2,
		"obsidian_wall",
		"Obsidian Door",
		"Обсидіанові двері",
		"a mirror-black slab",
		"чорна дзеркальна плита",
		wall(320, 18),
	),
	secret(
		"magma",
		3,
		"lever",
		"Forge Bellows",
		"Міхи горна",
		"work 3 bellows to open the furnace",
		"накачай 3 міхи, щоб відчинити піч",
		sequence(3, [0, 2, 1]),
	),
	secret(
		"frozen",
		2,
		"slide",
		"Glass Lake Path",
		"Стежка скляного озера",
		"slide between ice rocks to the shrine",
		"доковзай між брилами до святилища",
		slide(["S....", "...#.", ".#...", "....#", "#..G#"]),
	),
	secret(
		"frozen",
		3,
		"ice_wall",
		"Frozen Door",
		"Крижані двері",
		"a thick ice wall with something inside",
		"товста крижана стіна з чимось усередині",
		wall(500, 22),
	),
	secret(
		"core",
		1,
		"beams",
		"Mirror Beams",
		"Дзеркальні промені",
		"turn 4 mirrors to lead the light",
		"поверни 4 дзеркала, щоб провести світло",
		sequence(4, [1, 3, 0, 2]),
	),
	secret(
		"core",
		2,
		"plates",
		"Reactor Plates",
		"Плити реактора",
		"6 plates pulse in order",
		"6 плит пульсують по черзі",
		sequence(6, [5, 0, 3, 1, 4, 2]),
	),
	secret(
		"core",
		3,
		"lever",
		"Master Switches",
		"Головні рубильники",
		"3 giant switches",
		"3 величезні рубильники",
		sequence(3, [2, 1, 0]),
	),
];
