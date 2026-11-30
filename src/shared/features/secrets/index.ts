// secrets feature (shared): secret room puzzles.
// CONTENT PACK: not used by the game yet (decision 078). Public API of this feature.
export {
	claimSecret,
	findSecret,
	hitWall,
	newSecretState,
	pressPart,
	resetSecret,
	slideMoves,
	slideStep,
} from "./secrets";
export type { PressResult, SecretState, SlideDirection } from "./secrets";
