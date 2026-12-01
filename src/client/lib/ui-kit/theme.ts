// Visual theme of the whole UI: "dark glass + neon" (developer's choice 2026-11-25, decision 029). Translucent graphite
// panels with a thin glowing outline in the colour of the section, orange main buttons, gold money. It matches the
// friend's map: light concrete, orange canyon rocks and neon terminals (pink pets, violet pickaxe aura, teal aura).
// Components read colours and fonts only from here, so a restyle is a change in one file.
// The old timber key names (wood*, well) are kept so features need no edits; they now hold graphite shades.

function rgb(r: number, g: number, b: number): Color3 {
	return Color3.fromRGB(r, g, b);
}

export const COLORS = {
	// Graphite glass: panels are dark slate; cards inside them are darker wells.
	woodDark: rgb(27, 18, 34),
	wood: rgb(48, 33, 60),
	woodLight: rgb(85, 59, 104),
	/** Inset wells inside panels (lists, card grids). */
	well: rgb(47, 30, 60),
	/** Every outline and every small "3D" shadow block uses this one colour. */
	outline: rgb(12, 8, 16),

	/** The neon outline of every slab, and the blue it fades into. */
	glow: rgb(193, 136, 236),
	/** The lavender frame of every panel and pill in the mockup, and the line around rows inside panels. */
	frame: rgb(134, 102, 170),
	rowLine: rgb(112, 75, 140),
	glowBlue: rgb(197, 120, 255),

	gold: rgb(255, 200, 58),
	goldDark: rgb(196, 132, 15),
	canyon: rgb(255, 128, 48),
	canyonDark: rgb(196, 78, 22),
	crystal: rgb(90, 216, 255),
	crystalDark: rgb(24, 140, 170),
	success: rgb(63, 212, 90),
	successDark: rgb(31, 143, 51),
	stone: rgb(165, 155, 172),
	stoneDark: rgb(105, 95, 112),

	text: rgb(244, 246, 252),
	textMuted: rgb(205, 189, 217),
	textDark: rgb(27, 22, 30),
	danger: rgb(255, 96, 96),
	white: rgb(255, 255, 255),
	black: rgb(0, 0, 0),
};

/** Neon accent per section, taken from the friend's terminals. Panels glow in their section's colour. */
export const ACCENTS = {
	/** Default: shops, factory, everything without its own colour. */
	orange: rgb(184, 129, 226),
	pets: rgb(255, 92, 190),
	pickaxeAura: rgb(176, 104, 255),
	speedAura: rgb(40, 226, 210),
	money: rgb(255, 200, 70),
	travel: rgb(203, 134, 255),
};

export type Accent = keyof typeof ACCENTS;

/** How see-through panels are: the game shows softly behind them, text stays readable. */
export const GLASS_TRANSPARENCY = 0.06;
/** Big windows sit over a blurred world and carry a lot of text, so they let a little less through. */
export const WINDOW_TRANSPARENCY = 0.02;

/** The player's own colour (plot border, accents). Until plots exist everyone is gold. */
export const DEFAULT_PLAYER_COLOR = COLORS.gold;

/**
 * Gotham Black and Gotham Bold both have Ukrainian letters (FredokaOne does not and silently fell back to another font).
 * Chosen 2026-12-01 for the dark amethyst look; the earlier choice was BuilderSans (decisions.md 018).
 */
/** Window titles, blessing cards, section names: the heaviest weight, with Cyrillic. Cream or gold, always outlined. */
export const FONT_TITLE = Enum.Font.GothamBlack;
/** Body text, buttons, descriptions and every counter (money, health, timers): an even geometric face, with Cyrillic. */
export const FONT_BODY = Enum.Font.GothamBold;
export const FONT_NUMBERS = Enum.Font.GothamBold;

/** The only fonts the UI uses. Change a face here, not in a file. */
export const FONTS = {
	/** Big game numbers (money, damage, waves). */
	number: FONT_TITLE,
	/** Titles, buttons and short labels: the heaviest weight, always with an outline. */
	display: FONT_TITLE,
	/** Readable body text. */
	body: FONT_BODY,
	bodyBold: FONT_TITLE,
};

/** Sizes in design units (see ui-root.tsx for the screen scale). Raised after the first play-test: text was too small. */
export const TEXT_SIZES = {
	small: 14,
	body: 17,
	large: 21,
	title: 25,
	huge: 34,
};

export const RADIUS = {
	small: new UDim(0, 5),
	medium: new UDim(0, 8),
	large: new UDim(0, 10),
	xlarge: new UDim(0, 14),
	round: new UDim(1, 0),
};

export const STROKE = {
	thin: 1.5,
	thick: 2,
	heavy: 2.5,
};

/** How far the dark "3D" block sticks out under buttons, ribbons and panels. */
export const DEPTH = {
	button: 3,
	panel: 4,
};

/** Minimum touch target on phones (Apple / Google guidelines use 44 pt). */
export const MIN_TOUCH = 44;

/** Heights of a kit button by its role, so the same kind of button is the same size everywhere. */
export const BUTTON_HEIGHT = {
	/** Everything that is not the one main action. */
	regular: MIN_TOUCH,
	/** The main action of a panel: buy, open, start, claim. */
	primary: 48,
};
/** A button with no width of its own fills its parent only up to here, and stands in the middle. */
export const BUTTON_MAX_WIDTH = 420;

export type Tone = "normal" | "muted" | "gold" | "success" | "danger" | "crystal" | "dark";

export function toneColor(tone: Tone): Color3 {
	switch (tone) {
		case "muted":
			return COLORS.textMuted;
		case "gold":
			return COLORS.gold;
		case "success":
			return COLORS.success;
		case "danger":
			return COLORS.danger;
		case "crystal":
			return COLORS.crystal;
		case "dark":
			return COLORS.textDark;
		default:
			return COLORS.text;
	}
}

/** A top-to-bottom colour ramp. Every juicy surface (button, ribbon, panel, card) is one of these. */
export interface Ramp {
	readonly top: Color3;
	readonly mid: Color3;
	readonly bottom: Color3;
}

/**
 * The ramp as a UIGradient sequence. Used on a WHITE background: a gradient multiplies colours, so white shows the ramp
 * exactly. `lighten` (0..1) moves every stop toward white, which is how buttons react to hover.
 */
export function rampSequence(ramp: Ramp, lighten = 0): ColorSequence {
	const lift = (color: Color3) => color.Lerp(COLORS.white, lighten);
	return new ColorSequence([
		new ColorSequenceKeypoint(0, lift(ramp.top)),
		new ColorSequenceKeypoint(0.5, lift(ramp.mid)),
		new ColorSequenceKeypoint(1, lift(ramp.bottom)),
	]);
}

export const RAMPS = {
	panel: { top: rgb(54, 35, 76), mid: rgb(37, 23, 54), bottom: rgb(23, 14, 36) },
	ribbon: { top: rgb(122, 84, 164), mid: rgb(94, 62, 130), bottom: rgb(64, 42, 92) },
	close: { top: rgb(255, 120, 120), mid: rgb(236, 72, 72), bottom: rgb(180, 36, 48) },
	/** Stat tiles and quiet buttons: a lighter slate fading to a dark one. */
	plank: { top: rgb(81, 57, 100), mid: rgb(55, 38, 68), bottom: rgb(37, 25, 46) },
	/** HUD capsules (money, bag, goal): darker than tiles so the coloured badges pop. */
	capsule: { top: rgb(48, 33, 60), mid: rgb(32, 21, 40), bottom: rgb(22, 14, 28) },
	coin: { top: rgb(253, 224, 71), mid: rgb(251, 191, 36), bottom: rgb(249, 115, 22) },
	/** Crystals, the second currency (decision 043). */
	gem: { top: rgb(165, 243, 252), mid: rgb(80, 220, 235), bottom: rgb(24, 140, 170) },
} satisfies Record<string, Ramp>;

export type ButtonVariant = "primary" | "secondary" | "success" | "danger" | "crystal" | "slate" | "gold" | "orange";

/** Button ramps. Text is always white with a dark outline, like the reference design. */
export const BUTTON_RAMPS: { [K in ButtonVariant]: Ramp } = {
	primary: { top: rgb(112, 238, 112), mid: rgb(56, 194, 76), bottom: rgb(28, 128, 50) },
	secondary: RAMPS.ribbon,
	success: { top: rgb(52, 211, 153), mid: rgb(34, 197, 94), bottom: rgb(21, 128, 61) },
	danger: RAMPS.close,
	crystal: { top: rgb(146, 102, 194), mid: rgb(112, 74, 158), bottom: rgb(80, 50, 118) },
	/** Quiet tools (Dev). */
	slate: { top: rgb(78, 58, 100), mid: rgb(58, 42, 78), bottom: rgb(40, 28, 56) },
	/** Buy buttons in the shop. */
	gold: { top: rgb(255, 218, 96), mid: rgb(250, 178, 40), bottom: rgb(212, 126, 16) },
	/** Quests, selected shop category: the orange of the mockup. */
	orange: { top: rgb(255, 176, 72), mid: rgb(244, 128, 36), bottom: rgb(196, 82, 18) },
};

export const DISABLED_RAMP: Ramp = { top: rgb(126, 109, 139), mid: rgb(94, 79, 105), bottom: rgb(74, 59, 85) };
export const DISABLED_TEXT = rgb(203, 213, 225);

/** Spring presets for ripple motions. */
export const SPRINGS = {
	snappy: { tension: 500, friction: 26 },
	bouncy: { tension: 380, friction: 16 },
	smooth: { tension: 170, friction: 26 },
};
