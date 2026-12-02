// progress feature (shared): what keeps players coming back (decision 070): the guide, calendar, rebirth, titles,
// friend bonus, live events and taming. Public API of this feature. Other code imports only from this file.
export { calendarReward, canClaimCalendar, claimCalendarDay, newCalendarState } from "./events/calendar";
export type { CalendarState, DayReward } from "./events/calendar";
export { REBIRTH_REWARD_CRYSTALS, canRebirth, rebirthMultiplier, rebirthPrice } from "./levels/rebirth";
export { ACHIEVEMENTS, TITLE_HIDDEN, findAchievement, isUnlocked, rankOf, shownTitle } from "./levels/titles";
export type { AchievementDef, AchievementStats } from "./levels/titles";
export { TUTORIAL_ORE, menuUnlocked, tutorialStep } from "./guide/tutorial";
export type { TutorialStats, TutorialStep } from "./guide/tutorial";
export { liveBonuses, liveEventAt } from "./events/live-events";
export type { LiveBonuses } from "./events/live-events";
export { friendBonus } from "./events/social";
export { canOffer, creatureOfLayer, tames } from "./collection/taming";
export type { TameCheck } from "./collection/taming";
export { statsOfProfile, tutorialStatsOf } from "./levels/stats";
export { addXp, levelOfXp, xpForEnemy, xpForOre } from "./levels/xp";
export type { PlayerLevel } from "./levels/xp";
export { FIRST_FIGHT_MACHINES, guideStep } from "./guide/guide-step";
export { weaponNeeds } from "./guide/weapon-needs";
export { bossCores, coreBonuses, coreKind, nextCoreWave, playerBagCapacity } from "./collection/boss-cores";
export type { CoreBonuses, CoreKind } from "./collection/boss-cores";
export { BOSS_CORE_BAG_BONUS, BOSS_CORE_LINE_SPEED, MAX_BOSS_CORES } from "./tuning";
export type { NeedKind, WeaponNeed, WeaponNeeds } from "./guide/weapon-needs";
export type { GuideKind, GuideStep } from "./guide/guide-step";

/** Client -> server: () claims today's calendar square. */
export const CLAIM_CALENDAR_REMOTE = "ClaimCalendar";
/** Client -> server: () starts over for a permanent money bonus. */
export const REBIRTH_REMOTE = "Rebirth";
/** Client -> server: (shown: boolean) shows or hides the rank over the head. */
export const SET_TITLE_REMOTE = "SetTitle";
/** Client -> server: (on: boolean) switches the guide on or off. */
export const SET_GUIDE_REMOTE = "SetGuide";
/**
 * Attributes the server publishes for the guide arrow: on the player (their plot, seller, silo, next machine) and on
 * Workspace (a free plot, `ShopSpot_<slot>` and `LayerSpot_<n>`).
 */
export const GUIDE_SPOTS = {
	plot: "PlotSpot",
	sell: "SellSpot",
	silo: "SiloSpot",
	machine: "MachineSpot",
	freePlot: "FreePlotSpot",
	shop: "ShopSpot_",
	layer: "LayerSpot_",
} as const;
/** Player attribute: the id of the rank shown over the head. */
export const TITLE_ATTRIBUTE = "Title";
/** Player attribute: money bonus from friends on this server (0.2 = +20%). */
export const FRIEND_BONUS_ATTRIBUTE = "FriendBonus";
/** Tag and attribute of a wild creature that can be tamed. */
export const CREATURE_TAG = "TameCreature";
export const CREATURE_LAYER_ATTRIBUTE = "CreatureLayer";
