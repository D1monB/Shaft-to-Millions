// Textures for combat effects (decision 121). Fill in "rbxassetid://<number>" after uploading each picture (white or
// light grey shapes on a transparent background, so the code can tint them). An empty string keeps the plain
// existing fallback. The CC0 replacement files in assets/combat/upload match these keys by filename.
export type CombatArtName =
	| "crescent_slash"
	| "eight_point_starburst"
	| "speed_lines"
	| "thin_shockwave_ring"
	| "soft_smoke_puff"
	| "spark_streak"
	| "energy_swirl"
	| "hit_flash_glow"
	| "crescent_slash_long"
	| "cross_slash"
	| "leaf_shard"
	| "crystal_shard"
	| "dagger_cross_v2"
	| "skill_q_fan_v2"
	| "sword_finisher_v2"
	| "dash_streak_v2"
	| "dagger_pair_v2"
	| "directional_sparks_v2"
	| "critical_gold_v2"
	| "scythe_finisher_v2"
	| "shockwave_ring_v2"
	| "contact_flash_v2"
	| "skill_e_vortex_v2"
	| "shockwave_burst_v2"
	| "spear_finisher_v2"
	| "spear_thrust_v2"
	| "spear_crescent"
	| "spear_vortex"
	| "spear_rune_ring"
	| "spear_gold_impact"
	| "sword_slash_v2"
	| "scythe_hook_v2";

export const COMBAT_ART: { readonly [K in CombatArtName]: string } = {
	// Uploaded 2026-12-02 from docs/concept/ui-art/combat/ready (white on transparent, 512x512).
	crescent_slash: "rbxassetid://70920229500615",
	eight_point_starburst: "rbxassetid://85255130001473",
	speed_lines: "rbxassetid://71371226056243",
	thin_shockwave_ring: "rbxassetid://106447061400967",
	soft_smoke_puff: "rbxassetid://106349215017296",
	spark_streak: "rbxassetid://123116723285620",
	energy_swirl: "rbxassetid://117264903008743",
	hit_flash_glow: "rbxassetid://79087923735504",
	// Prepared PNGs; fill in after importing them into the experience's asset inventory.
	crescent_slash_long: "rbxassetid://75772129223978",
	cross_slash: "rbxassetid://84810537696114",
	leaf_shard: "rbxassetid://138844061862090",
	crystal_shard: "rbxassetid://109940593152376",
	dagger_cross_v2: "rbxassetid://80998925338139",
	skill_q_fan_v2: "rbxassetid://75170367283920",
	sword_finisher_v2: "rbxassetid://130817171624196",
	dash_streak_v2: "rbxassetid://113341747753693",
	dagger_pair_v2: "rbxassetid://91527464878806",
	directional_sparks_v2: "rbxassetid://109794099273628",
	critical_gold_v2: "rbxassetid://71022107749545",
	scythe_finisher_v2: "rbxassetid://88971206984021",
	shockwave_ring_v2: "rbxassetid://83772391468363",
	contact_flash_v2: "rbxassetid://136075703348188",
	skill_e_vortex_v2: "rbxassetid://75040690345469",
	shockwave_burst_v2: "rbxassetid://121262777600769",
	spear_finisher_v2: "rbxassetid://103249537096919",
	spear_thrust_v2: "rbxassetid://84456665554641",
	spear_crescent: "rbxassetid://107590173721578",
	spear_vortex: "rbxassetid://121758253507438",
	spear_rune_ring: "rbxassetid://108677983998002",
	spear_gold_impact: "rbxassetid://76842649802171",
	sword_slash_v2: "rbxassetid://127384129679189",
	scythe_hook_v2: "rbxassetid://91407172575600",
};

export const COMBAT_ART_NAMES: ReadonlyArray<CombatArtName> = [
	"crescent_slash",
	"eight_point_starburst",
	"speed_lines",
	"thin_shockwave_ring",
	"soft_smoke_puff",
	"spark_streak",
	"energy_swirl",
	"hit_flash_glow",
	"crescent_slash_long",
	"cross_slash",
	"leaf_shard",
	"crystal_shard",
	"dagger_cross_v2",
	"skill_q_fan_v2",
	"sword_finisher_v2",
	"dash_streak_v2",
	"dagger_pair_v2",
	"directional_sparks_v2",
	"critical_gold_v2",
	"scythe_finisher_v2",
	"shockwave_ring_v2",
	"contact_flash_v2",
	"skill_e_vortex_v2",
	"shockwave_burst_v2",
	"spear_finisher_v2",
	"spear_thrust_v2",
	"spear_crescent",
	"spear_vortex",
	"spear_rune_ring",
	"spear_gold_impact",
	"sword_slash_v2",
	"scythe_hook_v2",
];
