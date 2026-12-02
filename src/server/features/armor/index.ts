// armor feature (server): wear/sell requests, monster drops, and the health and defense of worn armor.
// Public API of this feature. Other code imports only from this file.
export { applyHealth, armorHit, grantArmorDrop, setArmorChangeGuard, startArmorService } from "./armor-service";
