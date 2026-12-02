// The Museum: which artifacts a player has, finished sets, titles and the capped permanent bonuses. Pure.
import {
	ARTIFACTS,
	ArtifactDef,
	ArtifactSource,
	MUSEUM_BONUS_CAP,
	MUSEUM_SETS,
	MuseumBonusKind,
} from "shared/config/gear/artifacts";
import type { Named } from "shared/config/world/worlds";

export function findArtifact(id: unknown): ArtifactDef | undefined {
	return ARTIFACTS.find((artifact) => artifact.id === id);
}

/** What a secret, quest, boss or zone gives. */
export function artifactFrom(source: ArtifactSource, sourceId: string): ArtifactDef | undefined {
	return ARTIFACTS.find((artifact) => artifact.source === source && artifact.sourceId === sourceId);
}

/** Adds an artifact once. True only the first time, so a reward can never be counted twice. */
export function addArtifact(owned: string[], id: string): boolean {
	if (findArtifact(id) === undefined || owned.includes(id)) {
		return false;
	}
	owned.push(id);
	return true;
}

export function setProgress(owned: ReadonlyArray<string>, world: string): { have: number; total: number } {
	const all = ARTIFACTS.filter((artifact) => artifact.world === world);
	return { have: all.filter((artifact) => owned.includes(artifact.id)).size(), total: all.size() };
}

export function completedSets(owned: ReadonlyArray<string>): string[] {
	return MUSEUM_SETS.filter((set) => {
		const progress = setProgress(owned, set.world);
		return progress.total > 0 && progress.have === progress.total;
	}).map((set) => set.world as string);
}

export function museumBonus(owned: ReadonlyArray<string>, kind: MuseumBonusKind): number {
	const done = completedSets(owned);
	let total = 0;
	for (const set of MUSEUM_SETS) {
		if (set.bonus === kind && done.includes(set.world)) {
			total += set.amount;
		}
	}
	return math.min(total, MUSEUM_BONUS_CAP);
}

export function museumTitles(owned: ReadonlyArray<string>): Named[] {
	const done = completedSets(owned);
	return MUSEUM_SETS.filter((set) => done.includes(set.world)).map((set) => set.title);
}
