// Every request a client can make about fighting. Each one is checked here; the client sends intent only.
import { nameKeys, ref, text } from "shared/features/i18n";
import { WEAPON_CLASSES } from "shared/config/combat/weapons";
import {
	ARENA_BLESSING_REMOTE,
	ARENA_ENTER_REMOTE,
	ARENA_LEAVE_REMOTE,
	ATTACK_REMOTE,
	DODGE_REMOTE,
	EQUIP_WEAPON_REMOTE,
	FORGE_WEAPON_REMOTE,
	ForgeCheck,
	SKILL_REMOTE,
	TEMPER_WEAPON_REMOTE,
	temperOf,
	temperWeapon,
	bonusesOf,
	equipWeapon,
	equippedWeapon,
	findWeapon,
	forgeWeapon,
	tryAttack,
	tryDodge,
	trySkill,
} from "shared/features/combat";
import { RateLimiter } from "shared/lib/rate-limiter";
import { getProfileData, markDirty } from "server/features/profile";
import { setGearChangeGuard } from "server/features/upgrades";
import { setArmorChangeGuard } from "server/features/armor";
import { notify } from "server/lib/notify";
import { logAbuse, onClientRequest } from "server/lib/remotes";
import { enterArena, fighterOf, pickBlessing, refreshWeapon, startArenaService } from "./arena-service";
import type { Fighter } from "./arena-types";
import { Strike, battleOf, skillStrike, strike } from "./battle";

/** True when the request carries exactly these many arguments. */
function expect(player: Player, args: Array<unknown>, count: number, remote: string): boolean {
	if (args.size() !== count) {
		logAbuse(player, `bad ${remote} arguments`);
		return false;
	}
	return true;
}

/** The attack lands in whichever battle the player is in. */
function hit(player: Player, fighter: Fighter, move: Strike): void {
	const battle = battleOf(player);
	if (battle !== undefined) {
		strike(battle, player, fighter, move);
	}
}

function handleAttack(player: Player, args: Array<unknown>): void {
	const fighter = fighterOf(player);
	const data = getProfileData(player);
	if (!expect(player, args, 0, ATTACK_REMOTE) || fighter === undefined || data === undefined) {
		return;
	}
	const weaponClass = WEAPON_CLASSES[equippedWeapon(data.combat).class];
	const swing = weaponClass.swingSeconds * (1 - bonusesOf(fighter.blessings).haste);
	const step = tryAttack(fighter.actions, os.clock(), swing, weaponClass.combo.size());
	if (step === undefined) {
		return;
	}
	hit(player, fighter, {
		look: "swing",
		shape: weaponClass.shape,
		power: weaponClass.combo[step - 1],
		step,
		stunSeconds: 0,
		knockback: 0,
		lifesteal: 0,
	});
}

function handleSkill(player: Player, args: Array<unknown>): void {
	const [slot] = args;
	if (!expect(player, args, 1, SKILL_REMOTE) || (slot !== 1 && slot !== 2)) {
		return;
	}
	const fighter = fighterOf(player);
	if (fighter === undefined) {
		return;
	}
	const index = slot === 1 ? 0 : 1;
	const move = skillStrike(player, fighter, index);
	if (move !== undefined && trySkill(fighter.actions, index, os.clock(), move.cooldown)) {
		hit(player, fighter, move.skill);
	}
}

function handleDodge(player: Player, args: Array<unknown>): void {
	const fighter = fighterOf(player);
	if (expect(player, args, 0, DODGE_REMOTE) && fighter !== undefined) {
		tryDodge(fighter.actions, os.clock());
	}
}

/** The weapon and the gear can change outside the arena and between waves, never in the middle of one. */
function canChangeLoadout(player: Player): boolean {
	if (battleOf(player)?.run.phase === "fight") {
		notify(player, text("combat.notInFight"), "info");
		return false;
	}
	return true;
}

const REFUSALS: { [K in ForgeCheck]?: "combat.needWave" | "combat.needEssence" | "combat.needOre" } = {
	wave: "combat.needWave",
	essence: "combat.needEssence",
	ore: "combat.needOre",
};

function handleForge(player: Player, args: Array<unknown>): void {
	const [id] = args;
	if (!expect(player, args, 1, FORGE_WEAPON_REMOTE) || !typeIs(id, "string")) {
		return;
	}
	const data = getProfileData(player);
	if (data === undefined || !canChangeLoadout(player)) {
		return;
	}
	// Nothing between the check and the payment yields, so two requests can never pay once for two weapons.
	const result = forgeWeapon(data, id);
	if (result === "ok") {
		markDirty(player);
		refreshWeapon(player);
		notify(player, text("combat.forged", { weapon: ref(nameKeys.weapon(id)) }), "success");
		return;
	}
	if (result === "money") {
		notify(player, text("common.notEnoughMoney"), "error");
		return;
	}
	const refusal = REFUSALS[result];
	if (refusal !== undefined) {
		notify(player, text(refusal, { wave: findWeapon(id)?.recipe?.wave ?? 0 }), "error");
	}
}

function handleTemper(player: Player, args: Array<unknown>): void {
	const [id] = args;
	if (!expect(player, args, 1, TEMPER_WEAPON_REMOTE) || !typeIs(id, "string")) {
		return;
	}
	const data = getProfileData(player);
	if (data === undefined || !canChangeLoadout(player)) {
		return;
	}
	// As with forging: the check and the payment run without yielding.
	const result = temperWeapon(data, id);
	if (result === "ok") {
		markDirty(player);
		const params = { weapon: ref(nameKeys.weapon(id)), level: temperOf(data.combat, id) };
		notify(player, text("combat.tempered", params), "success");
	} else if (result === "money") {
		notify(player, text("common.notEnoughMoney"), "error");
	} else if (result === "essence") {
		notify(player, text("combat.needEssence"), "error");
	}
}

function handleEquip(player: Player, args: Array<unknown>): void {
	const [id] = args;
	if (!expect(player, args, 1, EQUIP_WEAPON_REMOTE) || !typeIs(id, "string")) {
		return;
	}
	const data = getProfileData(player);
	if (data !== undefined && canChangeLoadout(player) && equipWeapon(data.combat, id)) {
		markDirty(player);
		refreshWeapon(player);
	}
}

export function startCombatService(): void {
	setGearChangeGuard(canChangeLoadout);
	setArmorChangeGuard(canChangeLoadout);
	startArenaService();
	// Generous enough for the fastest weapon with the haste blessing; the real limit is the cooldown.
	onClientRequest(ATTACK_REMOTE, new RateLimiter(10, 8), handleAttack);
	onClientRequest(SKILL_REMOTE, new RateLimiter(4, 2), handleSkill);
	onClientRequest(DODGE_REMOTE, new RateLimiter(3, 1), handleDodge);
	onClientRequest(FORGE_WEAPON_REMOTE, new RateLimiter(3, 1), handleForge);
	onClientRequest(TEMPER_WEAPON_REMOTE, new RateLimiter(3, 1), handleTemper);
	onClientRequest(EQUIP_WEAPON_REMOTE, new RateLimiter(4, 2), handleEquip);
	onClientRequest(ARENA_ENTER_REMOTE, new RateLimiter(2, 0.5), (player, args) => {
		if (expect(player, args, 0, ARENA_ENTER_REMOTE)) {
			enterArena(player);
		}
	});
	onClientRequest(ARENA_LEAVE_REMOTE, new RateLimiter(2, 0.5), (player, args) => {
		if (expect(player, args, 0, ARENA_LEAVE_REMOTE)) {
			// The same button leaves the arena or a raid.
			battleOf(player)?.leave(player);
		}
	});
	onClientRequest(ARENA_BLESSING_REMOTE, new RateLimiter(3, 1), (player, args) => {
		const [id] = args;
		if (expect(player, args, 1, ARENA_BLESSING_REMOTE) && typeIs(id, "string")) {
			pickBlessing(player, id);
		}
	});
}
