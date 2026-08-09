import type { DriverRatingInput } from './types';
import { average, clamp, normalizedPointsScore, normalizedPositionScore } from './clamp';

/**
 * v1 placeholder formula (spec explicitly leaves this unfinalized — see
 * 7Champ-Game-Design.md §12). Weighs season points, finishing position, a
 * teammate-points gap (proxy for "beating the guy in the identical car"),
 * and a small per-win bonus. Tune freely; bump FORMULA_VERSION when you do.
 */
export function driverRating({ driver, seasonDrivers }: DriverRatingInput): number {
	const totalDrivers = seasonDrivers.length || 1;
	const maxPoints = Math.max(...seasonDrivers.map((d) => d.points), 1);

	const pointsScore = normalizedPointsScore(driver.points, maxPoints);
	const positionScore = normalizedPositionScore(driver.position, totalDrivers);

	const teammates = seasonDrivers.filter(
		(d) => d.constructorId === driver.constructorId && d.driverId !== driver.driverId
	);
	const teammateGapScore =
		teammates.length === 0
			? 50
			: clamp(
					50 + ((driver.points - average(teammates.map((t) => t.points))) / maxPoints) * 50,
					0,
					100
				);

	const winsBonus = Math.min(driver.wins * 1.5, 15);

	const rating = pointsScore * 0.5 + positionScore * 0.3 + teammateGapScore * 0.2 + winsBonus;
	return Math.round(clamp(rating, 1, 99));
}
