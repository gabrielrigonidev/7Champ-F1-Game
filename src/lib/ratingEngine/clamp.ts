export function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

export function average(values: number[]): number {
	return values.reduce((sum, v) => sum + v, 0) / (values.length || 1);
}

/** Shared by driverRating/carRating: how this points total compares to the season's best. */
export function normalizedPointsScore(points: number, maxPoints: number): number {
	return (points / maxPoints) * 100;
}

/** Shared by driverRating/carRating: how this finishing position compares within the field. */
export function normalizedPositionScore(position: number, total: number): number {
	return ((total - position + 1) / total) * 100;
}
