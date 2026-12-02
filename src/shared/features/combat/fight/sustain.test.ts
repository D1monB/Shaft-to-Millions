import { Assert, Test } from "@rbxts/lunit";
import { ARENA } from "shared/config/combat/arena";
import { addStyleHit, newStyleState, sustainStyle } from "./actions";

class SustainStyleTests {
	@Test
	public itKeepsALivingComboWithoutGrowingIt() {
		const style = newStyleState();
		addStyleHit(style, 10);
		sustainStyle(style, 11);
		Assert.equal(1, style.hits);
		Assert.equal(11 + ARENA.comboResetSeconds, style.expiresAt);
	}

	@Test
	public itNeitherStartsNorRevivesACombo() {
		const style = newStyleState();
		sustainStyle(style, 10);
		Assert.equal(0, style.hits);
		addStyleHit(style, 10);
		const endsAt = style.expiresAt;
		sustainStyle(style, endsAt + 1);
		sustainStyle(style, 0 / 0);
		Assert.equal(endsAt, style.expiresAt);
	}
}

export = SustainStyleTests;
