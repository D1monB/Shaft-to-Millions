// admin feature (shared): the developer panel's rules (decision 068).
// Public API of this feature. Other code imports only from this file.
export {
	MAX_ENEMIES_FOR_SPAWN,
	MAX_GIVE_CRYSTALS,
	MAX_GIVE_MONEY,
	OWNER_USER_ID,
	isAdminAction,
	isAllowed,
	parseAdminRequest,
	parseSpawnRequest,
	roleOf,
} from "./admin";
export type { AdminAction, AdminRequest, AdminRole } from "./admin";
export { changeDevList, readDevList } from "./dev-list";

/** Client -> server: (action, targetUserId, amount?). Checked against the sender's role on the server. */
export const ADMIN_ACTION_REMOTE = "AdminAction";
/** Player attribute (server-set): "owner" or "dev"; absent for everyone else. */
export const ADMIN_ROLE_ATTRIBUTE = "AdminRole";

/** Client -> server: (enemyId). A developer adds one enemy to their own battle, to test it. Pays nothing. */
export const ADMIN_SPAWN_REMOTE = "AdminSpawn";
