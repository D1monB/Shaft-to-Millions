import { Assert, Test } from "@rbxts/lunit";
import { ORE_IDS } from "../world/ores";
import { LINE_MACHINES } from "../world/line";
import {
	MACHINE_SOUNDS,
	MAX_SPEED_SPREAD,
	MAX_VOLUME_SPREAD,
	ORE_BREAK_SOUNDS,
	SOUNDS,
	SOUND_IDS,
	SoundDef,
	isValidAssetId,
} from "./sounds";

function checkDef(name: string, def: SoundDef): void {
	Assert.true(isValidAssetId(def.assetId), `${name}: bad assetId "${def.assetId}"`);
	Assert.true(def.volume >= 0 && def.volume <= 1, `${name}: volume out of 0..1`);
	Assert.true(def.minGap >= 0 && def.minGap < 5, `${name}: minGap out of range`);
	const speed = def.speed ?? 1;
	Assert.true(speed >= 0.5 && speed <= 2, `${name}: speed out of 0.5..2`);
	const pitch = def.speedSpread ?? 0;
	const loud = def.volumeSpread ?? 0;
	Assert.true(pitch >= 0 && pitch <= MAX_SPEED_SPREAD, `${name}: speed spread`);
	Assert.true(loud >= 0 && loud <= MAX_VOLUME_SPREAD, `${name}: volume spread`);
	// Even at the widest spread the pitch must stay in the range the engine plays well.
	Assert.true(speed * (1 + pitch) <= 2.5 && speed * (1 - pitch) >= 0.4, `${name}: spread leaves the safe pitch`);
}

class SoundConfigTests {
	@Test
	public everySoundIsValid() {
		for (const id of SOUND_IDS) {
			checkDef(id, SOUNDS[id]);
		}
	}

	@Test
	public everyOreHasItsOwnBreakSound() {
		const seen = new Set<string>();
		for (const id of ORE_IDS) {
			const def = ORE_BREAK_SOUNDS[id];
			checkDef(`ore ${id}`, def);
			Assert.true(def.assetId !== "", `ore ${id}: silent break sound`);
			// Same file is fine when the pitch differs: the pair must be unique.
			const key = `${def.assetId}@${def.speed ?? 1}`;
			Assert.false(seen.has(key), `ore ${id}: sounds exactly like another ore`);
			seen.add(key);
		}
	}

	@Test
	public everyMachineSoundsDifferent() {
		const loops = new Set<string>();
		const works = new Set<string>();
		for (const machine of LINE_MACHINES) {
			const def = MACHINE_SOUNDS[machine.id];
			Assert.true(def !== undefined, `machine ${machine.id}: no sounds`);
			if (def === undefined) {
				continue;
			}
			checkDef(`machine ${machine.id} loop`, def.loop);
			checkDef(`machine ${machine.id} work`, def.work);
			const loopKey = `${def.loop.assetId}@${def.loop.speed ?? 1}`;
			const workKey = `${def.work.assetId}@${def.work.speed ?? 1}`;
			Assert.false(loops.has(loopKey), `machine ${machine.id}: hums like another machine`);
			Assert.false(works.has(workKey), `machine ${machine.id}: works like another machine`);
			loops.add(loopKey);
			works.add(workKey);
		}
	}

	@Test
	public assetIdFormat() {
		Assert.true(isValidAssetId(""));
		Assert.true(isValidAssetId("rbxassetid://123456"));
		Assert.false(isValidAssetId("123456"));
		Assert.false(isValidAssetId("rbxassetid://"));
		Assert.false(isValidAssetId("rbxassetid://12a"));
		Assert.false(isValidAssetId("http://example.com/a.mp3"));
	}
}

export = SoundConfigTests;
