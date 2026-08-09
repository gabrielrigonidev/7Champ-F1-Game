import type { AdaptationFactorInput } from './types';
import { clamp } from './clamp';

/**
 * v1 placeholder: how much of a driver's result is "them" vs "the car".
 * A driver whose rating outpaces their own car's rating gets a positive
 * factor (they punch above the machinery); the reverse gives a negative
 * factor. Point-scale (same magnitude as driverRating/carRating) so it can
 * be summed directly into Final Rating per spec §2: "Final rating = Driver
 * Rating + Car Rating + Adaptation Factor". Wired in by lib/server/pool/
 * draftPool.ts whenever a driver is placed in a car that isn't their real
 * historical one (Mode 1 shared car, Mode 2 hypothetical combos); fillers
 * keep their real pairing so their adaptation factor is always 0.
 * Range: -15 to +15.
 */
export function adaptationFactor({
	driverRating,
	driverOwnCarRating
}: AdaptationFactorInput): number {
	const diff = driverRating - driverOwnCarRating;
	return Math.round(clamp(diff * 0.15, -15, 15));
}
