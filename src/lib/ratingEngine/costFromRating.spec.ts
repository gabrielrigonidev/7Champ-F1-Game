import { describe, expect, it } from 'vitest';
import { costFromRating } from './costFromRating';

describe('costFromRating', () => {
	it('costs more for a higher rating', () => {
		expect(costFromRating(90)).toBeGreaterThan(costFromRating(40));
	});

	it('grows faster than linear (top ratings are disproportionately pricey)', () => {
		const costAt50 = costFromRating(50);
		const costAt99 = costFromRating(99);
		// Linear scaling from 50->99 would be ~2x; the curve should exceed that.
		expect(costAt99 / costAt50).toBeGreaterThan(2);
	});

	it('never returns a negative or absurd cost', () => {
		expect(costFromRating(1)).toBeGreaterThanOrEqual(0);
		expect(costFromRating(99)).toBeLessThanOrEqual(100);
	});
});
