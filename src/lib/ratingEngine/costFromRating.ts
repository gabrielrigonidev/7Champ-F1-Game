import { clamp } from './clamp';

// Arbitrary budget currency unit — tune once playtesting shows what feels right.
const MAX_COST = 100;

/**
 * v1 placeholder: cost derived directly from rating (no separate cost model,
 * per spec). Exponent > 1 makes top-rated picks disproportionately pricier
 * than a linear curve would, so a full-budget grid of aces isn't affordable.
 */
export function costFromRating(rating: number): number {
	const normalized = clamp(rating, 1, 99) / 100;
	return Math.round(Math.pow(normalized, 1.8) * MAX_COST);
}
