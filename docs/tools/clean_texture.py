"""Turns a generated effect picture into a game texture: white on transparent, 512x512 (decision 125).

Why it exists: pictures made by image generators arrive as JPEG with the "transparent" checkerboard PAINTED into the
pixels, so there is no real alpha. This tool rebuilds the alpha from brightness and from the (periodic) checkerboard.

Run (needs `uv`; nothing is installed globally):
    uv run --with opencv-python-headless python -I docs/tools/clean_texture.py <in_dir> <out_dir> name[:mode] ...

Input files are `<in_dir>/<name>.png.jpg` (or `.png`/`.jpg`). Output: `<out_dir>/<name>.png` and a `<name>_preview.jpg`
on a dark purple floor (judge the picture on that, never on a checkerboard).

Modes (pick by what the picture is):
    body    default: solid bright shapes with a soft glow (slashes, sparks, stars, swirls, speed lines)
    radial  a glow that is the same all round: its radial average is used (the squares cannot show through)
    cloud   dark smoke: the squares hide it, so a soft round cloud stands in, with the bright lines on top
"""

import os
import sys

import cv2
import numpy as np

SIZE = 512


def load(src: str, name: str) -> np.ndarray:
    for ext in (".png.jpg", ".png", ".jpg"):
        path = os.path.join(src, name + ext)
        if os.path.exists(path):
            return cv2.imread(path, cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255
    raise FileNotFoundError(name)


def smooth(x, lo, hi):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def square_size(img: np.ndarray) -> int:
    """Size of one painted square: the strongest autocorrelation lag of the top strip (assumed free of artwork)."""
    strip = img[:150, :].mean(axis=0)
    strip = strip - strip.mean()
    ac = np.correlate(strip, strip, "full")[len(strip) - 1 :]
    return max(range(20, 200), key=lambda lag: ac[lag]) // 2


def soft_alpha(img: np.ndarray) -> np.ndarray:
    """How much brighter than the rebuilt checkerboard, blurred over about one square so the grid cannot show."""
    p = square_size(img)
    q = 2 * p
    h, w = img.shape
    pad = np.pad(img, ((0, (-h) % q), (0, (-w) % q)), mode="edge")
    tiles = pad.reshape(pad.shape[0] // q, q, pad.shape[1] // q, q).transpose(0, 2, 1, 3).reshape(-1, q, q)
    bg = np.tile(np.median(tiles, axis=0), (h // q + 2, w // q + 2))[:h, :w]
    a = np.clip((img - bg) / np.maximum(1 - bg, 0.2), 0, 1)
    a[a < 0.15] = 0
    return cv2.GaussianBlur(a, (0, 0), p * 0.3)


def radius_grid(shape):
    h, w = shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    return np.hypot(xx - w / 2, yy - h / 2) / (w / 2)


def radial_mask(shape, radius):
    return smooth(radius - radius_grid(shape), 0.0, 0.18)


def save(out: str, name: str, alpha_full: np.ndarray) -> None:
    small = np.clip(cv2.resize(alpha_full, (SIZE, SIZE), interpolation=cv2.INTER_AREA), 0, 1)
    yy, xx = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
    edge = np.minimum(np.minimum(xx, SIZE - 1 - xx), np.minimum(yy, SIZE - 1 - yy)) / (SIZE * 0.04)
    small = small * np.clip(edge, 0, 1)  # nothing touches the border
    rgba = np.zeros((SIZE, SIZE, 4), np.uint8)
    rgba[..., :3] = 255  # white: the game tints it
    rgba[..., 3] = (small * 255).astype(np.uint8)
    cv2.imwrite(os.path.join(out, name + ".png"), rgba)
    a = small[..., None]
    floor = np.full((SIZE, SIZE, 3), (60, 20, 40), np.float32)
    cv2.imwrite(os.path.join(out, name + "_preview.jpg"), (floor * (1 - a) + 255 * a).astype(np.uint8))
    print(name, "coverage", round(float(small.mean()), 3), "border", int(rgba[0, :, 3].max()))


def body_mode(img: np.ndarray) -> np.ndarray:
    body = smooth(img, 0.62, 0.9)
    halo = soft_alpha(img)
    mask = cv2.dilate((body > 0.05).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (161, 161)))
    near = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 20)
    return np.maximum(body, halo * near * 0.9)


def radial_mode(img: np.ndarray) -> np.ndarray:
    a = soft_alpha(img)
    h, w = a.shape
    r = radius_grid(a.shape) * (w / 2)
    bins = np.minimum(r.astype(np.int32), w // 2 - 1)
    sums = np.bincount(bins.ravel(), a.ravel(), minlength=w // 2)
    counts = np.bincount(bins.ravel(), minlength=w // 2).clip(1)
    profile = cv2.GaussianBlur((sums / counts).reshape(1, -1), (0, 0), 6).ravel()
    radial = np.interp(np.minimum(r, len(profile) - 1), np.arange(len(profile)), profile)
    return (radial * smooth((w / 2 - r) / (w / 2), 0.0, 0.1)).astype(np.float32)


def cloud_mode(img: np.ndarray) -> np.ndarray:
    body = smooth(img, 0.74, 0.92) * radial_mask(img.shape, 0.9)
    rr = radius_grid(img.shape)
    cloud = 0.6 * np.exp(-((rr / 0.62) ** 2)) * radial_mask(img.shape, 0.84)
    return np.maximum(body, cv2.GaussianBlur(cloud, (0, 0), 25))


MODES = {"body": body_mode, "radial": radial_mode, "cloud": cloud_mode}


def main() -> None:
    if len(sys.argv) < 4:
        print(__doc__)
        sys.exit(1)
    src, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    for spec in sys.argv[3:]:
        name, _, mode = spec.partition(":")
        save(out, name, MODES[mode or "body"](load(src, name)))


if __name__ == "__main__":
    main()
