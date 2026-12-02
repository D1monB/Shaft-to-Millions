// Textures for combat effects (decision 121). Fill in "rbxassetid://<number>" after uploading each picture (white or
// light grey shapes on a transparent background, so the code can tint them). An empty string keeps the plain
// code-drawn look. The effects read these names; see docs/briefs/combat-assets.md for the prompts and the steps.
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
	| "crystal_shard";

export const COMBAT_ART: { readonly [K in CombatArtName]: string } = {
	// Uploaded 2026-12-02 from docs/concept/ui-art/combat/ready (white on transparent, 512x512).
	crescent_slash: "rbxassetid://70920229500615",
	eight_point_starburst: "rbxassetid://85255130001473",
	speed_lines: "rbxassetid://71371226056243",
	thin_shockwave_ring: "",
	soft_smoke_puff: "rbxassetid://106349215017296",
	spark_streak: "rbxassetid://114779198874631",
	energy_swirl: "rbxassetid://117264903008743",
	hit_flash_glow: "rbxassetid://90761767865339",
	// Wanted next (docs/briefs/combat-assets.md): empty slots keep the look as it is today.
	crescent_slash_long: "",
	cross_slash: "",
	leaf_shard: "",
	crystal_shard: "",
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
];
