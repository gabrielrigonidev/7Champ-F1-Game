import type { CarRatingInput } from './types';
import { clamp, normalizedPointsScore, normalizedPositionScore } from './clamp';

/**
 * v1 placeholder formula — see driverRating.ts for the same caveat.
 * Weighs season points and finishing position among that year's constructors.
 */
export function carRating({ constructor, seasonConstructors }: CarRatingInput): number {
	const totalConstructors = seasonConstructors.length || 1;
	const maxPoints = Math.max(...seasonConstructors.map((c) => c.points), 1);

	const pointsScore = normalizedPointsScore(constructor.points, maxPoints);
	const positionScore = normalizedPositionScore(constructor.position, totalConstructors);

	const rating = pointsScore * 0.7 + positionScore * 0.3;
	return Math.round(clamp(rating, 1, 99));
}
