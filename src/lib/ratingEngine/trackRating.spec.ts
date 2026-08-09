import { describe, expect, it } from 'vitest';
import { trackDifficultyScore } from './trackRating';
import { getTrackById } from '$lib/data/tracks';

describe('trackDifficultyScore', () => {
	it('rates Monaco (hardest to pass) as more demanding than Monza (easiest)', () => {
		const monaco = getTrackById('monaco')!;
		const monza = getTrackById('monza')!;

		expect(trackDifficultyScore(monaco)).toBeGreaterThan(trackDifficultyScore(monza));
	});

	it('stays within [0, 100]', () => {
		const spa = getTrackById('spa')!;
		const score = trackDifficultyScore(spa);
		expect(score).toBeGreaterThanOrEqual(0);
		expect(score).toBeLessThanOrEqual(100);
	});
});
