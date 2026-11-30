import { Assert, Test } from "@rbxts/lunit";
import { MAX_DEVELOPERS, changeDevList, readDevList } from "./dev-list";

class DevListTests {
	@Test
	public brokenRecordsGiveNobodyARole() {
		for (const raw of [undefined, "5", 5, {}]) {
			Assert.equal(0, readDevList(raw).size());
		}
		Assert.deepEqual([7], readDevList(["1", -3, 0 / 0, math.huge, 1.5, 7, 7]));
	}

	@Test
	public grantAndRevoke() {
		Assert.deepEqual([5, 9], changeDevList([5], 9, true));
		Assert.deepEqual([5], changeDevList([5], 5, true));
		Assert.deepEqual([9], changeDevList([5, 9], 5, false));
		Assert.deepEqual([5], changeDevList([5], 123, false));
	}

	@Test
	public theListIsBounded() {
		let list: number[] = [];
		for (let id = 1; id <= MAX_DEVELOPERS + 5; id++) {
			list = changeDevList(list, id, true);
		}
		Assert.equal(MAX_DEVELOPERS, list.size());
	}
}

export = DevListTests;
