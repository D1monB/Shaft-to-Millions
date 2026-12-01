// Draws our own UI frames as PNG files (assets/ui) for 9-slice, plus a preview that assembles them like the inventory.
// No dependencies. Run: node scripts/draw-ui-frames.mjs
// Shapes are signed distance fields, so every edge is smooth. Along an edge nothing may change between the 9-slice
// borders: that part is stretched.
import { mkdirSync, writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";

const OUT = new URL("../assets/ui/", import.meta.url);

// ---------------------------------------------------------------- pixels

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t));

/** A colour ramp: [[position, [r,g,b]], ...]. */
function ramp(stops, t) {
	for (let i = 1; i < stops.length; i++) {
		if (t <= stops[i][0]) {
			return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
		}
	}
	return stops[stops.length - 1][1];
}

function canvas(width, height) {
	return { width, height, data: new Float64Array(width * height * 4) };
}

/** Paints one colour over a pixel ("over" blending). */
function blend(image, x, y, rgb, alpha) {
	if (alpha <= 0) return;
	const i = (y * image.width + x) * 4;
	const under = image.data[i + 3];
	const out = alpha + under * (1 - alpha);
	for (let c = 0; c < 3; c++) {
		image.data[i + c] = (rgb[c] * alpha + image.data[i + c] * under * (1 - alpha)) / out;
	}
	image.data[i + 3] = out;
}

/** Calls paint(x, y) at every pixel centre of a box; it returns [rgb, alpha] or nothing. */
function each(image, paint, box = [0, 0, image.width, image.height]) {
	for (let y = Math.max(0, Math.floor(box[1])); y < Math.min(image.height, Math.ceil(box[3])); y++) {
		for (let x = Math.max(0, Math.floor(box[0])); x < Math.min(image.width, Math.ceil(box[2])); x++) {
			const result = paint(x + 0.5, y + 0.5);
			if (result) blend(image, x, y, result[0], result[1]);
		}
	}
}

function png(image) {
	const { width, height, data } = image;
	const raw = Buffer.alloc((width * 4 + 1) * height);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const from = (y * width + x) * 4;
			const to = y * (width * 4 + 1) + 1 + x * 4;
			for (let c = 0; c < 3; c++) raw[to + c] = Math.round(clamp(data[from + c], 0, 255));
			raw[to + 3] = Math.round(clamp(data[from + 3]) * 255);
		}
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

// ---------------------------------------------------------------- shapes

/** Distance to a box with cut corners (negative inside). */
function cutBox(x, y, [left, top, right, bottom], cut) {
	const hw = (right - left) / 2;
	const hh = (bottom - top) / 2;
	const px = Math.abs(x - left - hw);
	const py = Math.abs(y - top - hh);
	return Math.max(px - hw, py - hh, (px + py - (hw + hh - cut)) / Math.SQRT2);
}

const inset = ([l, t, r, b], by) => [l + by, t + by, r - by, b - by];
const cover = (d) => clamp(0.5 - d);

/** Metals of the game: the lilac silver of the frames and the brushed gold of what is chosen. */
const SILVER = [
	[0, [30, 18, 48]],
	[0.35, [92, 66, 128]],
	[0.65, [158, 128, 196]],
	[1, [240, 226, 255]],
];
const GOLD = [
	[0, [62, 36, 12]],
	[0.35, [140, 96, 40]],
	[0.65, [214, 168, 86]],
	[1, [255, 242, 200]],
];

/**
 * A raised metal band along the inside of a shape. It is lit from the top left: the outer slope catches light on the
 * top and left sides, the inner slope on the bottom and right, so it reads as a thick rounded bar.
 */
function band(image, box, cut, width, metal, box2 = undefined) {
	const sdf = (x, y) => cutBox(x, y, box, cut);
	each(
		image,
		(x, y) => {
			const d = sdf(x, y);
			const depth = -d;
			const alpha = Math.min(cover(d), cover(depth - width));
			if (alpha <= 0) return;
			const nx = sdf(x + 1, y) - sdf(x - 1, y);
			const ny = sdf(x, y + 1) - sdf(x, y - 1);
			const length = Math.hypot(nx, ny) || 1;
			const facing = (-nx * 0.55 - ny * 0.83) / length;
			const across = clamp(depth / width);
			const slope = Math.cos(across * Math.PI);
			// A thin bright ridge in the middle of the bar.
			const ridge = Math.exp(-(((across - 0.3) / 0.07) ** 2)) * 0.22;
			// A groove near the inner side makes it two rails.
			const groove = Math.exp(-(((across - 0.68) / 0.055) ** 2)) * 0.45;
			return [ramp(metal, clamp(0.55 + facing * slope * 0.42 + ridge - groove)), alpha];
		},
		box2,
	);
}

/** The edge line around a shape. */
function outline(image, box, cut, width, rgb, alpha = 1) {
	each(image, (x, y) => {
		const d = cutBox(x, y, box, cut);
		return [rgb, Math.min(cover(d), cover(-d - width)) * alpha];
	});
}

/** The dark amethyst glass inside: a vertical gradient, a violet glow along the edge and light from above. */
function glass(image, box, cut, { top, bottom, glow, glowSize, glowStrength = 0.55 }) {
	const height = box[3] - box[1];
	each(image, (x, y) => {
		const d = cutBox(x, y, box, cut);
		const alpha = cover(d);
		if (alpha <= 0) return;
		const t = clamp((y - box[1]) / height);
		let rgb = mix(top, bottom, t);
		rgb = mix(rgb, glow, Math.exp(d / glowSize) * glowStrength);
		rgb = mix(rgb, [255, 240, 255], Math.exp(-(y - box[1]) / (glowSize * 1.4)) * 0.07);
		return [rgb, alpha];
	});
}

/** A soft shadow or aura around a shape, outside it only. */
function halo(image, box, cut, size, rgb, strength) {
	each(image, (x, y) => {
		const d = cutBox(x, y, box, cut);
		if (d <= -1 || d > size) return;
		return [rgb, strength * (1 - clamp(d / size)) ** 2];
	});
}

/** A cut gem in a metal setting: four lit facets around a bright table. */
function gem(image, cx, cy, rx, ry, setting = GOLD) {
	const diamond = (x, y, sx, sy) => (Math.abs(x - cx) / sx + Math.abs(y - cy) / sy - 1) * (Math.min(sx, sy) * 0.72);
	const box = [cx - rx * 1.7, cy - ry * 1.7, cx + rx * 1.7, cy + ry * 1.7];
	each(
		image,
		(x, y) => {
			const d = diamond(x, y, rx * 1.45, ry * 1.45);
			if (d > 8) return;
			return [[10, 4, 18], 0.5 * (1 - clamp(d / 8)) * (1 - cover(d))];
		},
		box,
	);
	each(
		image,
		(x, y) => {
			const d = diamond(x, y, rx * 1.45, ry * 1.45);
			const light = 0.62 - ((x - cx) / rx + (y - cy) / ry) * 0.24 + (-d < 3 ? -0.35 : 0);
			return [ramp(setting, clamp(light)), cover(d)];
		},
		box,
	);
	each(
		image,
		(x, y) => {
			const d = diamond(x, y, rx * 1.08, ry * 1.08);
			return [[28, 8, 52], cover(d)];
		},
		box,
	);
	const facets = {
		"-1,-1": [236, 196, 255],
		"1,-1": [186, 118, 245],
		"-1,1": [146, 78, 220],
		"1,1": [88, 40, 150],
	};
	each(
		image,
		(x, y) => {
			const d = diamond(x, y, rx, ry);
			const facet = facets[`${x < cx ? -1 : 1},${y < cy ? -1 : 1}`];
			return [facet, cover(d)];
		},
		box,
	);
	each(image, (x, y) => [[214, 164, 255], cover(diamond(x, y, rx * 0.48, ry * 0.48))], box);
	// The glint.
	each(
		image,
		(x, y) => {
			const r = Math.hypot((x - cx + rx * 0.28) / (rx * 0.2), (y - cy + ry * 0.34) / (ry * 0.16));
			return [[255, 255, 255], clamp(1 - r) * 0.95];
		},
		box,
	);
}

/** A thick straight stroke with round ends, lit like the bands. */
function rod(image, [x1, y1], [x2, y2], width, metal) {
	const dx = x2 - x1;
	const dy = y2 - y1;
	const half = width / 2;
	const distance = (x, y) => {
		const t = clamp(((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy));
		// Pointed toward the far end, so a filigree arm tapers.
		return Math.hypot(x - x1 - dx * t, y - y1 - dy * t) - half * (1 - t * 0.55);
	};
	const box = [
		Math.min(x1, x2) - width - 6,
		Math.min(y1, y2) - width - 6,
		Math.max(x1, x2) + width + 6,
		Math.max(y1, y2) + width + 6,
	];
	each(image, (x, y) => [[8, 4, 16], clamp(1 - distance(x, y - 3) / 5) * 0.55], box);
	each(
		image,
		(x, y) => {
			const d = distance(x, y);
			const across = clamp(-d / half);
			return [ramp(metal, 0.3 + across * 0.65), cover(d)];
		},
		box,
	);
}

/** Mirrors a drawing made for the top left corner into all four corners. */
function corners(image, draw) {
	for (const [fx, fy] of [
		[false, false],
		[true, false],
		[false, true],
		[true, true],
	]) {
		draw(
			(x) => (fx ? image.width - x : x),
			(y) => (fy ? image.height - y : y),
		);
	}
}

// ---------------------------------------------------------------- the frames

function windowFrame() {
	const image = canvas(1024, 1024);
	const box = [14, 14, 1010, 1010];
	halo(image, box, 56, 14, [150, 90, 220], 0.55);
	glass(image, box, 56, { top: [42, 25, 64], bottom: [14, 8, 24], glow: [128, 74, 190], glowSize: 52 });
	outline(image, box, 56, 4, [12, 6, 22]);
	band(image, inset(box, 4), 53, 30, SILVER);
	outline(image, inset(box, 34), 40, 4, [14, 7, 26]);
	band(image, inset(box, 42), 37, 10, GOLD);
	corners(image, (mx, my) => {
		const at = (x, y) => [mx(x), my(y)];
		// A gold corner plate behind the great gem.
		rod(image, at(28, 88), at(88, 28), 34, GOLD);
		// Two arms of filigree running along the edges from the gem, with silver below and a spur inward.
		rod(image, at(66, 40), at(158, 40), 22, GOLD);
		rod(image, at(40, 66), at(40, 158), 22, GOLD);
		rod(image, at(84, 68), at(150, 70), 12, SILVER);
		rod(image, at(68, 84), at(70, 150), 12, SILVER);
		rod(image, at(84, 84), at(132, 132), 13, GOLD);
		gem(image, mx(64), my(64), 38, 38);
		gem(image, mx(146), my(40), 11, 15);
		gem(image, mx(40), my(146), 15, 11);
		gem(image, mx(130), my(130), 8, 8);
	});
	return image;
}

function panelFrame() {
	const image = canvas(512, 512);
	const box = [6, 6, 506, 506];
	glass(image, box, 24, { top: [46, 29, 68], bottom: [18, 11, 30], glow: [112, 66, 168], glowSize: 26 });
	outline(image, box, 24, 3, [12, 6, 22]);
	band(image, inset(box, 3), 22, 12, SILVER);
	outline(image, inset(box, 21), 14, 1.5, [168, 130, 214], 0.55);
	corners(image, (mx, my) => {
		rod(image, [mx(22), my(24)], [mx(60), my(24)], 7, GOLD);
		rod(image, [mx(24), my(22)], [mx(24), my(60)], 7, GOLD);
		gem(image, mx(24), my(24), 11, 11);
	});
	return image;
}

function titlePlate() {
	const image = canvas(1024, 192);
	const box = [58, 22, 966, 170];
	halo(image, box, 44, 16, [150, 90, 220], 0.6);
	glass(image, box, 44, { top: [78, 50, 112], bottom: [24, 13, 40], glow: [150, 92, 215], glowSize: 24 });
	outline(image, box, 44, 3, [12, 6, 22]);
	band(image, inset(box, 3), 42, 15, GOLD);
	outline(image, inset(box, 18), 32, 3, [20, 8, 34]);
	band(image, inset(box, 24), 29, 6, SILVER);
	for (const side of [(x) => x, (x) => 1024 - x]) {
		rod(image, [side(64), 96], [side(14), 96], 14, GOLD);
		rod(image, [side(80), 52], [side(34), 74], 10, SILVER);
		rod(image, [side(80), 140], [side(34), 118], 10, SILVER);
		gem(image, side(66), 96, 30, 40);
		gem(image, side(130), 24, 9, 11);
		gem(image, side(130), 168, 9, 11);
	}
	return image;
}

function slotFrame(chosen) {
	const image = canvas(256, 256);
	const box = [14, 14, 242, 242];
	const metal = chosen ? GOLD : SILVER;
	halo(image, box, 28, 14, chosen ? [255, 190, 70] : [130, 82, 196], chosen ? 0.9 : 0.35);
	glass(image, box, 28, {
		top: chosen ? [92, 62, 40] : [52, 34, 76],
		bottom: chosen ? [34, 18, 20] : [17, 10, 28],
		glow: chosen ? [226, 160, 62] : [128, 80, 188],
		glowSize: 22,
		glowStrength: 0.62,
	});
	outline(image, box, 28, 3, [12, 6, 22]);
	band(image, inset(box, 3), 26, 13, metal);
	outline(image, inset(box, 16), 19, 3, [14, 7, 26]);
	outline(image, inset(box, 22), 15, 1.5, chosen ? [255, 224, 150] : [158, 122, 204], 0.7);
	corners(image, (mx, my) => {
		rod(image, [mx(30), my(32)], [mx(58), my(32)], 5, chosen ? GOLD : SILVER);
		rod(image, [mx(32), my(30)], [mx(32), my(58)], 5, chosen ? GOLD : SILVER);
	});
	for (const [x, y, rx, ry] of [
		[128, 18, 13, 11],
		[128, 238, 13, 11],
		[18, 128, 11, 13],
		[238, 128, 11, 13],
	]) {
		gem(image, x, y, rx, ry, chosen ? GOLD : SILVER);
	}
	return image;
}

// ---------------------------------------------------------------- the preview

/** Draws a frame into a bigger picture the way Roblox's 9-slice does: corners keep their size times `scale`. */
function nineSlice(target, source, [left, top, width, height], [bx, by], scale) {
	const map = (p, size, full, border) => {
		const edge = border * scale;
		if (p < edge) return p / scale;
		if (p > size - edge) return full - (size - p) / scale;
		return border + ((p - edge) / (size - 2 * edge)) * (full - 2 * border);
	};
	// Supersampled, so the shrunk preview is as smooth as the game's filtering.
	const samples = 3;
	each(
		target,
		(x, y) => {
			const sum = [0, 0, 0];
			let alpha = 0;
			for (let i = 0; i < samples; i++) {
				for (let j = 0; j < samples; j++) {
					const px = x - left + (i + 0.5) / samples - 0.5;
					const py = y - top + (j + 0.5) / samples - 0.5;
					if (px < 0 || py < 0 || px >= width || py >= height) continue;
					const sx = Math.min(source.width - 1, Math.floor(map(px, width, source.width, bx)));
					const sy = Math.min(source.height - 1, Math.floor(map(py, height, source.height, by)));
					const at = (sy * source.width + sx) * 4;
					const a = source.data[at + 3];
					for (let c = 0; c < 3; c++) sum[c] += source.data[at + c] * a;
					alpha += a;
				}
			}
			if (alpha > 0) return [sum.map((v) => v / alpha), alpha / (samples * samples)];
		},
		[left, top, left + width, top + height],
	);
}

function preview(frames) {
	const image = canvas(1200, 780);
	each(image, () => [[84, 98, 116], 1]);
	nineSlice(image, frames.window_frame, [30, 30, 1140, 720], [160, 160], 0.5);
	nineSlice(image, frames.title_plate, [390, 16, 420, 78], [180, 95], 0.4);
	nineSlice(image, frames.panel_frame, [72, 116, 470, 592], [64, 64], 0.4);
	nineSlice(image, frames.panel_frame, [558, 116, 570, 592], [64, 64], 0.4);
	const slot = (frame, x, y, size) => nineSlice(image, frame, [x, y, size, size], [128, 128], size / 256);
	for (let row = 0; row < 3; row++) {
		slot(frames.slot_frame, 92, 150 + row * 148, 118);
		slot(frames.slot_frame, 404, 150 + row * 148, 118);
	}
	for (let row = 0; row < 4; row++) {
		for (let column = 0; column < 4; column++) {
			const chosen = row === 0 && column === 0;
			slot(chosen ? frames.slot_frame_gold : frames.slot_frame, 588 + column * 128, 150 + row * 132, 126);
		}
	}
	return image;
}

mkdirSync(OUT, { recursive: true });
const frames = {
	window_frame: windowFrame(),
	panel_frame: panelFrame(),
	title_plate: titlePlate(),
	slot_frame: slotFrame(false),
	slot_frame_gold: slotFrame(true),
};
for (const [name, image] of Object.entries(frames)) {
	writeFileSync(new URL(`${name}.png`, OUT), png(image));
}
writeFileSync(new URL("preview.png", OUT), png(preview(frames)));
console.log("written", Object.keys(frames).join(", "), "preview");
