import { clamp } from './clamp';

/**
 * A true 0-100 "combo power" score: the average of Driver Rating and Car
 * Rating (each already 0-99), nudged by the Adaptation Factor (±15) and
 * clamped back into range. Supersedes the spec §2 placeholder wording
 * ("Final rating = Driver Rating + Car Rating + Adaptation Factor" — a
 * plain sum, explicitly marked unfinalized in the design doc) so the number
 * shown to the player always reads on the same 0-100 scale as its
 * components. Used identically for display and as the race sim's input
 * score (see simulateRace.ts) — EVENT_TUNING in sim/events.ts is calibrated
 * against this range.
 */
export function finalRating(
	driverRating: number,
	carRating: number,
	adaptationFactor: number
): number {
	return Math.round(clamp((driverRating + carRating) / 2 + adaptationFactor, 0, 100));
}
