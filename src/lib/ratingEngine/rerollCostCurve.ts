export const MAX_REROLLS = 3;

// Placeholder progressive curve — 1st reroll cheap, 3rd expensive (spec §4).
const REROLL_COSTS = [15, 30, 60];

// Placeholder economy number (spec §12 leaves this unfinalized): enough to
// afford 2 rerolls comfortably, or all 3 (15+30+60=105) with only 15 to
// spare — "up to 3 rerolls" stays technically true without being free.
// Lives next to REROLL_COSTS since it's derived directly from that curve.
export const STARTING_BUDGET = 120;

// Optional harder ruleset, toggled on the mode-select screen: a meaningfully
// tighter budget that can't comfortably cover all 3 rerolls (15+30+60=105)
// AND still afford a strong pick — forces real trade-offs instead of
// "reroll everything, still walk away with an ace".
export const BUDGET_CAP_STARTING_BUDGET = 80;

/**
 * @param rerollNumber 1-indexed — which reroll attempt this is (1st, 2nd, 3rd).
 */
export function rerollCost(rerollNumber: number): number {
	if (!Number.isInteger(rerollNumber) || rerollNumber < 1 || rerollNumber > MAX_REROLLS) {
		throw new Error(`rerollNumber must be an integer in [1, ${MAX_REROLLS}], got ${rerollNumber}`);
	}
	return REROLL_COSTS[rerollNumber - 1];
}
