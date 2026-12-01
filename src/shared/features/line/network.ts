// Remote names and distances of the tycoon line. Buying a machine and dropping ore use ProximityPrompts on the
// machine models (handled on the server); upgrades come from the UI through this remote.

/** Client -> server: (index: integer, track: "speed" | "duplicate" | "quality"). The own machine, from anywhere (decision 091). */
export const UPGRADE_LINE_MACHINE_REMOTE = "UpgradeLineMachine";

/** Client -> server: (track: "speed" | "capacity" | "polish"). Buys the next belt level. Near the own belt. */
export const UPGRADE_BELT_REMOTE = "UpgradeBelt";
/** Client -> server: () sends the bag to the player's own factory belt from anywhere (decision 073). */
export const SEND_UP_REMOTE = "SendUp";

/** Tag the server puts on the conveyor pieces of a built plot; their prompt opens the belt panel. */
export const BELT_POINT_TAG = "BeltPoint";

/** How close (studs) the player must be to a machine model of their own plot. Machine models are big. */
export const LINE_DISTANCE = 30;

/**
 * Server -> all clients, unreliable, visuals only: (plotIndex: number, moves: number[]) where moves is a flat list
 * [oreIndex, from, oreIndex, from, ...]; oreIndex into ORE_IDS, from as in LineMove (-1 = start of the belt).
 */
export const LINE_FLOW_REMOTE = "LineFlow";

/** Name of the StringValue in a built plot Factory that holds the belt path as JSON (see plots.ts). */
export const BELT_PATH_VALUE = "BeltPath";

/** Folder in ReplicatedStorage with the map author's item models, copied from ServerStorage at server start. */
export const ITEM_TEMPLATES_FOLDER = "ItemTemplates";

/**
 * CollectionService tag of the invisible point at every bought machine (set by the server). Its prompt opens the
 * upgrade panel on the owner's client and the progress bar hangs above it. Attributes: Stage and LabelHeight.
 */
export const UPGRADE_POINT_TAG = "LineUpgradePoint";

/** On an upgrade point: how far above it (studs) the progress bar goes (just over the top of the machine). */
export const LABEL_HEIGHT_ATTRIBUTE = "LabelHeight";
