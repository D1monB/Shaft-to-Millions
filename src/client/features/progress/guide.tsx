// The whole-game guide (decisions 070, 071): a card at the top saying what to do now and a glowing arrow in the world
// leading there. ✕ switches it off; More -> Guide switches it on again (saved). Looks only; nothing moves value.
// Far places are streamed out on this client, so the server publishes their positions as attributes.
import React, { useEffect, useState } from "@rbxts/react";
import { CollectionService, Players, RunService, Workspace } from "@rbxts/services";
import { ATTRIBUTES, TAGS } from "shared/config/map-contract";
import { ORES, isOreId } from "shared/config/ores";
import { StringKey } from "shared/config/i18n";
import { nameKeys } from "shared/features/i18n";
import { PlayerView } from "shared/features/profile";
import { GUIDE_SPOTS, GuideStep, SET_GUIDE_REMOTE, canClaimCalendar, guideStep } from "shared/features/progress";
import { dayOf } from "shared/features/quests";
import { formatMoney } from "shared/lib/format";
import { getView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { hudEdge, hudTop, useCompactScreen } from "client/lib/screen";
import { COLORS, FONTS, RADIUS, SlabFace, TEXT_SIZES } from "client/lib/ui-kit";

const UPDATE_SECONDS = 0.4;
/** On a computer the hint hugs the top edge. */
const TOP_HINT_Y = 8;
/** Closer than this the arrow hides: the player has arrived. */
const ARRIVED = 9;

/** Set right away on a tap, so the card does not wait for the server's answer. */
let localChoice: boolean | undefined;

export function isGuideOn(view: PlayerView): boolean {
	return localChoice ?? !view.guideClosed;
}

export function setGuide(on: boolean): void {
	localChoice = on;
	sendToServer(SET_GUIDE_REMOTE, on);
}

function currentStep(view: PlayerView): GuideStep | undefined {
	if (!isGuideOn(view)) {
		return undefined;
	}
	const hasPlot = Players.LocalPlayer.GetAttribute(GUIDE_SPOTS.plot) !== undefined;
	return guideStep(view, hasPlot, canClaimCalendar(view.calendar, dayOf(os.time())));
}

function spot(holder: Instance, name: string): Vector3 | undefined {
	const value = holder.GetAttribute(name);
	return typeIs(value, "Vector3") ? value : undefined;
}

/** The nearest ore block of a layer on this client, else the server's spot for that layer. */
function oreSpot(layer: number, from: Vector3): Vector3 | undefined {
	let best: Vector3 | undefined;
	for (const node of CollectionService.GetTagged(TAGS.OreNode)) {
		const oreId = node.GetAttribute(ATTRIBUTES.OreId);
		if (!isOreId(oreId) || ORES[oreId].layer !== layer || !node.IsDescendantOf(Workspace)) {
			continue;
		}
		const position = node.IsA("Model") ? node.GetPivot().Position : (node as BasePart).Position;
		if (best === undefined || position.sub(from).Magnitude < best.sub(from).Magnitude) {
			best = position;
		}
	}
	return best ?? spot(Workspace, `${GUIDE_SPOTS.layer}${layer}`);
}

function targetOf(step: GuideStep, from: Vector3): Vector3 | undefined {
	const player = Players.LocalPlayer;
	if (step.kind === "mine" || step.kind === "descend" || step.kind === "save") {
		return oreSpot(step.layer ?? 1, from);
	}
	if (step.kind === "plot") {
		return spot(Workspace, GUIDE_SPOTS.freePlot);
	}
	if (step.kind === "sell") {
		return spot(player, GUIDE_SPOTS.sell) ?? spot(player, GUIDE_SPOTS.plot);
	}
	if (step.kind === "silo") {
		return spot(player, GUIDE_SPOTS.silo) ?? spot(player, GUIDE_SPOTS.plot);
	}
	if (step.kind === "machine") {
		return spot(player, GUIDE_SPOTS.machine) ?? spot(player, GUIDE_SPOTS.plot);
	}
	return step.kind === "gear" ? spot(Workspace, `${GUIDE_SPOTS.shop}${step.slot}`) : undefined;
}

function stepText(step: GuideStep): string {
	const layer = step.layer !== undefined ? t(nameKeys.layer(step.layer)) : "";
	let name = "";
	if (step.item !== undefined) {
		name = t(step.slot !== undefined ? nameKeys.gear(step.item) : nameKeys.machine(step.item));
	}
	return t(`guide.${step.kind}` as StringKey, { layer, name, price: formatMoney(step.price ?? 0) });
}

interface Arrow {
	readonly marker: Part;
	readonly start: Attachment;
}

let arrow: Arrow | undefined;

function makeArrow(root: BasePart): Arrow {
	const marker = new Instance("Part");
	marker.Name = "GuideArrow";
	marker.Anchored = true;
	marker.CanCollide = false;
	marker.CanQuery = false;
	marker.CanTouch = false;
	marker.Transparency = 1;
	marker.Size = new Vector3(1, 1, 1);
	const finish = new Instance("Attachment");
	finish.Parent = marker;
	const gui = new Instance("BillboardGui");
	gui.Size = UDim2.fromOffset(56, 56);
	gui.StudsOffsetWorldSpace = new Vector3(0, 5, 0);
	gui.AlwaysOnTop = true;
	const label = new Instance("TextLabel");
	label.BackgroundTransparency = 1;
	label.Size = UDim2.fromScale(1, 1);
	label.Text = "⬇";
	label.TextScaled = true;
	label.TextColor3 = COLORS.gold;
	label.TextStrokeTransparency = 0;
	label.Parent = gui;
	gui.Parent = marker;
	const start = new Instance("Attachment");
	start.Parent = root;
	const beam = new Instance("Beam");
	beam.Attachment0 = start;
	beam.Attachment1 = finish;
	beam.Color = new ColorSequence(COLORS.gold);
	beam.Width0 = 0.5;
	beam.Width1 = 0.5;
	beam.FaceCamera = true;
	beam.LightEmission = 1;
	beam.Transparency = new NumberSequence(0.4);
	beam.Parent = marker;
	marker.Parent = Workspace;
	return { marker, start };
}

function removeArrow(): void {
	arrow?.marker.Destroy();
	arrow?.start.Destroy();
	arrow = undefined;
}

function updateArrow(): void {
	const view = getView();
	const step = view !== undefined ? currentStep(view) : undefined;
	const root = Players.LocalPlayer.Character?.FindFirstChild("HumanoidRootPart");
	if (step === undefined || root === undefined || !root.IsA("BasePart")) {
		removeArrow();
		return;
	}
	const target = targetOf(step, root.Position);
	if (target === undefined || target.sub(root.Position).Magnitude < ARRIVED) {
		removeArrow();
		return;
	}
	if (arrow === undefined || arrow.start.Parent !== root) {
		removeArrow();
		arrow = makeArrow(root);
	}
	arrow.marker.Position = target.add(new Vector3(0, 2, 0));
}

export function startGuideArrow(): void {
	let elapsed = 0;
	RunService.Heartbeat.Connect((dt) => {
		elapsed += dt;
		if (elapsed >= UPDATE_SECONDS) {
			elapsed = 0;
			updateArrow();
		}
	});
}

/** From the top of the right-hand group to the hint on a compact screen: under the goal banner. */
const COMPACT_HINT_BELOW = 114;

/**
 * The hint: what to do now, and a button that switches the guide off. It stays out of the play area: a slim line at the
 * very top on a computer, and under the goal banner in the top right corner on a phone, where the middle must stay
 * clear.
 */
export function GuideCard() {
	const [words, setWords] = useState("");
	const compact = useCompactScreen();
	useEffect(() => {
		let running = true;
		task.spawn(() => {
			while (running) {
				const view = getView();
				const step = view !== undefined ? currentStep(view) : undefined;
				setWords(step !== undefined ? stepText(step) : "");
				task.wait(UPDATE_SECONDS);
			}
		});
		return () => {
			running = false;
		};
	}, []);
	if (words === "") {
		return undefined;
	}
	return (
		<frame
			AnchorPoint={new Vector2(compact ? 1 : 0.5, 0)}
			Position={
				compact
					? new UDim2(1, -hudEdge(true), 0, hudTop(true) + COMPACT_HINT_BELOW)
					: new UDim2(0.5, -60, 0, TOP_HINT_Y)
			}
			Size={new UDim2(0, compact ? 300 : 340, 0, 40)}
			BackgroundTransparency={1}
		>
			<SlabFace radius={RADIUS.medium} accent={COLORS.gold} glow={false} />
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 12, 0, 3)}
				Size={new UDim2(1, -54, 1, -6)}
				Font={FONTS.display}
				Text={`👉 ${words}`}
				TextColor3={COLORS.white}
				TextScaled={true}
				TextWrapped={true}
				TextXAlignment={Enum.TextXAlignment.Left}
				ZIndex={2}
			>
				<uitextsizeconstraint MaxTextSize={TEXT_SIZES.small + 1} MinTextSize={10} />
			</textlabel>
			<textbutton
				AnchorPoint={new Vector2(1, 0.5)}
				Position={new UDim2(1, -5, 0.5, 0)}
				Size={new UDim2(0, 32, 0, 32)}
				BackgroundColor3={COLORS.canyonDark}
				Font={FONTS.display}
				Text="X"
				TextSize={TEXT_SIZES.body}
				TextColor3={COLORS.white}
				ZIndex={3}
				Event={{
					Activated: () => {
						setWords("");
						removeArrow();
						setGuide(false);
					},
				}}
			>
				<uicorner CornerRadius={RADIUS.small} />
			</textbutton>
		</frame>
	);
}
