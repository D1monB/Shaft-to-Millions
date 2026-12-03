import { ContentProvider, ReplicatedStorage } from "@rbxts/services";
import { COMBAT_ART, CombatArtName } from "shared/config/animation/combat-art";

const FALLBACKS: Partial<Record<CombatArtName, CombatArtName>> = {
	sword_slash_v2: "crescent_slash",
	sword_finisher_v2: "crescent_slash",
	dagger_pair_v2: "crescent_slash",
	dagger_cross_v2: "cross_slash",
	spear_thrust_v2: "spark_streak",
	spear_finisher_v2: "spark_streak",
	spear_crescent: "crescent_slash_long",
	spear_vortex: "skill_e_vortex_v2",
	spear_rune_ring: "shockwave_ring_v2",
	spear_gold_impact: "critical_gold_v2",
	scythe_hook_v2: "crescent_slash_long",
	scythe_finisher_v2: "crescent_slash_long",
	shockwave_ring_v2: "thin_shockwave_ring",
	shockwave_burst_v2: "thin_shockwave_ring",
	contact_flash_v2: "hit_flash_glow",
	directional_sparks_v2: "spark_streak",
	critical_gold_v2: "eight_point_starburst",
	skill_q_fan_v2: "crescent_slash_long",
	skill_e_vortex_v2: "energy_swirl",
	dash_streak_v2: "speed_lines",
};

const RETRY_SECONDS = 60;
const ready = new Set<string>();
const retryAt = new Map<string, number>();

/** Roblox may still be generating a new upload. Keep drawing the previous texture while it loads. */
export function combatTexture(name: CombatArtName): string {
	const fallback = FALLBACKS[name];
	if (fallback === undefined) return COMBAT_ART[name];
	const template = ReplicatedStorage.FindFirstChild("CombatScenes")?.FindFirstChild("Art")?.FindFirstChild(name);
	const decal = template?.IsA("Decal") && template.Texture !== "" ? template : undefined;
	const assetId = decal?.Texture ?? COMBAT_ART[name];
	if (
		ready.has(assetId) ||
		(assetId !== "" && ContentProvider.GetAssetFetchStatus(assetId) === Enum.AssetFetchStatus.Success)
	) {
		return assetId;
	}
	if (assetId !== "" && os.clock() >= (retryAt.get(assetId) ?? 0)) {
		retryAt.set(assetId, math.huge);
		task.defer(() => {
			// A Decal tells the content provider which representation of the asset to request.
			const request = decal ?? new Instance("Decal");
			if (decal === undefined) request.Texture = assetId;
			pcall(() =>
				ContentProvider.PreloadAsync([request], (_contentId, status) => {
					if (status === Enum.AssetFetchStatus.Success) ready.add(assetId);
				}),
			);
			if (decal === undefined) request.Destroy();
			retryAt.set(assetId, os.clock() + RETRY_SECONDS);
		});
	}
	return COMBAT_ART[fallback];
}
