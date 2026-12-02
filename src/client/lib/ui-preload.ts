import { ContentProvider } from "@rbxts/services";
import { ART, CLASS_ART, ICON_IMAGES, MENU_ART, SKILL_ART } from "shared/config/ui/icons";
import { UI_ART } from "shared/config/ui/ui-art";

/** Pictures asked for together; a small batch keeps the first screens ahead of the rest. */
const BATCH = 24;
/** A short rest between batches, so the first seconds of the game keep their frame rate and network. */
const BATCH_PAUSE = 0.2;

function isPicture(value: string | undefined): value is string {
	return (
		value !== undefined && (value.find("rbxasset", 1, true)[0] === 1 || value.find("rbxthumb", 1, true)[0] === 1)
	);
}

/** Every painted picture the interface can show, once each. */
function allPictures(): string[] {
	const seen = new Set<string>();
	const sources: ReadonlyArray<{ readonly [key: string]: string | undefined }> = [
		UI_ART,
		ART,
		MENU_ART,
		CLASS_ART,
		SKILL_ART,
		ICON_IMAGES,
	];
	for (const source of sources) {
		for (const [, value] of pairs(source)) {
			if (isPicture(value)) {
				seen.add(value);
			}
		}
	}
	const result: string[] = [];
	for (const value of seen) {
		result.push(value);
	}
	return result;
}

/**
 * Downloads the interface pictures while the player is still looking at the world, so a window that opens later does
 * not show empty frames for a moment. It runs in the background and never blocks the game: a failed picture is skipped.
 */
export function preloadUiArt(): void {
	task.spawn(() => {
		const pictures = allPictures();
		for (let index = 0; index < pictures.size(); index += BATCH) {
			const batch: string[] = [];
			for (let i = index; i < math.min(index + BATCH, pictures.size()); i++) {
				batch.push(pictures[i]);
			}
			pcall(() => ContentProvider.PreloadAsync(batch));
			task.wait(BATCH_PAUSE);
		}
	});
}
