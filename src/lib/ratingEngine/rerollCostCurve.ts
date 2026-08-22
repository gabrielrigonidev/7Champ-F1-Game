export const MAX_REROLLS = 3;

// Placeholder progressive curve — 1st reroll cheap, 3rd expensive (spec §4).
const REROLL_COSTS = [15, 30, 60];

// Placeholder economy number (spec §12 leaves this unfinalized): enough to
// afford 2 rerolls comfortably, or all 3 (15+30+60=105) with only 15 to
// spare — "up to 3 rerolls" stays technically true without being free.
// Lives next to REROLL_COSTS since it's derived directly from that curve.
export const STARTING_BUDGET = 120;

/**
 * @param rerollNumber 1-indexed — which reroll attempt this is (1st, 2nd, 3rd).
 */
export function rerollCost(rerollNumber: number): number {
	if (!Number.isInteger(rerollNumber) || rerollNumber < 1 || rerollNumber > MAX_REROLLS) {
		throw new Error(`rerollNumber must be an integer in [1, ${MAX_REROLLS}], got ${rerollNumber}`);
	}
	return REROLL_COSTS[rerollNumber - 1];
}

// Optional harder ruleset, toggled on the mode-select screen: a real F1-style
// cost cap in $ millions, covering both hiring picks (costFromRating()) and
// rerolls from the same pot — not just a smaller number of the normal-mode
// reroll-only currency. ~$140M reference value (spec's Budget Cap section).
export const BUDGET_CAP_TOTAL_BUDGET = 140;

// Rescaled down from REROLL_COSTS: the normal 15/30/60 curve was tuned
// against a 120-point reroll-only budget. Reused as-is here it would burn
// 105 of the 140 total on rerolls alone, leaving almost nothing to hire
// picks with — same progressive shape, sized to leave room for both.
const BUDGET_CAP_REROLL_COSTS = [8, 16, 32];

/**
 * @param rerollNumber 1-indexed — which reroll attempt this is (1st, 2nd, 3rd).
 */
export function budgetCapRerollCost(rerollNumber: number): number {
	if (!Number.isInteger(rerollNumber) || rerollNumber < 1 || rerollNumber > MAX_REROLLS) {
		throw new Error(`rerollNumber must be an integer in [1, ${MAX_REROLLS}], got ${rerollNumber}`);
	}
	return BUDGET_CAP_REROLL_COSTS[rerollNumber - 1];
}
