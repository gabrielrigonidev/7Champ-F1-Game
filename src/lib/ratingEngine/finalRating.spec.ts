import { describe, expect, it } from 'vitest';
import { finalRating } from './finalRating';

describe('finalRating', () => {
	it('averages driver and car rating, then applies the adaptation factor', () => {
		expect(finalRating(70, 60, -5)).toBe(60);
	});

	it('clamps to 0-100', () => {
		expect(finalRating(99, 99, 15)).toBe(100);
		expect(finalRating(1, 1, -15)).toBe(0);
	});
});
