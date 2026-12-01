import { UI_ART } from "./ui-art";

// HUD icons (decision 045): every emoji the HUD shows can be swapped for an image by filling its id here
// ("rbxassetid://123"). Empty = keep the emoji. Only licensed images: our own, the map author's, or free Creator Store
// icon packs whose terms allow use in games (note the pack next to the id).
//
// Pack: "Simulator Icon Pack" by DevJoob (Creator Store 99176447965360, free, "for all your simulator needs"); a copy
// sits in ServerStorage.SimulatorIconPack, the ids below are its images. Names in comments are the pack's.
export const ICON_IMAGES: { readonly [emoji: string]: string } = {
	// top-left capsules and the goal
	$: UI_ART.cur_cash,
	"💎": UI_ART.cur_crystal,
	"🎒": UI_ART.nav_inventory,
	"🎯": UI_ART.nav_quests,
	// stat tiles
	"⛏️": UI_ART.shop_pickaxes,
	"👟": UI_ART.stat_speed,
	"🎁": UI_ART.hud_gift,
	"✨": "rbxassetid://15403047368", // TripleStars
	"🕳": UI_ART.quest_layer,
	"📦": "rbxassetid://17368122337", // Box
	"💰": UI_ART.quest_sell,
	// dock buttons
	"🛒": UI_ART.nav_shop,
	"🧭": "rbxassetid://136316479415717", // Teleport
	"🏆": UI_ART.sys_leaderboard,
	"🌐": UI_ART.sys_language,
	"🛠": UI_ART.nav_settings,
	"⋯": UI_ART.nav_more,
	// panels (2026-11-30, after the panel mockup)
	"❤️": UI_ART.stat_health,
	"🐾": "rbxassetid://16697439085", // Pets
	"🏠": "rbxassetid://15403180857", // House
	"🔒": UI_ART.sys_lock,
	"👤": UI_ART.nav_profile,
	"⭐": UI_ART.stat_xp_star,
	"🍀": "rbxassetid://17368085981", // SuperLuck
	"⬆️": UI_ART.sys_upgrade_arrow,
	"♻️": UI_ART.sys_rebirth,
	"⚡": UI_ART.sys_energy,
	"⏱": UI_ART.sys_timer,
	// emoji that had no picture before
	"👥": UI_ART.hud_friends,
	"🛡️": UI_ART.stat_defense,
	"⚔️": UI_ART.stat_damage,
	"👑": UI_ART.stat_crown,
	"🔷": UI_ART.cur_essence,
	"💨": UI_ART.act_dodge,
	"🏭": UI_ART.factory,
	"⚙️": UI_ART.nav_upgrades,
	"🔔": UI_ART.sys_bell,
	"⚠️": UI_ART.sys_warning,
	"❌": UI_ART.sys_cross,
	"📅": UI_ART.sys_calendar,
	"🎉": UI_ART.sys_event,
	"🏅": UI_ART.sys_titles,
	"📜": UI_ART.quest_log,
	"✅": UI_ART.sys_check,
	"✓": UI_ART.sys_check,
};

/** Named pictures from the same pack for panels (shop cards, rows, profile). Same licence note as above. */
export const ART = {
	health: UI_ART.stat_health,
	strength: "rbxassetid://15403007921",
	power: "rbxassetid://17368210998",
	energy: UI_ART.sys_energy,
	kills: "rbxassetid://17368093079",
	playtime: "rbxassetid://15937828418",
	speed: UI_ART.stat_speed,
	potionRed: "rbxassetid://15403265114",
	potionBlue: UI_ART.boost_ore,
	potionGreen: UI_ART.boost_line,
	potionYellow: UI_ART.boost_money,
	potionPurple: UI_ART.boost_all,
	gem: UI_ART.cur_crystal,
	gemPile: UI_ART.crystal_pile,
	gemChest: UI_ART.crystal_chest,
	cash: UI_ART.cur_cash,
	cashPile: UI_ART.cash_pile,
	cashBag: UI_ART.cur_cash,
	cashChest: UI_ART.cash_chest,
	coinStack: "rbxassetid://15402844695",
	lock: UI_ART.sys_lock,
	player: UI_ART.nav_profile,
	house: UI_ART.map_home,
	pets: "rbxassetid://16697439085",
	rewards: "rbxassetid://17368068524",
	upgrade: UI_ART.sys_upgrade_arrow,
	rebirth: UI_ART.sys_rebirth,
	crate: "rbxassetid://17368402884",
	box: "rbxassetid://17368122337",
	gift: UI_ART.hud_gift,
	star: UI_ART.stat_xp_star,
	stars: "rbxassetid://15403047368",
	luck: "rbxassetid://17368085981",
	trophy: UI_ART.sys_leaderboard,
	quests: UI_ART.nav_quests,
	portal: "rbxassetid://17368164592",
	teleport: "rbxassetid://136316479415717",
	shop: UI_ART.nav_shop,
	inventory: UI_ART.nav_inventory,
	settings: UI_ART.nav_settings,
} as const;

/** The buttons of the main menu: our own pictures (assets/ui-meshy, made with Meshy on a paid plan). */
export const MENU_ART = {
	profile: UI_ART.nav_profile,
	inventory: UI_ART.nav_inventory,
	upgrades: UI_ART.nav_upgrades,
	quests: UI_ART.nav_quests,
	shop: UI_ART.nav_shop,
	settings: UI_ART.nav_settings,
	more: UI_ART.nav_more,
} as const;

/** The picture of a weapon class; one without a picture of its own keeps the emoji of its config. */
export const CLASS_ART: { readonly [key: string]: string | undefined } = {
	sword: UI_ART.class_sword,
	greatsword: UI_ART.class_greatsword,
	daggers: UI_ART.class_daggers,
	spear: UI_ART.class_spear,
	hammer: UI_ART.class_hammer,
	gauntlets: UI_ART.class_gauntlets,
	staff: UI_ART.class_staff,
};

/** The picture of a skill's button; names written in text keep the emoji. */
export const SKILL_ART: { readonly [key: string]: string | undefined } = {
	whirl: UI_ART.skill_whirl,
	blade_wave: UI_ART.skill_blade_wave,
	cleave: UI_ART.skill_cleave,
	earthsplit: UI_ART.skill_earthsplit,
	flurry: UI_ART.skill_flurry,
	shadow_step: UI_ART.skill_shadow_step,
	pierce: UI_ART.skill_pierce,
	sweep: UI_ART.skill_sweep,
	ground_slam: UI_ART.skill_ground_slam,
	meteor: UI_ART.skill_meteor,
	reap: UI_ART.skill_reap,
	soul_harvest: UI_ART.skill_soul_harvest,
	uppercut: UI_ART.skill_uppercut,
	rapid_fists: UI_ART.skill_rapid_fists,
};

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
