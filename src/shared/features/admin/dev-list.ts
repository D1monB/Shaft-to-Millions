// The list of developers (decision 072). It lives in its own DataStore, so the owner can remove a role while that
// developer is offline or on another server.
import { isIntegerInRange } from "shared/lib/validate";
import { MAX_USER_ID } from "./admin";

export const MAX_DEVELOPERS = 20;

/** Reads the stored list; anything malformed is dropped, so a broken record gives nobody a role. */
export function readDevList(raw: unknown): number[] {
	const list: number[] = [];
	if (typeIs(raw, "table")) {
		for (const id of raw as unknown[]) {
			if (isIntegerInRange(id, 1, MAX_USER_ID) && !list.includes(id) && list.size() < MAX_DEVELOPERS) {
				list.push(id);
			}
		}
	}
	return list;
}

/** The list with `userId` added or removed. */
export function changeDevList(raw: unknown, userId: number, grant: boolean): number[] {
	const list = readDevList(raw).filter((id) => id !== userId);
	if (grant && list.size() < MAX_DEVELOPERS) {
		list.push(userId);
	}
	return list;
}
