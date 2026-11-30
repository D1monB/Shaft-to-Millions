import { nameKeys, ref, text } from "shared/features/i18n";
import { CollectionService, Players } from "@rbxts/services";
import { ATTRIBUTES, TAGS } from "shared/config/map-contract";
import { ORES, OreId, isOreId } from "shared/config/ores";
import { PICKAXES } from "shared/config/pickaxes";
import { addToBag, bagCapacity, bagFreeSpace } from "shared/features/bag";
import { baseEffects } from "shared/features/base";
import {
	CLICK_DISTANCE,
	canMineTier,
	CRIT_CHANCE,
	CRIT_MULTIPLIER,
	MAX_MINING_DISTANCE,
	MINE_HIT_REMOTE,
	parseHitRequest,
	MINE_PROGRESS_REMOTE,
	MiningSession,
	NODE_BROKEN_REMOTE,
	GEODE_BOOST_SECONDS,
	geodeReward,
	getPickaxe,
	rollCrystals,
	scaleYield,
	treasureReward,
	veinYield,
} from "shared/features/mining";
import { isLayerOpen } from "shared/features/layers";
import { liveBonuses, liveEventAt, addXp, xpForOre } from "shared/features/progress";
import { formatMoney } from "shared/lib/format";
import { RateLimiter } from "shared/lib/rate-limiter";
import { MAX_COUNTER } from "shared/lib/repair";
import { ProfileData } from "shared/features/profile";
import { getProfileData, markDirty } from "server/features/profile";
import { boostOf, grantBoost } from "server/features/boosters";
import { BOOSTER_IDS } from "shared/config/boosters";
import { StringKey } from "shared/config/i18n";
import { trackQuest } from "server/features/quests";
import { notify } from "server/lib/notify";
import { getInstancePosition, getRootPosition } from "server/lib/proximity";
import { declareClientEvent, fireClient, logAbuse, onClientRequest } from "server/lib/remotes";

const sessions = new Map<Player, MiningSession<Instance>>();
// Refusal messages ("bag is full") at most every couple of seconds, so clicking does not spam the screen.
const noticeLimiter = new RateLimiter(1, 0.5);
const random = new Random();

let yieldBonusOf: (player: Player) => number = () => 0;

type ClusterHandler = (
	player: Player,
	node: Instance,
	swingSeconds: number,
) => { left: number; needed: number } | undefined;
let clusterHandler: ClusterHandler | undefined;

/** A shared crystal cluster (decision 065) is handled by the events feature, after the usual checks. */
export function setClusterHandler(handler: ClusterHandler): void {
	clusterHandler = handler;
}

const oreListeners: Array<(player: Player, oreId: OreId, pieces: number) => void> = [];

/** Called with the pieces a hit chipped off into the bag, without boosters or bonuses (the raid counts them). */
export function onOreMined(listener: (player: Player, oreId: OreId, pieces: number) => void): void {
	oreListeners.push(listener);
}

let baseOreBonusOf: (player: Player) => number = () => 0;

/** The base's miner hut (decision 063), without mining depending on the base. */
export function setBaseOreBonusProvider(provider: (player: Player) => number): void {
	baseOreBonusOf = provider;
}

/** Lets the equipment feature add a pickaxe-aura yield bonus without mining depending on it. */
export function setYieldBonusProvider(provider: (player: Player) => number): void {
	yieldBonusOf = provider;
}

function getSession(player: Player): MiningSession<Instance> {
	let session = sessions.get(player);
	if (session === undefined) {
		session = new MiningSession<Instance>();
		sessions.set(player, session);
	}
	return session;
}

function pickaxeNameForTier(tier: number): string {
	const pickaxe = PICKAXES.find((candidate) => candidate.tier >= tier);
	return ref(pickaxe !== undefined ? nameKeys.gear(pickaxe.id) : "mining.betterPickaxe");
}

function handleHit(player: Player, node: Instance, oreId: OreId): void {
	const data = getProfileData(player);
	if (data === undefined || !node.IsDescendantOf(game.Workspace)) {
		return;
	}

	// ClickDetector already checks distance, but only roughly; we check again with our own rule.
	const root = getRootPosition(player);
	const target = getInstancePosition(node);
	if (root === undefined || target === undefined) {
		return;
	}
	if (target.sub(root).Magnitude > MAX_MINING_DISTANCE) {
		logAbuse(player, "mining from too far away");
		return;
	}

	if (!isLayerOpen(ORES[oreId].layer, data.deepestLayer)) {
		// Reaching a layer's ore without opening its camp means skipping the descent (teleport).
		logAbuse(player, "mining on a layer that is not opened");
		return;
	}

	if (node.GetAttribute(ATTRIBUTES.Cluster) === true) {
		swingAtCluster(player, node, oreId, data);
		return;
	}

	const capacity = bagCapacity(data.gear.equipped.bag, baseEffects(data.base).bagBonus);
	if (bagFreeSpace(data.bag, capacity) <= 0) {
		if (noticeLimiter.tryTake(player.UserId, os.clock())) {
			notify(player, text("mining.bagFull"), "error");
		}
		return;
	}

	const ore = ORES[oreId];
	// A critical hit (decision 048) is rolled here with the server Random; the client only shows it.
	const crit = random.NextNumber() < CRIT_CHANCE;
	const result = getSession(player).hit(
		node,
		ore,
		getPickaxe(data.gear.equipped.pickaxe),
		os.clock(),
		crit ? CRIT_MULTIPLIER : 1,
	);

	if (result.kind === "locked") {
		if (noticeLimiter.tryTake(player.UserId, os.clock())) {
			notify(
				player,
				text("mining.needPickaxe", {
					ore: ref(nameKeys.ore(oreId)),
					pickaxe: pickaxeNameForTier(result.requiredTier),
				}),
				"error",
			);
		}
		return;
	}
	if (result.kind !== "chip" && result.kind !== "broken") {
		// "cooldown" and "depleted" are normal while clicking fast: silently ignored.
		return;
	}
	const treasure = node.GetAttribute(ATTRIBUTES.Treasure) === true;
	// Every hit chips ore off the block (decision 052). A treasure crate gives nothing until it is broken.
	const added = treasure ? 0 : bagChips(player, data, node, oreId, result.pieces, capacity);
	// The raid counts chipped pieces before boosters and auras (decision 065): the weekly top is not for sale.
	if (added > 0) {
		for (const listener of oreListeners) {
			listener(player, oreId, math.min(result.pieces, added));
		}
	}
	if (crit) {
		trackQuest(player, "crits", 1);
	}
	if (result.kind === "chip") {
		fireClient(MINE_PROGRESS_REMOTE, player, node, result.taken, result.total, crit, oreId, added);
	} else if (treasure) {
		// A treasure crate (decision 050): the first player to break it takes it, then it is gone for everyone.
		// Paid and removed in the same frame, so nobody else can break it after the reward.
		const reward = treasureReward(ore.price, random.NextNumber(), data.stats.totalEarned);
		data.money = math.min(data.money + reward.money, MAX_COUNTER);
		data.stats.totalEarned = math.min(data.stats.totalEarned + reward.money, MAX_COUNTER);
		data.crystals = math.min(data.crystals + reward.crystals, MAX_COUNTER);
		markDirty(player);
		trackQuest(player, "treasure", 1);
		node.Destroy();
		notify(
			player,
			text("mining.treasureTaken", { money: formatMoney(reward.money), crystals: reward.crystals }),
			"success",
		);
		for (const other of Players.GetPlayers()) {
			if (other !== player) {
				notify(other, text("mining.treasureFound", { name: player.DisplayName }), "info");
			}
		}
	} else {
		// A rare crystal (decision 043) for emptying a block, rolled here with the server Random like the yield.
		const crystals = rollCrystals(
			ore.crystalChance * liveBonuses(liveEventAt(os.time())).crystals,
			random.NextNumber(),
		);
		if (node.GetAttribute(ATTRIBUTES.Geode) === true) {
			payGeode(player, data);
		}
		if (crystals > 0) {
			data.crystals = math.min(data.crystals + crystals, MAX_COUNTER);
			markDirty(player);
			notify(player, text("mining.crystal", { count: crystals }), "success");
		}
		trackQuest(player, "emptyBlocks", 1);
		fireClient(NODE_BROKEN_REMOTE, player, node, result.respawnSeconds, oreId, added, crit);
	}
}

/** A swing at a crystal cluster: the pickaxe tier still gates it; it needs no bag room and gives no ore. */
function swingAtCluster(player: Player, node: Instance, oreId: OreId, data: ProfileData): void {
	const pickaxe = getPickaxe(data.gear.equipped.pickaxe);
	if (!canMineTier(ORES[oreId], pickaxe)) {
		if (noticeLimiter.tryTake(player.UserId, os.clock())) {
			notify(
				player,
				text("mining.needPickaxe", {
					ore: ref(nameKeys.ore(oreId)),
					pickaxe: pickaxeNameForTier(ORES[oreId].requiredTier),
				}),
				"error",
			);
		}
		return;
	}
	// The same swing cooldown as ore: alternating targets never swings faster.
	if (!getSession(player).trySwing(pickaxe, os.clock())) {
		return;
	}
	const progress = clusterHandler?.(player, node, pickaxe.swingSeconds);
	if (progress !== undefined && node.Parent !== undefined) {
		fireClient(
			MINE_PROGRESS_REMOTE,
			player,
			node,
			progress.needed - progress.left,
			progress.needed,
			false,
			oreId,
			0,
		);
	}
}

/** An emptied geode (decision 060): crystals, and sometimes a short random booster. */
function payGeode(player: Player, data: ProfileData): void {
	const reward = geodeReward(random.NextNumber(), random.NextNumber(), random.NextNumber(), BOOSTER_IDS.size());
	data.crystals = math.min(data.crystals + reward.crystals, MAX_COUNTER);
	markDirty(player);
	const booster = reward.boosterIndex !== undefined ? BOOSTER_IDS[reward.boosterIndex] : undefined;
	if (booster !== undefined && grantBoost(player, data, booster, GEODE_BOOST_SECONDS) > 0) {
		notify(
			player,
			text("mining.geodeBoost", { crystals: reward.crystals, booster: ref(`booster.${booster}` as StringKey) }),
			"success",
		);
	} else {
		notify(player, text("mining.geode", { crystals: reward.crystals }), "success");
	}
}

/** Puts the pieces one hit chipped off into the bag (pickaxe aura and rich vein applied). Returns what fit. */
function bagChips(
	player: Player,
	data: ProfileData,
	node: Instance,
	oreId: OreId,
	pieces: number,
	capacity: number,
): number {
	if (pieces <= 0) {
		return 0;
	}
	// A rich vein (decision 046) is marked by the server when it places the block; clients cannot set it.
	// The ore booster (decision 057) doubles what each hit chips off.
	const amount =
		veinYield(
			scaleYield(pieces, yieldBonusOf(player) + baseOreBonusOf(player), random.NextNumber()),
			node.GetAttribute(ATTRIBUTES.Rich) === true,
		) *
		boostOf(player, "ore") *
		liveBonuses(liveEventAt(os.time())).ore;
	const added = addToBag(data.bag, oreId, amount, capacity);
	data.stats.oresMined = math.min(data.stats.oresMined + added, MAX_COUNTER);
	const gained = addXp(data.xp, xpForOre(oreId, added));
	data.xp = gained.xp;
	if (gained.reached !== undefined) {
		notify(player, text("progress.levelUp", { level: gained.reached }), "success");
	}
	trackQuest(player, "mineOre", added, oreId);
	markDirty(player);
	return added;
}

const warnedNodes = new Set<Instance>();

function setupNode(node: Instance): void {
	const oreId = node.GetAttribute(ATTRIBUTES.OreId);
	if (!isOreId(oreId)) {
		if (!warnedNodes.has(node)) {
			warnedNodes.add(node);
			warn(`[mining] ${node.GetFullName()} has tag OreNode but no valid OreId attribute; skipped.`);
		}
		return;
	}
	if (!node.IsA("BasePart") && !node.IsA("Model")) {
		return;
	}
	let detector = node.FindFirstChildOfClass("ClickDetector");
	if (detector === undefined) {
		detector = new Instance("ClickDetector");
		detector.Parent = node;
	}
	detector.MaxActivationDistance = CLICK_DISTANCE;
	detector.MouseClick.Connect((player) => handleHit(player, node, oreId));
}

/**
 * A swing of the pickaxe Tool at a node. The client only names the node; whether it counts (owner of the profile,
 * distance, swing cooldown, pickaxe tier, bag room) is decided in handleHit exactly as for a click.
 */
function handleToolHit(player: Player, args: Array<unknown>): void {
	const request = parseHitRequest(args, isOreNode);
	if (request.kind === "abuse") {
		logAbuse(player, "bad MineHit arguments");
		return;
	}
	if (request.kind === "hit") {
		const oreId = request.node.GetAttribute(ATTRIBUTES.OreId);
		if (isOreId(oreId)) {
			handleHit(player, request.node, oreId);
		}
	}
}

function isOreNode(value: unknown): value is Instance {
	return typeIs(value, "Instance") && CollectionService.HasTag(value, TAGS.OreNode);
}

export function startMiningService(): void {
	declareClientEvent(MINE_PROGRESS_REMOTE);
	// About three swings a second for the fastest pickaxe; the burst forgives network jitter.
	onClientRequest(MINE_HIT_REMOTE, new RateLimiter(8, 5), handleToolHit);
	declareClientEvent(NODE_BROKEN_REMOTE);
	for (const node of CollectionService.GetTagged(TAGS.OreNode)) {
		setupNode(node);
	}
	CollectionService.GetInstanceAddedSignal(TAGS.OreNode).Connect(setupNode);
	CollectionService.GetInstanceRemovedSignal(TAGS.OreNode).Connect((node) => {
		warnedNodes.delete(node);
		for (const [, session] of sessions) {
			session.forgetNode(node);
		}
	});
	Players.PlayerRemoving.Connect((player) => {
		sessions.delete(player);
		noticeLimiter.forget(player.UserId);
	});
}
