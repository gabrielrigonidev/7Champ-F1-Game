export type RatingTier = 'low' | 'mid' | 'high' | 'elite';

/** Buckets a 0-99/0-100 rating into the 4-tier visual language shared by RatingBadge and stickers. */
export function ratingTier(value: number): RatingTier {
	if (value < 40) return 'low';
	if (value < 70) return 'mid';
	if (value < 90) return 'high';
	return 'elite';
}
