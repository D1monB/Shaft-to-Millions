// Checks what the DataStore really holds, without Roblox API, so it is unit tested.

/** True when the saved table lists this receipt as granted. Anything malformed counts as not saved. */
export function snapshotHasPurchase(saved: unknown, purchaseId: string): boolean {
	if (!typeIs(saved, "table")) {
		return false;
	}
	const ids = (saved as { purchaseIds?: unknown }).purchaseIds;
	return typeIs(ids, "table") && (ids as defined[]).includes(purchaseId);
}
