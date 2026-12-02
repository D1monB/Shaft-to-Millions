// promo feature (client): the promo code entry in the More menu (decision 068).
// Public API of this feature. Other code imports only from this file.
import { UI_ART } from "shared/config/ui/ui-art";
import React, { useState } from "@rbxts/react";
import { CODE_MIN_LENGTH, REDEEM_CODE_REMOTE } from "shared/features/promo";
import { refreshHud, registerHudButton } from "client/features/hud";
import { t } from "client/lib/i18n";
import { openPanel } from "client/lib/panels";
import { sendToServer } from "client/lib/remotes";
import { TextField } from "client/lib/text-field";
import { adoptMapCodes, hasMapCodes, openMapCodes } from "./map-codes";
import { Button, Label } from "client/lib/ui-kit";

function PromoPanel() {
	const [code, setCode] = useState("");
	return (
		<>
			<Label text={t("promo.info")} tone="muted" order={1} />
			<TextField placeholder={t("promo.placeholder")} value={code} onChange={setCode} order={2} />
			<Button
				text={t("promo.redeem")}
				variant="success"
				height={48}
				shine={true}
				disabled={code.size() < CODE_MIN_LENGTH}
				onClick={() => sendToServer(REDEEM_CODE_REMOTE, code)}
				order={3}
			/>
		</>
	);
}

export function startPromoController(): void {
	adoptMapCodes(refreshHud);
	registerHudButton("🎟", () => t("menu.mapCodes"), openMapCodes, 303, "secondary", hasMapCodes);
	registerHudButton(
		UI_ART.sys_promo,
		() => t("menu.promo"),
		() => openPanel({ key: "promo", title: t("promo.title"), icon: "🎁", render: () => <PromoPanel /> }),
		402,
		"success",
	);
}
