// The player-language names of combat content, built from config ids.
import type { ArenaModifierId, BlessingId } from "shared/config/arena";
import { BLESSINGS } from "shared/config/arena";
import type { EnemyId } from "shared/config/enemies";
import type { StringKey } from "shared/config/i18n";
import { SKILLS, SkillId, WeaponClassId, WeaponDef, WeaponElement } from "shared/config/weapons";
import { nameKeys } from "shared/features/i18n";
import { t } from "client/lib/i18n";

export const modifierName = (id: ArenaModifierId) => t(`modifier.${id}` as StringKey);
export const modifierText = (id: ArenaModifierId) => t(`modifier.${id}.desc` as StringKey);
export const weaponName = (weapon: WeaponDef) => t(nameKeys.weapon(weapon.id));
export const className = (id: WeaponClassId) => t(`class.${id}` as StringKey);
export const elementName = (id: WeaponElement) => t(`element.${id}` as StringKey);
export const skillName = (id: SkillId) => `${SKILLS[id].icon} ${t(`skill.${id}` as StringKey)}`;
export const enemyName = (id: EnemyId) => t(`enemy.${id}` as StringKey);
export const blessingName = (id: BlessingId) => `${BLESSINGS[id].icon} ${t(`blessing.${id}` as StringKey)}`;
export const blessingText = (id: BlessingId) => t(`blessing.${id}.desc` as StringKey);
