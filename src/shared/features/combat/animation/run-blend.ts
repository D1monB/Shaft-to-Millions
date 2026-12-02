// How strongly the run look applies at a given speed. Pure maths, tested without Studio.

/** 0 at or below `minSpeed`, 1 at or above `fullSpeed`, a straight line between. Bad input gives 0. */
export function runBlend(speed: number, minSpeed: number, fullSpeed: number): number {
	if (speed !== speed || minSpeed !== minSpeed || fullSpeed !== fullSpeed || fullSpeed <= minSpeed) {
		return 0;
	}
	return math.clamp((speed - minSpeed) / (fullSpeed - minSpeed), 0, 1);
}

/** Caps an animation playback speed. A bad number (NaN) keeps the cap; negative speeds are left alone. */
export function capPlaybackSpeed(speed: number, cap: number): number {
	if (speed !== speed || cap !== cap) {
		return cap === cap ? cap : 1;
	}
	return speed > cap ? cap : speed;
}
