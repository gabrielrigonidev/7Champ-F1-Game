import { describe, expect, it } from 'vitest';
import { adaptationFactor } from './adaptationFactor';

describe('adaptationFactor', () => {
	it('is positive when the driver outrates their own car', () => {
		const factor = adaptationFactor({ driverRating: 80, driverOwnCarRating: 40 });
		expect(factor).toBeGreaterThan(0);
	});

	it('is negative when the car outrates the driver', () => {
		const factor = adaptationFactor({ driverRating: 40, driverOwnCarRating: 80 });
		expect(factor).toBeLessThan(0);
	});

	it('is zero when driver and car ratings match', () => {
		const factor = adaptationFactor({ driverRating: 60, driverOwnCarRating: 60 });
		expect(factor).toBe(0);
	});

	it('clamps to [-15, 15]', () => {
		expect(adaptationFactor({ driverRating: 99, driverOwnCarRating: 1 })).toBeLessThanOrEqual(15);
		expect(adaptationFactor({ driverRating: 1, driverOwnCarRating: 99 })).toBeGreaterThanOrEqual(
			-15
		);
	});
});
