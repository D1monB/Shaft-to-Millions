// The Expeditions window from the panel mockup. A PREVIEW: the expedition chains exist only as data (content pack,
// decision 078), nothing on the server runs them yet, so every start button says "Soon" and sends nothing.
import React, { useState } from "@rbxts/react";
import { EXPEDITIONS } from "shared/config/expeditions";
import { ART } from "shared/config/icons";
import { Named, WORLDS } from "shared/config/worlds";
import { getLanguage, t } from "client/lib/i18n";
import { Button, Label, RowCard, SideLayout, SideTabs, TEXT_SIZES } from "client/lib/ui-kit";

/** The content pack has English and Ukrainian names; the other languages read the English ones. */
function nameOf(named: Named): string {
	return getLanguage() === "uk" ? named.uk : named.en;
}

const WORLD_ICONS: ReadonlyArray<string> = ["⛏️", "💎", "🌿", "🏛", "🌋", "❄️", "🌀"];
const CHAIN_ART: ReadonlyArray<string> = [ART.quests, ART.portal, ART.trophy];

function ChainList(props: { world: string }) {
	const chains = EXPEDITIONS.filter((chain) => chain.world === props.world);
	return (
		<>
			{chains.map((chain, index) => (
				<RowCard
					key={chain.id}
					icon={CHAIN_ART[index % CHAIN_ART.size()]}
					title={nameOf(chain.name)}
					subtitle={t("expeditions.reward", { essence: chain.essence })}
					progress={{ share: 0, text: t("expeditions.steps", { count: chain.steps.size() }) }}
					action={
						<Button
							text={t("expeditions.soon")}
							variant="slate"
							disabled={true}
							textSize={TEXT_SIZES.small + 2}
							onClick={() => {}}
						/>
					}
					actionWidth={96}
					order={2 + index}
				/>
			))}
		</>
	);
}

export function ExpeditionsPanel() {
	const [world, setWorld] = useState<string>(WORLDS[0].id);
	return (
		<SideLayout
			height={WORLDS.size() * 48}
			tabs={
				<SideTabs
					items={WORLDS.map((entry, index) => ({
						key: entry.id,
						label: nameOf(entry.name),
						icon: WORLD_ICONS[index] ?? "⛏️",
					}))}
					selected={world}
					onSelect={setWorld}
				/>
			}
		>
			<Label text={t("expeditions.note")} tone="muted" size={TEXT_SIZES.small} order={1} />
			<ChainList world={world} />
		</SideLayout>
	);
}
