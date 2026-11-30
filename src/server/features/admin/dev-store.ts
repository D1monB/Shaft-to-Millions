// The developer list in its DataStore, cached per server and refreshed, so a removed role stops working
// everywhere within a minute. Until the first successful read nobody but the owner has a role.
import { DataStoreService } from "@rbxts/services";
import { changeDevList, readDevList } from "shared/features/admin";

const STORE_NAME = "AdminRoles_v1";
const KEY = "developers";
const REFRESH_SECONDS = 60;

let developers: number[] = [];

export function isListedDeveloper(userId: number): boolean {
	return developers.includes(userId);
}

/** YIELDS. Adds or removes a developer. False when the store failed or the list is full. */
export function setListedDeveloper(userId: number, grant: boolean): boolean {
	const [ok, err] = pcall(() => {
		let written: number[] = [];
		DataStoreService.GetDataStore(STORE_NAME).UpdateAsync(KEY, (old: unknown) => {
			written = changeDevList(old, userId, grant);
			// eslint-disable-next-line roblox-ts/no-user-defined-lua-tuple
			return [written] as unknown as LuaTuple<[number[]]>;
		});
		developers = written;
	});
	if (!ok) {
		warn(`[admin] developer list write failed: ${err}`);
	}
	// A full list silently leaves a grant out: that must not be reported as done.
	return ok && developers.includes(userId) === grant;
}

export function startDevStore(onChanged: () => void): void {
	task.spawn(() => {
		for (;;) {
			const [ok, result] = pcall(() => {
				const [value] = DataStoreService.GetDataStore(STORE_NAME).GetAsync(KEY);
				return value;
			});
			// A failed read keeps the last known list.
			if (ok) {
				developers = readDevList(result);
				onChanged();
			}
			task.wait(REFRESH_SECONDS);
		}
	});
}
