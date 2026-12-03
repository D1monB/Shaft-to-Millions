// Swinging the pickaxe Tool (decision 037). Roblox switches ClickDetectors off while a Tool is held, so a swing names
// the ore node under the cursor (or the tap) to the server, which decides everything. The slash itself is Roblox's
// default tool animation (a "toolanim" value), so no animation asset is needed.
import { CollectionService, Debris, Players } from "@rbxts/services";
import { ATTRIBUTES, TAGS } from "shared/config/world/map-contract";
import { ORES, isOreId } from "shared/config/world/ores";
import {
	AutoCandidate,
	LOCAL_DEPLETED_ATTRIBUTE,
	MAX_MINING_DISTANCE,
	MINE_HIT_REMOTE,
	canMineTier,
	getPickaxe,
	pickAutoTarget,
} from "shared/features/mining";
import { Store } from "client/lib/store";
import { PICKAXE_ID_ATTRIBUTE } from "shared/features/upgrades";
import { playPickaxeAnimation } from "client/features/combat";
import { getView } from "client/features/profile";
import { sendToServer } from "client/lib/remotes";
import { playSound } from "client/lib/sounds";

const player = Players.LocalPlayer;
let lastSwing = 0;

function oreNodeOf(part: Instance | undefined): Instance | undefined {
	let node = part;
	while (node !== undefined && node !== game.Workspace) {
		if (CollectionService.HasTag(node, TAGS.OreNode)) {
			return node;
		}
		node = node.Parent;
	}
	return undefined;
}

function playSlash(tool: Tool): void {
	const anim = new Instance("StringValue");
	anim.Name = "toolanim";
	anim.Value = "Slash";
	anim.Parent = tool;
	Debris.AddItem(anim, 1);
}

/** `aimed` is auto mining's block; without it the swing takes what is under the cursor or the tap. */
function swing(tool: Tool, aimed?: Instance): void {
	const view = getView();
	const pickaxe = getPickaxe(view?.gear.equipped.pickaxe ?? "");
	const now = os.clock();
	// The server enforces the real cooldown; this only keeps the animation and the remote in step with it.
	if (now - lastSwing < pickaxe.swingSeconds) {
		return;
	}
	lastSwing = now;
	playSlash(tool);
	if (player.Character !== undefined) {
		playPickaxeAnimation(player.Character, pickaxe.swingSeconds);
	}
	const node = aimed ?? oreNodeOf(player.GetMouse().Target);
	const root = player.Character?.FindFirstChild("HumanoidRootPart");
	if (node === undefined || root === undefined || !root.IsA("BasePart")) {
		return;
	}
	// Far nodes are not even sent. Measured like the server does it (to the node itself, not to the clicked spot),
	// so an honest swing is never refused as too far.
	const target = node.IsA("PVInstance") ? node.GetPivot().Position : undefined;
	if (target !== undefined && target.sub(root.Position).Magnitude <= MAX_MINING_DISTANCE) {
		// Played at once (feedback 2026-11-26: the sound lagged behind the swing when it waited for the server).
		playSound("hit");
		sendToServer(MINE_HIT_REMOTE, node);
	}
}

// ---- auto mining (decision 073) ----

/** How often auto mining looks for a block. The swing itself still waits for the pickaxe's cooldown. */
const AUTO_TICK_SECONDS = 0.1;

export const autoMining = new Store(false);
let autoNode: Instance | undefined;

function heldPickaxe(): Tool | undefined {
	for (const child of player.Character?.GetChildren() ?? []) {
		if (child.IsA("Tool") && child.GetAttribute(PICKAXE_ID_ATTRIBUTE) !== undefined) {
			return child;
		}
	}
	return undefined;
}

function autoSwing(): void {
	const tool = heldPickaxe();
	const root = player.Character?.FindFirstChild("HumanoidRootPart");
	const view = getView();
	if (tool === undefined || root === undefined || !root.IsA("BasePart") || view === undefined) {
		return;
	}
	const pickaxe = getPickaxe(view.gear.equipped.pickaxe);
	// Cheap early exit: no need to look at blocks while the pickaxe is still cooling down.
	if (os.clock() - lastSwing < pickaxe.swingSeconds) {
		return;
	}
	const nodes = CollectionService.GetTagged(TAGS.OreNode);
	const candidates: AutoCandidate[] = nodes.map((node) => {
		const oreId = node.GetAttribute(ATTRIBUTES.OreId);
		const place = node.IsA("PVInstance") ? node.GetPivot().Position : undefined;
		return {
			distance: place === undefined ? math.huge : place.sub(root.Position).Magnitude,
			mineable: isOreId(oreId) && canMineTier(ORES[oreId], pickaxe),
			depleted: node.GetAttribute(LOCAL_DEPLETED_ATTRIBUTE) === true,
		};
	});
	const current = autoNode === undefined ? -1 : nodes.indexOf(autoNode);
	const index = pickAutoTarget(candidates, MAX_MINING_DISTANCE, current >= 0 ? current : undefined);
	autoNode = index === undefined ? undefined : nodes[index];
	if (autoNode !== undefined) {
		swing(tool, autoNode);
	}
}

export function toggleAutoMining(): void {
	autoMining.set(!autoMining.get());
}

/** Tools already connected: a tool enters the character again each time it is taken out of the backpack. */
const connected = new Set<Tool>();

function watchCharacter(character: Model): void {
	character.ChildAdded.Connect((child) => {
		if (!child.IsA("Tool") || child.GetAttribute(PICKAXE_ID_ATTRIBUTE) === undefined || connected.has(child)) {
			return;
		}
		connected.add(child);
		child.Activated.Connect(() => swing(child));
		child.Destroying.Connect(() => connected.delete(child));
	});
}

export function startPickaxeSwing(): void {
	if (player.Character !== undefined) {
		watchCharacter(player.Character);
	}
	player.CharacterAdded.Connect(watchCharacter);
	task.spawn(() => {
		for (;;) {
			task.wait(AUTO_TICK_SECONDS);
			if (autoMining.get()) {
				autoSwing();
			}
		}
	});
}
