// Today's next playtime gift (decision 077), at the top of the quests panel.
import React from "@rbxts/react";
import { PLAYTIME_GIFTS, PlaytimeGift } from "shared/config/gifts";
import { CLAIM_GIFT_REMOTE, giftMoney, nextGift } from "shared/features/gifts";
import { PlayerView } from "shared/features/profile";
import { formatMoney } from "shared/lib/format";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { Button, Card, Label } from "client/lib/ui-kit";

function rewardLine(gift: PlaytimeGift, layer: number): string {
	const parts: string[] = [];
	if (gift.money !== undefined) {
		parts.push(formatMoney(giftMoney(gift, layer)));
	}
	if (gift.essence !== undefined) {
		parts.push(`🔷 ${gift.essence}`);
	}
	if (gift.crystals !== undefined) {
		parts.push(`💎 ${gift.crystals}`);
	}
	return parts.join("  ·  ");
}

export function GiftCard(props: { view: PlayerView; order: number }) {
	const upcoming = nextGift(props.view.gifts);
	if (upcoming === undefined) {
		return <Label text={t("gifts.done")} tone="muted" order={props.order} />;
	}
	const ready = upcoming.secondsLeft <= 0;
	return (
		<Card order={props.order} gap={6}>
			<Label
				text={t("gifts.title", { number: upcoming.number, count: PLAYTIME_GIFTS.size() })}
				display={true}
				order={1}
			/>
			<Label text={rewardLine(upcoming.gift, props.view.deepestLayer)} tone="gold" order={2} />
			<Button
				text={ready ? t("quests.claim") : t("gifts.wait", { minutes: math.ceil(upcoming.secondsLeft / 60) })}
				variant="success"
				height={44}
				shine={ready}
				disabled={!ready}
				onClick={() => sendToServer(CLAIM_GIFT_REMOTE)}
				order={3}
			/>
		</Card>
	);
}
