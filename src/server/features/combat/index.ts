// combat feature (server): the arena, hits, rewards and forging requests (decision 074).
// Public API of this feature. Other code imports only from this file.
export { startCombatService } from "./combat-service";
export { onBeforeArenaEnter, refreshWeapon } from "./arena-service";
// The battle core, for the raids.
export {
	battleOf,
	bodyOf,
	clearEnemies,
	enterFight,
	keepInFight,
	registerBattle,
	roll,
	serverNow,
	spawnEnemies,
	stepEnemies,
	takeOutOfFight,
} from "./battle";
export type { Battle } from "./battle";
export type { Enemy, Fighter } from "./arena-types";
export { arenaPlatform } from "./arena-place";
