// HUD icons (decision 045): every emoji the HUD shows can be swapped for an image by filling its id here
// ("rbxassetid://123"). Empty = keep the emoji. Only licensed images: our own, the map author's, or free Creator Store
// icon packs whose terms allow use in games (note the pack next to the id).
//
// Pack: "Simulator Icon Pack" by DevJoob (Creator Store 99176447965360, free, "for all your simulator needs"); a copy
// sits in ServerStorage.SimulatorIconPack, the ids below are its images. Names in comments are the pack's.
export const ICON_IMAGES: { readonly [emoji: string]: string } = {
	// top-left capsules and the goal
	$: "rbxassetid://15402858705", // CashIcon
	"💎": "rbxassetid://17368064384", // GemIcon
	"🎒": "rbxassetid://15402958715", // Inventory (bag capsule and the Items button)
	"🎯": "rbxassetid://17368118782", // Quests
	// stat tiles
	"⛏️": "",
	"👟": "rbxassetid://17368052918", // Speed
	"🎁": "rbxassetid://15402967660", // Gift
	"✨": "rbxassetid://15403047368", // TripleStars
	"🕳": "rbxassetid://17368164592", // Portal
	"📦": "rbxassetid://17368122337", // Box
	"💰": "rbxassetid://15402870039", // CashBag
	// dock buttons
	"🛒": "rbxassetid://17368217589", // Shop
	"🧭": "rbxassetid://136316479415717", // Teleport
	"🏆": "rbxassetid://12129301834", // Trophies/Wins
	"🌐": "",
	"🛠": "rbxassetid://17368089841", // Settings
	"⋯": "rbxassetid://75590499344429", // More
	// panels (2026-11-30, after the panel mockup)
	"❤️": "rbxassetid://17368075795", // Health
	"🐾": "rbxassetid://16697439085", // Pets
	"🏠": "rbxassetid://15403180857", // House
	"🔒": "rbxassetid://17368080973", // LockClosed
	"👤": "rbxassetid://92109681457452", // Player
	"⭐": "rbxassetid://17368097932", // Star
	"🍀": "rbxassetid://17368085981", // SuperLuck
	"⬆️": "rbxassetid://17368045028", // Upgrade
	"♻️": "rbxassetid://17368214873", // Rebirth
	"⚡": "rbxassetid://17368078790", // Energy
	"⏱": "rbxassetid://15937828418", // Playtime
};

/** Named pictures from the same pack for panels (shop cards, rows, profile). Same licence note as above. */
export const ART = {
	health: "rbxassetid://17368075795",
	strength: "rbxassetid://15403007921",
	power: "rbxassetid://17368210998",
	energy: "rbxassetid://17368078790",
	kills: "rbxassetid://17368093079",
	playtime: "rbxassetid://15937828418",
	speed: "rbxassetid://17368052918",
	potionRed: "rbxassetid://15403265114",
	potionBlue: "rbxassetid://15403275152",
	potionGreen: "rbxassetid://15403270948",
	potionYellow: "rbxassetid://17368152653",
	potionPurple: "rbxassetid://15403263527",
	gem: "rbxassetid://17368064384",
	gemPile: "rbxassetid://15402885986",
	gemChest: "rbxassetid://15402896733",
	cash: "rbxassetid://15402858705",
	cashPile: "rbxassetid://15402864619",
	cashBag: "rbxassetid://15402870039",
	cashChest: "rbxassetid://15402872439",
	coinStack: "rbxassetid://15402844695",
	lock: "rbxassetid://17368080973",
	player: "rbxassetid://92109681457452",
	house: "rbxassetid://15403180857",
	pets: "rbxassetid://16697439085",
	rewards: "rbxassetid://17368068524",
	upgrade: "rbxassetid://17368045028",
	rebirth: "rbxassetid://17368214873",
	crate: "rbxassetid://17368402884",
	box: "rbxassetid://17368122337",
	gift: "rbxassetid://15402967660",
	star: "rbxassetid://17368097932",
	stars: "rbxassetid://15403047368",
	luck: "rbxassetid://17368085981",
	trophy: "rbxassetid://12129301834",
	quests: "rbxassetid://17368118782",
	portal: "rbxassetid://17368164592",
	teleport: "rbxassetid://136316479415717",
	shop: "rbxassetid://17368217589",
	inventory: "rbxassetid://15402958715",
	settings: "rbxassetid://17368089841",
} as const;

/**
 * Pictures of single things (docs/briefs/ui-art.md, part A). The key is `<kind>:<id>` with the id from the config,
 * e.g. "weapon:wooden_sword": "rbxassetid://123". One emoji stands for many things, so these cannot go by emoji.
 * A missing or empty entry keeps the emoji the screen shows now.
 */
export const CONTENT_ICONS: { readonly [key: string]: string | undefined } = {};

export type ContentKind = "gear" | "weapon" | "item" | "armor";

export function contentIcon(kind: ContentKind, id: string, fallback: string): string {
	const image = CONTENT_ICONS[`${kind}:${id}`];
	return image !== undefined && image !== "" ? image : fallback;
}

/** The image for this emoji, or undefined to keep the emoji. */
export function iconImage(emoji: string): string | undefined {
	const image = ICON_IMAGES[emoji];
	return image !== undefined && image !== "" ? image : undefined;
}
