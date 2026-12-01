// What the client asks about parties, raids and relics, and what the server tells it. Intent only.

/** (action: PartyAction, number?) where the number is a user id (invite, kick), a party id (accept, decline) or a tier. */
export const RAID_PARTY_REMOTE = "RaidParty";
/** () from the party leader. */
export const RAID_START_REMOTE = "RaidStart";
/** (relic id) */
export const RELIC_BUY_REMOTE = "RelicBuy";
/** (relic id, or "" for none) */
export const RELIC_CHOOSE_REMOTE = "RelicChoose";
/** Server -> client: RaidLobbyView. */
export const RAID_STATE_REMOTE = "RaidState";

export type PartyAction = "create" | "invite" | "accept" | "decline" | "leave" | "kick" | "tier";

/** Server -> client, once after a run: RaidResult. */
export const RAID_RESULT_REMOTE = "RaidResult";

export interface RaidResult {
	readonly won: boolean;
	/** Position in RAID_TIERS. */
	readonly tier: number;
	/** How long the run lasted. */
	readonly seconds: number;
	/** Tokens this player got, the weekly bonus apart. 0 = did not fight the guardian enough. */
	readonly tokens: number;
	readonly weeklyBonus: number;
	/** A new fastest win on this tier. */
	readonly newBest: boolean;
	readonly team: ReadonlyArray<{ readonly userId: number; readonly share: number }>;
}

export interface RaidLobbyView {
	readonly party?: { readonly leader: number; readonly members: ReadonlyArray<number>; readonly tier: number };
	readonly invites: ReadonlyArray<{ readonly party: number; readonly from: number }>;
	/** This player's party: waiting to be moved in, or already fighting. */
	readonly state: "idle" | "lobby" | "running";
	/** Seconds of the lobby that are left. */
	readonly startsIn: number;
	/** Another party is using the raid floor. */
	readonly busy: boolean;
}

export const IDLE_LOBBY: RaidLobbyView = { invites: [], state: "idle", startsIn: 0, busy: false };
