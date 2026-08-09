export interface ComboPick {
	isHypothetical: boolean;
	isSharedCar: boolean;
	driverYear: number;
	carYear: number;
}

// v1 placeholder threshold (spec doesn't define "rarest/wildest" numerically,
// §7): a driver+car year gap of 20+ feels notably odd (e.g. a '90s driver in
// a 2020s car). Only picks that are actually cross-era (hypothetical or
// shared-car) count — a filler's real historical pairing has a year gap of 0.
export const RARE_COMBO_THRESHOLD = 20;

export function comboRarityScore(picks: ComboPick[]): number {
	return picks.reduce((sum, pick) => {
		if (!pick.isHypothetical && !pick.isSharedCar) return sum;
		return sum + Math.abs(pick.driverYear - pick.carYear);
	}, 0);
}

export function isRareCombo(rarityScore: number): boolean {
	return rarityScore >= RARE_COMBO_THRESHOLD;
}

/**
 * Mode 2 "Frankenstein Car": the engine and chassis are drawn independently
 * on purpose (spec explicitly wants no penalty for an anachronistic build) —
 * this only flags it for display (a badge), reusing the same threshold as
 * driver/car rarity since both express "how far apart are these two years".
 */
export function isExtremeMismatch(engineYear: number, chassisYear: number): boolean {
	return isRareCombo(Math.abs(engineYear - chassisYear));
}

/** Spec §5: two ways to win the same match — P1 in either scoreboard counts. */
export function didWinMatch(
	bestDriverPosition: number | null,
	bestConstructorPosition: number | null
): boolean {
	return bestDriverPosition === 1 || bestConstructorPosition === 1;
}
