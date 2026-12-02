import { Assert, Test } from "@rbxts/lunit";
import { MAX_RELIC_LEVEL } from "shared/config/combat/relics";
import { PlainTable } from "shared/lib/tables";
import { loadProfileData } from "../saves/load-profile-data";
import { createDefaultProfileData } from "../schema";

function loadWith(mutate: (raw: PlainTable) => void) {
	const raw = createDefaultProfileData() as unknown as PlainTable;
	mutate(raw);
	const result = loadProfileData(raw);
	if (!result.ok) {
		Assert.fail(`load failed: ${result.reason}`);
		throw "unreachable";
	}
	return result;
}

// Guardian raid tokens and relics in old and broken saves.
class SanitizeRaidSaveTests {
	@Test
	public oldSavesGetDefaultsWithoutRepairs() {
		const old = loadWith((raw) => {
			raw.guardian = undefined;
			raw.relics = undefined;
		});
		Assert.equal(0, old.data.guardian.tokens);
		Assert.equal(0, old.data.guardian.paidRuns.size());
		Assert.undefined(old.data.relics.active);
		Assert.equal(0, old.repairs.size());
	}

	@Test
	public junkIsRepairedNeverRefused() {
		const runs: defined[] = ["a", "a", 5];
		for (let i = 0; i < 80; i++) {
			runs.push(`run_${i}`);
		}
		const result = loadWith((raw) => {
			raw.guardian = { tokens: 0 / 0, paidRuns: runs, bonusDay: math.huge } as unknown as PlainTable;
			raw.relics = { levels: { second_wind: 99 }, active: "thunder_echo" } as unknown as PlainTable;
		});
		Assert.equal(0, result.data.guardian.tokens);
		Assert.equal(30, result.data.guardian.paidRuns.size());
		Assert.equal("run_79", result.data.guardian.paidRuns[29]);
		Assert.equal(MAX_RELIC_LEVEL, result.data.relics.levels.second_wind);
		Assert.undefined(result.data.relics.active);
	}

	@Test
	public goodValuesSurviveLoading() {
		const result = loadWith((raw) => {
			raw.guardian = { tokens: 55, paidRuns: ["x"], bonusDay: 20_000 } as unknown as PlainTable;
			raw.relics = { levels: { party_beacon: 2 }, active: "party_beacon" } as unknown as PlainTable;
		});
		Assert.equal(55, result.data.guardian.tokens);
		Assert.equal("x", result.data.guardian.paidRuns[0]);
		Assert.equal(2, result.data.relics.levels.party_beacon);
		Assert.equal("party_beacon", result.data.relics.active);
		Assert.equal(0, result.repairs.size());
	}
}

export = SanitizeRaidSaveTests;
