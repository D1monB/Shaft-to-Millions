// The whole-game guide (decisions 070, 071): a card at the top saying what to do now and a glowing arrow in the world
// leading there. ✕ switches it off; More -> Guide switches it on again (saved). Looks only; nothing moves value.
// Far places are streamed out on this client, so the server publishes their positions as attributes.
import React, { useEffect, useState } from "@rbxts/react";
import { CollectionService, Players, RunService, StarterGui, Workspace } from "@rbxts/services";
import { ATTRIBUTES, TAGS } from "shared/config/world/map-contract";
import { ORES, isOreId } from "shared/config/world/ores";
import { StringKey } from "shared/config/i18n";
import { nameKeys } from "shared/features/i18n";
import { PlayerView } from "shared/features/profile";
import {
	GUIDE_SPOTS,
	GuideStep,
	SET_GUIDE_REMOTE,
	WeaponNeed,
	canClaimCalendar,
	guideStep,
	weaponNeeds,
} from "shared/features/progress";
import { dayOf } from "shared/features/quests";
import { formatCompact, formatMoney } from "shared/lib/format";
import { HudAction, runHudAction } from "client/features/hud";
import { getView } from "client/features/profile";
import { t } from "client/lib/i18n";
import { sendToServer } from "client/lib/remotes";
import { hudEdge, hudTop, useCompactScreen } from "client/lib/screen";
import { COLORS, FONTS, MIN_TOUCH, RADIUS, SlabFace, TEXT_SIZES } from "client/lib/ui-kit";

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
	if (step.kind === "forge" && step.item !== undefined) {
		name = t(nameKeys.weapon(step.item));
	} else if (step.item !== undefined) {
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
	// The top right corner is ours (the money bar, and on a phone the guide card): Roblox's player list would cover it,
	// and we have our own boards.
	pcall(() => StarterGui.SetCoreGuiEnabled(Enum.CoreGuiType.PlayerList, false));
	let elapsed = 0;
	RunService.Heartbeat.Connect((dt) => {
		elapsed += dt;
		if (elapsed >= UPDATE_SECONDS) {
			elapsed = 0;
			updateArrow();
		}
	});
}

/** From the top of the right-hand group to the card on a compact screen: under the money bar. */
const COMPACT_BELOW_TOP_BAR = 62;
/** The words alone; tall enough that tapping the card is comfortable on a phone. */
const HEIGHT = 48;
/** Added under the words by the savings bar and by the two lines about the next weapon. */
const BAR_ROOM = 10;
const WEAPON_ROOM = 36;

/** Steps the card itself can carry out: tapping it opens the right panel. The others have the arrow in the world. */
const STEP_ACTIONS: { readonly [kind: string]: HudAction | undefined } = { fight: "arena", forge: "armory" };

const NEED_ICONS: { readonly [K in WeaponNeed["kind"]]: string } = {
	money: "$",
	ore: "🎒",
	essence: "🔷",
	wave: "🏆",
};

function needText(need: WeaponNeed): string {
	const shown = (value: number) => (need.kind === "wave" ? `${value}` : formatCompact(value));
	const icon = NEED_ICONS[need.kind];
	const body =
		need.kind === "money"
			? `${icon}${shown(need.have)}/${shown(need.need)}`
			: `${icon} ${shown(need.have)}/${shown(need.need)}`;
	return need.have >= need.need ? `<font color="#5CE68A">${body}</font>` : body;
}

/** The next weapon and what it still asks for: the one goal that needs the mine, the factory and the arena. */
function weaponLine(view: PlayerView): string {
	const needs = weaponNeeds(view);
	if (needs === undefined) {
		return "";
	}
	const name = t(nameKeys.weapon(needs.weapon)).gsub("&", "&amp;")[0].gsub("<", "&lt;")[0];
	return `⚔️ ${name}\n${needs.parts.map(needText).join("   ")}`;
}

interface Shown {
	readonly words: string;
	readonly weapon: string;
	/** 0..1 while saving up; -1 otherwise. */
	readonly saved: number;
	readonly action?: HudAction;
}

const NOTHING: Shown = { words: "", weapon: "", saved: -1 };

function shownNow(): Shown {
	const view = getView();
	const step = view !== undefined ? currentStep(view) : undefined;
	if (view === undefined || step === undefined) {
		return NOTHING;
	}
	const price = step.price ?? 0;
	return {
		words: stepText(step),
		weapon: weaponLine(view),
		saved: step.kind === "save" && price > 0 ? math.floor(math.clamp(view.money / price, 0, 1) * 100) / 100 : -1,
		action: STEP_ACTIONS[step.kind],
	};
}

/**
 * The compass: the one card that says what to do next (decision 101). It stays out of the play area: a slim card at the
 * very top on a computer, and in the top right corner on a phone, where the middle must stay clear.
 */
export function GuideCard() {
	const [shown, setShown] = useState(NOTHING);
	const compact = useCompactScreen();
	useEffect(() => {
		let running = true;
		task.spawn(() => {
			while (running) {
				const updated = shownNow();
				// The same words keep the same table, so React does not redraw four times a second.
				setShown((old) =>
					old.words === updated.words && old.weapon === updated.weapon && old.saved === updated.saved
						? old
						: updated,
				);
				task.wait(UPDATE_SECONDS);
			}
		});
		return () => {
			running = false;
		};
	}, []);
	if (shown.words === "") {
		return undefined;
	}
	const barRoom = shown.saved >= 0 ? BAR_ROOM : 0;
	const height = HEIGHT + barRoom + (shown.weapon !== "" ? WEAPON_ROOM : 0);
	const action = shown.action;
	return (
		<frame
			AnchorPoint={new Vector2(compact ? 1 : 0.5, 0)}
			Position={
				compact
					? new UDim2(1, -hudEdge(true), 0, hudTop(true) + COMPACT_BELOW_TOP_BAR)
					: new UDim2(0.5, -60, 0, TOP_HINT_Y)
			}
			Size={new UDim2(0, compact ? 300 : 360, 0, height)}
			BackgroundTransparency={1}
		>
			<SlabFace radius={RADIUS.medium} accent={COLORS.gold} glow={false} />
			<textlabel
				BackgroundTransparency={1}
				Position={new UDim2(0, 12, 0, 3)}
				Size={new UDim2(1, -54, 0, HEIGHT - 6)}
				Font={FONTS.display}
				Text={`👉 ${shown.words}`}
				TextColor3={COLORS.white}
				TextScaled={true}
				TextWrapped={true}
				TextXAlignment={Enum.TextXAlignment.Left}
				ZIndex={2}
			>
				<uitextsizeconstraint MaxTextSize={TEXT_SIZES.small + 1} MinTextSize={10} />
			</textlabel>
			{shown.saved >= 0 && (
				<frame
					BackgroundColor3={COLORS.canyonDark}
					BorderSizePixel={0}
					Position={new UDim2(0, 12, 0, HEIGHT - 4)}
					Size={new UDim2(1, -24, 0, 8)}
					ZIndex={2}
				>
					<uicorner CornerRadius={RADIUS.round} />
					<frame
						BackgroundColor3={COLORS.gold}
						BorderSizePixel={0}
						Size={UDim2.fromScale(shown.saved, 1)}
						ZIndex={3}
					>
						<uicorner CornerRadius={RADIUS.round} />
					</frame>
				</frame>
			)}
			{shown.weapon !== "" && (
				<textlabel
					BackgroundTransparency={1}
					Position={new UDim2(0, 12, 0, HEIGHT + barRoom - 3)}
					Size={new UDim2(1, -24, 0, WEAPON_ROOM - 2)}
					Font={FONTS.body}
					RichText={true}
					Text={shown.weapon}
					TextColor3={COLORS.white}
					TextScaled={true}
					TextXAlignment={Enum.TextXAlignment.Left}
					ZIndex={2}
				>
					<uitextsizeconstraint MaxTextSize={TEXT_SIZES.small} MinTextSize={9} />
				</textlabel>
			)}
			{action !== undefined && (
				<textbutton
					BackgroundTransparency={1}
					Size={new UDim2(1, -52, 1, 0)}
					Text=""
					ZIndex={4}
					Event={{ Activated: () => runHudAction(action) }}
				/>
			)}
			{/* The cross looks small but takes a full touch target. */}
			<textbutton
				AnchorPoint={new Vector2(1, 0)}
				Position={new UDim2(1, 0, 0, 2)}
				Size={new UDim2(0, MIN_TOUCH, 0, MIN_TOUCH)}
				BackgroundTransparency={1}
				Text=""
				ZIndex={5}
				Event={{
					Activated: () => {
						setShown(NOTHING);
						removeArrow();
						setGuide(false);
					},
				}}
			>
				<textlabel
					AnchorPoint={new Vector2(0.5, 0.5)}
					Position={UDim2.fromScale(0.5, 0.5)}
					Size={new UDim2(0, 30, 0, 30)}
					BackgroundColor3={COLORS.canyonDark}
					Font={FONTS.display}
					Text="X"
					TextSize={TEXT_SIZES.body}
					TextColor3={COLORS.white}
					ZIndex={6}
				>
					<uicorner CornerRadius={RADIUS.small} />
				</textlabel>
			</textbutton>
		</frame>
	);
}
