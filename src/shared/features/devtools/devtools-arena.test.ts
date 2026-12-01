import { Assert, Test } from "@rbxts/lunit";
import { createDefaultProfileData } from "shared/features/profile";
import { DEV_ARENA_RECORDS, DEV_RAID_TOKENS, applyDevCommand, parseDevCommand } from "./devtools";

class DevtoolsArenaTests {
	@Test
	public onlyPresetRecordsAreAccepted() {
		for (const wave of DEV_ARENA_RECORDS) {
			Assert.true(parseDevCommand(["arenaRecord", wave]) !== undefined);
		}
		for (const bad of [0, 20, 1_000, -1, 0 / 0, math.huge, "19"]) {
			Assert.undefined(parseDevCommand(["arenaRecord", bad]));
		}
		Assert.undefined(parseDevCommand(["arenaRecord"]));
		Assert.undefined(parseDevCommand(["raidTokens", 999]));
	}

	@Test
	public theyChangeOnlyTheirOwnValue() {
		const data = createDefaultProfileData();
		applyDevCommand(data, { kind: "arenaRecord", wave: 19 });
		applyDevCommand(data, { kind: "arenaRecord", wave: 9 });
		applyDevCommand(data, { kind: "raidTokens" });
		Assert.equal(19, data.combat.bestWave);
		Assert.equal(DEV_RAID_TOKENS, data.guardian.tokens);
		Assert.equal(0, data.money);
	}
}

export = DevtoolsArenaTests;
