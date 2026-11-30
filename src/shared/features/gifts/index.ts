// gifts feature (shared): free rewards for time played today (decision 077).
// Public API of this feature. Other code imports only from this file.
export { addPlaytime, claimGift, giftMoney, newGiftState, nextGift, repairGifts, rollGiftDay } from "./gifts";
export type { GiftReward, GiftState, NextGift } from "./gifts";
export const CLAIM_GIFT_REMOTE = "ClaimGift";
