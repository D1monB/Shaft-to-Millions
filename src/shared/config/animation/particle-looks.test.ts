import { Assert, Test } from "@rbxts/lunit";
import { COMBAT_ART_NAMES } from "./combat-art";
import { ELEMENT_LOOKS } from "./element-looks";
import { PARTICLE_KINDS, PARTICLE_KIND_IDS } from "./particle-kinds";

const ELEMENTS = ["none", "crystal", "fire", "frost", "storm", "nature"] as const;

class ParticleLookTests {
	@Test
	public everyKindHasASaneRecipe() {
		for (const id of PARTICLE_KIND_IDS) {
			const def = PARTICLE_KINDS[id];
			Assert.true(def.lifetime[0] > 0 && def.lifetime[0] <= def.lifetime[1], `${id} lifetime`);
			Assert.true(def.speed[0] >= 0 && def.speed[0] <= def.speed[1], `${id} speed`);
			Assert.true(def.size[0] >= 0 && def.size[1] >= 0 && def.size[0] + def.size[1] > 0, `${id} size`);
			Assert.true(def.glow >= 0 && def.glow <= 1, `${id} glow`);
			Assert.true(def.startTransparency >= 0 && def.startTransparency < 1, `${id} transparency`);
			Assert.true(def.fallback !== "", `${id} needs a texture that ships with Roblox`);
			Assert.true((COMBAT_ART_NAMES as ReadonlyArray<string>).includes(def.art), `${id} art slot`);
			if (def.then !== undefined) {
				Assert.true((COMBAT_ART_NAMES as ReadonlyArray<string>).includes(def.then), `${id} second slot`);
			}
			// Nothing lives long enough to clutter a phone screen.
			Assert.true(def.lifetime[1] <= 1.5, `${id} lives too long`);
		}
	}

	@Test
	public everyElementHasColoursAndParticlesOfKnownKinds() {
		for (const element of ELEMENTS) {
			const look = ELEMENT_LOOKS[element];
			for (const color of [...look.core, ...look.edge]) {
				Assert.true(color >= 0 && color <= 255);
			}
			Assert.true(look.hit.size() > 0 && look.swing.size() > 0, `${element} has particles`);
			for (const mix of [...look.hit, ...look.swing]) {
				Assert.notEqual(undefined, PARTICLE_KINDS[mix.kind]);
				Assert.true(mix.count > 0 && mix.count <= 14, `${element} ${mix.kind} count`);
			}
		}
	}
}

export = ParticleLookTests;
