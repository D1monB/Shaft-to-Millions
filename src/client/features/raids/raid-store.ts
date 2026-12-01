import { IDLE_LOBBY, RaidLobbyView } from "shared/features/raids";
import { Store } from "client/lib/store";

/** What the server last said about this player's party and invites. */
export const lobbyStore = new Store<RaidLobbyView>(IDLE_LOBBY);
