// The walk animation's playback cap. Pure maths, tested without Studio.

/** Caps an animation playback speed. A bad number (NaN) keeps the cap; negative speeds are left alone. */
export function capPlaybackSpeed(speed: number, cap: number): number {
	if (speed !== speed || cap !== cap) {
		return cap === cap ? cap : 1;
	}
	return speed > cap ? cap : speed;
}
