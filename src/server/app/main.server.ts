// Server bootstrap. Starts feature services in a fixed order:
// 1. Studio placeholders (so tagged objects exist before services look for them),
// 2. feature services (they register remotes and "profile loaded" listeners),
// 3. profile last, so every listener is in place before the first player's data loads.
import { startArmorService } from "server/features/armor";
import { startKitsService } from "server/features/kits";
import { setupChestTerminals, startChestsService } from "server/features/chests";
import { startCombatService } from "server/features/combat";
import { startGiftsService } from "server/features/gifts";
import { startDevtoolsService } from "server/features/devtools";
import { startDrillService } from "server/features/drill";
import { startEquipmentService } from "server/features/equipment";
import { startLanguageService } from "server/features/i18n";
import { startLayersService } from "server/features/layers";
import { startLeaderboardService } from "server/features/leaderboard";
import { startLiftService } from "server/features/lift";
import { startLineService } from "server/features/line";
import { startMiningService } from "server/features/mining";
import { startMovementService } from "server/features/movement";
import { startProfileService } from "server/features/profile";
import { startQuestsService } from "server/features/quests";
import { startBoostersService } from "server/features/boosters";
import { startStoreService } from "server/features/store";
import { startBaseService } from "server/features/base";
import { startAuraRollService } from "server/features/aura-roll";
import { startEventsService } from "server/features/events";
import { startHealthService } from "server/features/health";
import { startAdminService } from "server/features/admin";
import { startPromoService } from "server/features/promo";
import { startRaids } from "server/features/raids";
import { startCreatures, startProgressService } from "server/features/progress";
import { startSellingService } from "server/features/selling";
import { startSettingsService } from "server/features/settings";
import { startTravelService } from "server/features/travel";
import { startAnalyticsService } from "server/features/analytics";
import { startUpgradesService } from "server/features/upgrades";
import {
	buildBasePlaceholders,
	buildChestPlaceholders,
	buildLayerPlaceholders,
	buildPlotPlaceholders,
	spawnMapOre,
} from "server/features/world";

// The map author's ore spawn points first: with real ore on the map, no ore placeholders are built.
spawnMapOre();
buildBasePlaceholders();
buildLayerPlaceholders();
// The map author's chest terminals first: with real Chest stands on the map, no chest placeholders are built.
setupChestTerminals();
buildChestPlaceholders();
buildPlotPlaceholders();

startMiningService();
startCombatService();
startRaids();
startArmorService();
startKitsService();
startGiftsService();
startUpgradesService();
startSellingService();
startLayersService();
startMovementService();
startTravelService();
startLiftService();
startDrillService();
startLineService();
// After the line: its offline run uses the base as it was left, so a build finished just before joining does not
// count for the whole time away. The base's own listener then finishes it.
startBaseService();
startChestsService();
startEquipmentService();
startDevtoolsService();
startLeaderboardService();
startLanguageService();
startSettingsService();
startQuestsService();
startBoostersService();
startStoreService();
startAuraRollService();
startEventsService();
startHealthService();
startAdminService();
startPromoService();
startProgressService();
startAnalyticsService();
startCreatures();

startProfileService();
