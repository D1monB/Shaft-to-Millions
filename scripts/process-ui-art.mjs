// Prepares the generated UI pictures (docs/concept/ui-art) for Roblox: removes leftover backgrounds, crops the empty
// margins, shrinks to the upload size and writes assets/ui-meshy, plus a preview laid out like the inventory.
// The originals are only read. No dependencies. Run: node scripts/process-ui-art.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { crc32, deflateSync, inflateSync } from "node:zlib";

const FROM = new URL("../docs/concept/ui-art/", import.meta.url);
const OUT = new URL("../assets/ui-meshy/", import.meta.url);

// ---------------------------------------------------------------- PNG

const image = (width, height) => ({ width, height, data: new Uint8Array(width * height * 4) });

/** Reads an 8-bit, non-interlaced RGB or RGBA PNG. */
function decode(buffer) {
	let at = 8;
	let width = 0;
	let height = 0;
	let bytes = 0;
	const parts = [];
	while (at < buffer.length) {
		const size = buffer.readUInt32BE(at);
		const name = buffer.toString("ascii", at + 4, at + 8);
		const body = buffer.subarray(at + 8, at + 8 + size);
		if (name === "IHDR") {
			width = body.readUInt32BE(0);
			height = body.readUInt32BE(4);
			bytes = body[9] === 6 ? 4 : body[9] === 2 ? 3 : 0;
			if (body[8] !== 8 || body[12] !== 0 || bytes === 0) throw new Error("unsupported PNG");
		} else if (name === "IDAT") {
			parts.push(body);
		}
		at += size + 12;
	}
	const raw = inflateSync(Buffer.concat(parts));
	const stride = width * bytes;
	const pixels = Buffer.alloc(stride * height);
	for (let y = 0; y < height; y++) {
		const filter = raw[y * (stride + 1)];
		for (let x = 0; x < stride; x++) {
			const a = x >= bytes ? pixels[y * stride + x - bytes] : 0;
			const b = y > 0 ? pixels[(y - 1) * stride + x] : 0;
			const c = x >= bytes && y > 0 ? pixels[(y - 1) * stride + x - bytes] : 0;
			let guess = 0;
			if (filter === 1) guess = a;
			else if (filter === 2) guess = b;
			else if (filter === 3) guess = (a + b) >> 1;
			else if (filter === 4) {
				const g = a + b - c;
				const [da, db, dc] = [Math.abs(g - a), Math.abs(g - b), Math.abs(g - c)];
				guess = da <= db && da <= dc ? a : db <= dc ? b : c;
			}
			pixels[y * stride + x] = (raw[y * (stride + 1) + 1 + x] + guess) & 255;
		}
	}
	const out = image(width, height);
	for (let i = 0; i < width * height; i++) {
		for (let c = 0; c < 4; c++) out.data[i * 4 + c] = c < bytes ? pixels[i * bytes + c] : 255;
	}
	return out;
}

function encode({ width, height, data }) {
	const raw = Buffer.alloc((width * 4 + 1) * height);
	for (let y = 0; y < height; y++) {
		raw.set(data.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
	}
	const chunk = (type, body) => {
		const head = Buffer.alloc(4);
		head.writeUInt32BE(body.length);
		const typed = Buffer.concat([Buffer.from(type), body]);
		const sum = Buffer.alloc(4);
		sum.writeUInt32BE(crc32(typed) >>> 0);
		return Buffer.concat([head, typed, sum]);
	};
	const header = Buffer.alloc(13);
	header.writeUInt32BE(width, 0);
	header.writeUInt32BE(height, 4);
	header.set([8, 6, 0, 0, 0], 8);
	return Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		chunk("IHDR", header),
		chunk("IDAT", deflateSync(raw, { level: 9 })),
		chunk("IEND", Buffer.alloc(0)),
	]);
}

// ---------------------------------------------------------------- steps

/**
 * Clears everything reachable from the picture's edge that is see-through or darker than `darkest`: the bright metal of
 * the frame stops the fill. What it cannot reach is the inside of the frame and becomes solid.
 */
function cutBackground(source, darkest) {
	const { width, height, data } = source;
	const outside = new Uint8Array(width * height);
	const queue = [];
	const visit = (i) => {
		const at = i * 4;
		if (outside[i] || (data[at + 3] >= 8 && Math.max(data[at], data[at + 1], data[at + 2]) >= darkest)) return;
		outside[i] = 1;
		queue.push(i);
	};
	for (let x = 0; x < width; x++) {
		visit(x);
		visit((height - 1) * width + x);
	}
	for (let y = 0; y < height; y++) {
		visit(y * width);
		visit(y * width + width - 1);
	}
	while (queue.length > 0) {
		const i = queue.pop();
		const x = i % width;
		if (x > 0) visit(i - 1);
		if (x < width - 1) visit(i + 1);
		if (i >= width) visit(i - width);
		if (i < width * (height - 1)) visit(i + width);
	}
	for (let i = 0; i < width * height; i++) data[i * 4 + 3] = outside[i] ? 0 : 255;
	return source;
}

/**
 * Clears the dim, see-through smudges a background remover leaves around an icon: reachable from the edge, darker than
 * a drawing and not solid.
 */
function cleanHaze(source) {
	const { width, height, data } = source;
	const seen = new Uint8Array(width * height);
	const queue = [];
	const visit = (i) => {
		const at = i * 4;
		const dim = Math.max(data[at], data[at + 1], data[at + 2]) < 110;
		if (seen[i] || !(data[at + 3] < 8 || (dim && data[at + 3] < 215))) return;
		seen[i] = 1;
		queue.push(i);
	};
	for (let x = 0; x < width; x++) {
		visit(x);
		visit((height - 1) * width + x);
	}
	for (let y = 0; y < height; y++) {
		visit(y * width);
		visit(y * width + width - 1);
	}
	while (queue.length > 0) {
		const i = queue.pop();
		const x = i % width;
		if (x > 0) visit(i - 1);
		if (x < width - 1) visit(i + 1);
		if (i >= width) visit(i - width);
		if (i < width * (height - 1)) visit(i + width);
	}
	for (let i = 0; i < width * height; i++) if (seen[i]) data[i * 4 + 3] = 0;
	return source;
}

/** The smallest box that holds every pixel at least `solid` opaque, ignoring lonely specks. */
function crop(source, solid = 40) {
	const { width, height, data } = source;
	const rows = new Array(height).fill(0);
	const columns = new Array(width).fill(0);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			if (data[(y * width + x) * 4 + 3] >= solid) {
				rows[y]++;
				columns[x]++;
			}
		}
	}
	const first = (counts) => counts.findIndex((n) => n > 2);
	const last = (counts) => counts.length - 1 - first([...counts].reverse());
	const [left, top, right, bottom] = [first(columns), first(rows), last(columns), last(rows)];
	const out = image(right - left + 1, bottom - top + 1);
	for (let y = 0; y < out.height; y++) {
		const from = ((top + y) * width + left) * 4;
		out.data.set(data.subarray(from, from + out.width * 4), y * out.width * 4);
	}
	return out;
}

/** Puts the picture in the middle of a square, so an icon keeps its proportions. */
function square(source) {
	const side = Math.max(source.width, source.height);
	const out = image(side, side);
	draw(out, source, (side - source.width) >> 1, (side - source.height) >> 1, source.width, source.height);
	return out;
}

/** The average colour of a box of the source, weighted by opacity, so clear pixels do not darken the edges. */
function sample(source, x0, y0, x1, y1) {
	const sum = [0, 0, 0];
	let alpha = 0;
	let count = 0;
	for (let y = Math.floor(y0); y < Math.max(Math.floor(y0) + 1, Math.floor(y1)); y++) {
		for (let x = Math.floor(x0); x < Math.max(Math.floor(x0) + 1, Math.floor(x1)); x++) {
			const at = (Math.min(source.height - 1, y) * source.width + Math.min(source.width - 1, x)) * 4;
			const a = source.data[at + 3];
			for (let c = 0; c < 3; c++) sum[c] += source.data[at + c] * a;
			alpha += a;
			count++;
		}
	}
	return alpha === 0 ? [0, 0, 0, 0] : [...sum.map((v) => v / alpha), alpha / count];
}

function over(target, x, y, [r, g, b, a]) {
	if (a <= 0 || x < 0 || y < 0 || x >= target.width || y >= target.height) return;
	const at = (y * target.width + x) * 4;
	const top = a / 255;
	const under = target.data[at + 3] / 255;
	const out = top + under * (1 - top);
	[r, g, b].forEach((v, c) => {
		target.data[at + c] = Math.round((v * top + target.data[at + c] * under * (1 - top)) / out);
	});
	target.data[at + 3] = Math.round(out * 255);
}

/**
 * Draws a picture into a box the way Roblox does: with a border, the corners keep their size times `scale` and only the
 * middle stretches; with none the whole picture stretches.
 */
function draw(target, source, left, top, width, height, border = [0, 0], scale = 1) {
	const map = (p, size, full, edge) => {
		if (edge === 0) return (p * full) / size;
		const shown = edge * scale;
		if (p < shown) return p / scale;
		if (p > size - shown) return full - (size - p) / scale;
		return edge + ((p - shown) / (size - 2 * shown)) * (full - 2 * edge);
	};
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			over(
				target,
				left + x,
				top + y,
				sample(
					source,
					map(x, width, source.width, border[0]),
					map(y, height, source.height, border[1]),
					map(x + 1, width, source.width, border[0]),
					map(y + 1, height, source.height, border[1]),
				),
			);
		}
	}
}

function resize(source, width, height) {
	const out = image(width, height);
	draw(out, source, 0, 0, width, height);
	return out;
}

// ---------------------------------------------------------------- the pictures

const load = (name) => decode(readFileSync(new URL(`${name}.png`, FROM)));
const made = {};

// These three came with a background: how dark a pixel may be and still count as background.
made.window_frame = resize(crop(cutBackground(load("window_frame"), 62)), 1024, 1024);
const plate = crop(cutBackground(load("title_plate"), 85));
made.title_plate = resize(plate, 1024, Math.round((plate.height * 1024) / plate.width));
made.slot_frame_gold = resize(crop(cutBackground(load("slot_frame_gold"), 120)), 256, 256);

made.panel_frame = resize(crop(load("panel_frame")), 512, 512);
made.slot_frame = resize(crop(load("slot_frame")), 256, 256);
for (const name of ["button_gold", "button_purple"]) {
	const button = crop(load(name));
	made[name] = resize(button, 512, Math.round((button.height * 512) / button.width));
}
const ICONS = ["profile", "inventory", "upgrades", "quests", "shop", "settings", "more"].map((n) => `nav_${n}`);
for (const name of [...ICONS, "cur_cash", "cur_crystal"]) {
	// The second money picture came on black.
	const picture = name === "cur_cash" ? cutBackground(load(name), 24) : load(name);
	made[name] = resize(square(crop(picture)), 256, 256);
}
// The card a blessing is chosen on; it came on black too and keeps its own proportions.
const card = crop(cutBackground(load("blessing_card_frame"), 24));
made.blessing_card_frame = resize(card, Math.round((card.width * 640) / card.height), 640);

// Every other picture of the list (docs/briefs/ui-art.md, part A). Files named *_concept, *_alt, *__2 and those that
// are not on the list are left alone.
const brief = readFileSync(new URL("../docs/briefs/ui-art.md", import.meta.url), "utf8");
const part = brief.slice(brief.indexOf("### A1."), brief.indexOf("### A4."));
const listed = [...part.matchAll(/^(?:\| P\d \| `([a-z0-9_]+)` \||([a-z][A-Za-z0-9_]*) = )/gm)].map(
	(m) => m[1] ?? m[2],
);
/** Pictures that came on a solid background: how dark a pixel may be and still count as it. */
const ON_BACKGROUND = {
	alcove_arch: 30,
	button_close: 30,
	button_dark: 22,
	button_red: 30,
	layer_4: 40,
	nav_tile: 30,
	pill_frame: 30,
	progress_track: 24,
	round_button: 30,
	skill_meteor: 40,
	tab_active: 30,
	tab_idle: 22,
};
/** The longer side of the frames and buttons; everything else on the list is a square icon of 256. */
const LONG_SIDE = {
	alcove_arch: 768,
	badge_medallion: 256,
	boss_bar_frame: 1024,
	button_close: 128,
	button_cyan: 512,
	button_dark: 512,
	button_green: 512,
	button_red: 512,
	card_frame: 640,
	nav_tile: 320,
	nav_tile_active: 320,
	notify_dot: 64,
	pill_frame: 512,
	progress_fill: 512,
	progress_track: 512,
	rarity_glow: 256,
	round_button: 256,
	row_frame: 768,
	tab_active: 384,
	tab_idle: 384,
	window_crest: 512,
};
const missing = [];
for (const name of listed.filter((n) => made[n] === undefined)) {
	if (!existsSync(new URL(`${name}.png`, FROM))) {
		missing.push(name);
		continue;
	}
	const darkest = ON_BACKGROUND[name];
	let picture = load(name);
	// The two white pictures that the game tints are soft on purpose.
	if (darkest !== undefined) picture = cutBackground(picture, darkest);
	else if (name !== "rarity_glow" && name !== "progress_fill") picture = cleanHaze(picture);
	picture = crop(picture);
	const side = LONG_SIDE[name];
	if (side === undefined) {
		made[name] = resize(square(picture), 256, 256);
	} else {
		const ratio = side / Math.max(picture.width, picture.height);
		made[name] = resize(picture, Math.round(picture.width * ratio), Math.round(picture.height * ratio));
	}
}
console.log("missing", missing.length);

// The second set of buttons (docs/briefs/ui-buttons.md). The long ones and the tabs share one height: the game
// stretches only their middle sideways, with the ends scaled to the button's height.
const BUTTONS = new URL("buttons-v2/", FROM);
const LONG = ["gold", "green", "purple", "red", "cyan", "dark", "claimed", "tab_active", "tab_idle"].map(
	(n) => `btn_${n}`,
);
for (const name of [...LONG, "btn_square", "btn_square_active", "btn_arrow"]) {
	const source = decode(readFileSync(new URL(`${name}.png`, BUTTONS)));
	// Came on black: everything that dark and reachable from the edge goes.
	const onBlack = source.data[3] > 200;
	const picture = crop(onBlack ? cutBackground(source, 22) : source);
	made[name] = LONG.includes(name)
		? resize(picture, Math.round((picture.width * 128) / picture.height), 128)
		: resize(square(picture), 256, 256);
}

mkdirSync(OUT, { recursive: true });
for (const [name, picture] of Object.entries(made)) {
	writeFileSync(new URL(`${name}.png`, OUT), encode(picture));
	console.log(name, `${picture.width}x${picture.height}`);
}

// ---------------------------------------------------------------- the preview

/** A rounded box of one colour. */
function box(target, left, top, width, height, color, alpha, radius = 12) {
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const dx = Math.max(radius - x, x - (width - 1 - radius), 0);
			const dy = Math.max(radius - y, y - (height - 1 - radius), 0);
			if (dx * dx + dy * dy <= radius * radius) over(target, left + x, top + y, [...color, alpha * 255]);
		}
	}
}

// The numbers are the inventory's own design pixels (inventory-window.tsx, loadout-panel.tsx, backpack-grid.tsx).
const [WIDTH, HEIGHT, M] = [1008, 670, 40];
const sheet = image(WIDTH + M * 2, HEIGHT + M * 2 + 170);
box(sheet, 0, 0, sheet.width, sheet.height, [84, 98, 116], 1, 0);
const put = (name, x, y, w, h, border, scale) => draw(sheet, made[name], M + x, M + y, w, h, border, scale);

put("window_frame", -20, -20, WIDTH + 40, HEIGHT + 40, [136, 136], 0.5);
put("panel_frame", 18, 88, 396, 566, [64, 64], 0.5);
put("panel_frame", 426, 88, 564, 566, [64, 64], 0.5);
// The plate has gems in the middle of its edges, so it is stretched whole, never sliced.
const titleHeight = 60;
const titleWidth = Math.round((titleHeight * made.title_plate.width) / made.title_plate.height);
put("title_plate", 694 - Math.round(titleWidth / 2), 14, titleWidth, titleHeight);

for (const [x, icon] of [
	[18, "cur_crystal"],
	[220, "cur_cash"],
]) {
	box(sheet, M + x, M + 18, 192, 56, [22, 13, 36], 0.95, 28);
	put(icon, x + 10, 24, 44, 44);
}
box(sheet, M + 1008 - 16 - 47, M + 18, 47, 47, [190, 30, 62], 1);

const SIZE = 84;
for (let row = 0; row < 4; row++) {
	for (const x of row < 3 ? [28, 320] : [28, 174, 320]) {
		put("slot_frame", x, 88 + 10 + row * 121 + 22, SIZE, SIZE);
	}
}
for (let tab = 0; tab < 4; tab++) {
	box(sheet, M + 444 + tab * 134, M + 100, 126, 44, tab === 0 ? [150, 108, 48] : [60, 40, 86], 1);
}
for (let index = 0; index < 24; index++) {
	const x = 420 + 18 + 3 + (index % 6) * 90;
	const y = 160 + 6 + Math.floor(index / 6) * 90;
	if (index < 9) {
		put(index === 0 ? "slot_frame_gold" : "slot_frame", x, y, 82, 82);
	} else {
		box(sheet, M + x, M + y, 82, 82, [11, 6, 20], 0.55);
	}
}
box(sheet, M + 444, M + 530, 528, 52, [18, 11, 30], 0.95);
put("button_purple", 444, 590, 258, 56, [90, 0], 56 / made.button_purple.height);
put("button_gold", 714, 590, 258, 56, [90, 0], 56 / made.button_gold.height);

// The menu icons, in a row under the window.
ICONS.forEach((name, index) => put(name, 40 + index * 134, HEIGHT + 50, 100, 100));

writeFileSync(new URL("preview.png", OUT), encode(sheet));
console.log("preview written");

const WIDTHS = [128, 220, 340];
const SHOWN = 56;
const buttons = image(
	WIDTHS.reduce((sum, w) => sum + w + 24, 24),
	LONG.length * (SHOWN + 16) + 140,
);
box(buttons, 0, 0, buttons.width, buttons.height, [24, 14, 40], 1, 0);
LONG.forEach((name, row) => {
	let x = 24;
	for (const width of WIDTHS) {
		draw(buttons, made[name], x, 16 + row * (SHOWN + 16), width, SHOWN, [64, 0], SHOWN / 128);
		x += width + 24;
	}
});
["btn_square", "btn_square_active", "btn_arrow"].forEach((name, index) => {
	draw(buttons, made[name], 24 + index * 120, LONG.length * (SHOWN + 16) + 28, 96, 96);
	draw(buttons, made[name], 420 + index * 70, LONG.length * (SHOWN + 16) + 52, 48, 48);
});
writeFileSync(new URL("preview-buttons.png", OUT), encode(buttons));
console.log("button preview written");

// The blessing cards as the game would show them, and the new money next to the old one.
const BLESSINGS = ["power", "haste", "reach", "precision", "leech", "guard", "focus", "greed"].map(
	(n) => `blessing_${n}`,
);
const cardWidth = 210;
const cardHeight = Math.round((cardWidth * made.blessing_card_frame.height) / made.blessing_card_frame.width);
const cards = image(4 * (cardWidth + 20) + 20, 2 * (cardHeight + 20) + 150);
box(cards, 0, 0, cards.width, cards.height, [24, 14, 40], 1, 0);
BLESSINGS.forEach((name, index) => {
	const x = 20 + (index % 4) * (cardWidth + 20);
	const y = 20 + Math.floor(index / 4) * (cardHeight + 20);
	draw(cards, made.blessing_card_frame, x, y, cardWidth, cardHeight);
	draw(cards, made[name], x + 45, y + 100, 120, 120);
});
const moneyY = 2 * (cardHeight + 20) + 30;
const old = resize(square(crop(load("cur_cash_old"))), 256, 256);
[96, 48, 28].reduce((x, size) => {
	draw(cards, old, x, moneyY, size, size);
	draw(cards, made.cur_cash, x + 460, moneyY, size, size);
	return x + size + 30;
}, 40);
writeFileSync(new URL("preview-blessings.png", OUT), encode(cards));
console.log("blessing preview written");
