"""Contact sheet of a Play video: a grid of frames cropped around the character, to judge poses and effects (decision 125).

Run (needs `uv`):
    uv run --with opencv-python-headless python -I docs/tools/video_sheet.py <video.mp4> <out.jpg> [start] [step] [count]

Frames start..start+step*(count-1), 4 per row, each cropped around the middle of the screen and numbered. Read the
sheet as an image. Pick several start values to cover the whole video (a 30 s video at 30 fps has ~900 frames).
Without crop (the whole frame, 12 samples over the video): pass `--whole` as the last argument.
"""

import sys

import cv2
import numpy as np


def main() -> None:
    args = [a for a in sys.argv[1:] if a != "--whole"]
    whole = "--whole" in sys.argv
    if len(args) < 2:
        print(__doc__)
        sys.exit(1)
    path, out = args[0], args[1]
    start = int(args[2]) if len(args) > 2 else 0
    step = int(args[3]) if len(args) > 3 else 12
    count = int(args[4]) if len(args) > 4 else 12
    video = cv2.VideoCapture(path)
    total = int(video.get(cv2.CAP_PROP_FRAME_COUNT))
    cells = []
    for i in range(count):
        index = int(total * (i + 0.5) / count) if whole else start + i * step
        video.set(cv2.CAP_PROP_POS_FRAMES, index)
        ok, frame = video.read()
        if not ok:
            break
        h, w = frame.shape[:2]
        if whole:
            cell = cv2.resize(frame, (480, int(480 * h / w)))
        else:
            cx, cy, r = int(w * 0.49), int(h * 0.60), 330
            cell = cv2.resize(frame[max(cy - r, 0) : cy + r, max(cx - r, 0) : cx + r], (300, 300))
        cv2.putText(cell, str(index), (6, 20), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 255), 2)
        cells.append(cell)
    cols = 4
    usable = len(cells) - len(cells) % cols
    if usable == 0:
        print("not enough frames")
        sys.exit(1)
    cv2.imwrite(out, np.vstack([np.hstack(cells[i : i + cols]) for i in range(0, usable, cols)]))
    print("wrote", out, "from", total, "frames")


if __name__ == "__main__":
    main()
