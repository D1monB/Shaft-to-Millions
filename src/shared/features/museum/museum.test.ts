import { Assert, Test } from "@rbxts/lunit";
import { ARTIFACTS, MUSEUM_BONUS_CAP, MUSEUM_SETS } from "shared/config/gear/artifacts";
import { EXPEDITIONS } from "shared/config/goals/expeditions";
import { SECRETS } from "shared/config/world/secrets";
import { WORLDS } from "shared/config/world/worlds";
import { addArtifact, artifactFrom, completedSets, museumBonus, museumTitles, setProgress } from "./museum";

class MuseumTests {
	@Test
	public everyArtifactHasARealFixedSource() {
		const ids = new Set<string>();
		for (const artifact of ARTIFACTS) {
			Assert.false(ids.has(artifact.id));
			ids.add(artifact.id);
			const id = artifact.sourceId;
			const real =
				artifact.source === "secret"
					? SECRETS.some((secret) => secret.id === id)
					: artifact.source === "quest"
						? EXPEDITIONS.some((quest) => quest.id === id)
						: artifact.source === "boss"
							? WORLDS.some((world) => world.boss.id === id)
							: WORLDS.some((world) => world.zones.some((zone) => zone.id === id));
			Assert.true(real);
			Assert.equal(artifact.id, artifactFrom(artifact.source, id)?.id);
		}
		for (const world of WORLDS) {
			Assert.equal(6, setProgress([], world.id).total);
		}
	}

	@Test
	public everySecretGivesAnArtifact() {
		for (const secret of SECRETS) {
			Assert.true(artifactFrom("secret", secret.id) !== undefined);
		}
	}

	@Test
	public duplicatesAndUnknownIdsChangeNothing() {
		const owned: string[] = [];
		Assert.true(addArtifact(owned, "mines_lamp"));
		Assert.false(addArtifact(owned, "mines_lamp"));
		Assert.false(addArtifact(owned, "mines_nothing"));
		Assert.equal(1, owned.size());
		Assert.equal(0, completedSets(owned).size());
	}

	@Test
	public fullSetsGiveTitlesAndBonusesNeverPassTheCap() {
		const owned = ARTIFACTS.map((artifact) => artifact.id);
		Assert.equal(MUSEUM_SETS.size(), completedSets(owned).size());
		Assert.equal(MUSEUM_SETS.size(), museumTitles(owned).size());
		for (const kind of ["money", "luck", "factory"] as const) {
			Assert.true(museumBonus(owned, kind) <= MUSEUM_BONUS_CAP);
			Assert.true(museumBonus(owned, kind) > 0);
			Assert.equal(0, museumBonus([], kind));
		}
	}
}

export = MuseumTests;
