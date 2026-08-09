import { describe, expect, it } from 'vitest';
import { MAX_REROLLS, rerollCost } from './rerollCostCurve';

describe('rerollCost', () => {
	it('increases progressively across the allowed rerolls', () => {
		const costs = Array.from({ length: MAX_REROLLS }, (_, i) => rerollCost(i + 1));
		for (let i = 1; i < costs.length; i++) {
			expect(costs[i]).toBeGreaterThan(costs[i - 1]);
		}
	});

	it('rejects reroll numbers outside [1, MAX_REROLLS]', () => {
		expect(() => rerollCost(0)).toThrow();
		expect(() => rerollCost(MAX_REROLLS + 1)).toThrow();
		expect(() => rerollCost(1.5)).toThrow();
	});
});
