// quests feature (client): the quests window, the "Quests" and gift buttons of the main screen (decision 055).
// Public API of this feature. Other code imports only from this file.
import React from "@rbxts/react";
import { nextGift } from "shared/features/gifts";
import { dayOf } from "shared/features/quests";
import { setHudAction, setHudBadge } from "client/features/hud";
import { t } from "client/lib/i18n";
import { openPanel } from "client/lib/panels";
import { QuestTab, QuestsWindow } from "./quests-panel";

/** The window draws itself, after its mockup. */
function openQuests(tab: QuestTab): void {
	openPanel({
		key: `quests_${tab}`,
		title: t("quests.title"),
		ownWindow: true,
		render: () => <QuestsWindow tab={tab} />,
	});
}

export function startQuestsController(): void {
	setHudAction("quests", () => openQuests("daily"));
	// The gift button: the login streak and the playtime gift are in the "Rewards" tab.
	setHudAction("gift", () => openQuests("rewards"));
	setHudBadge("gift", (view) => {
		const quests = view.quests;
		const today = dayOf(os.time());
		const streak = quests.loginDay === today && quests.streakClaimedDay !== today && quests.streak >= 1;
		const gift = nextGift(view.gifts);
		return streak || (gift !== undefined && gift.secondsLeft <= 0);
	});
}
