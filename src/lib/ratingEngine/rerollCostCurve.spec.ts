import { describe, expect, it } from 'vitest';
import {
	BUDGET_CAP_TOTAL_BUDGET,
	MAX_REROLLS,
	STARTING_BUDGET,
	budgetCapRerollCost,
	rerollCost
} from './rerollCostCurve';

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

describe('budgetCapRerollCost', () => {
	it('increases progressively across the allowed rerolls', () => {
		const costs = Array.from({ length: MAX_REROLLS }, (_, i) => budgetCapRerollCost(i + 1));
		for (let i = 1; i < costs.length; i++) {
			expect(costs[i]).toBeGreaterThan(costs[i - 1]);
		}
	});

	it('rejects reroll numbers outside [1, MAX_REROLLS]', () => {
		expect(() => budgetCapRerollCost(0)).toThrow();
		expect(() => budgetCapRerollCost(MAX_REROLLS + 1)).toThrow();
		expect(() => budgetCapRerollCost(1.5)).toThrow();
	});

	it('leaves meaningful room under the total cap even after all 3 rerolls', () => {
		const totalRerollSpend = Array.from({ length: MAX_REROLLS }, (_, i) =>
			budgetCapRerollCost(i + 1)
		).reduce((sum, c) => sum + c, 0);
		expect(totalRerollSpend).toBeLessThan(BUDGET_CAP_TOTAL_BUDGET / 2);
	});
});

describe('BUDGET_CAP_TOTAL_BUDGET', () => {
	it('is a real cap distinct from the normal-mode reroll-only budget', () => {
		expect(BUDGET_CAP_TOTAL_BUDGET).not.toBe(STARTING_BUDGET);
	});
});
