import { describe, expect, it } from 'vitest';
import {
	RARE_COMBO_THRESHOLD,
	comboRarityScore,
	didWinMatch,
	isExtremeMismatch,
	isRareCombo
} from './rarity';

describe('comboRarityScore', () => {
	it('ignores real historical pairings (not hypothetical/shared)', () => {
		const score = comboRarityScore([
			{ isHypothetical: false, isSharedCar: false, driverYear: 1990, carYear: 2020 }
		]);
		expect(score).toBe(0);
	});

	it('sums the year gap for hypothetical picks', () => {
		const score = comboRarityScore([
			{ isHypothetical: true, isSharedCar: false, driverYear: 2023, carYear: 1978 }
		]);
		expect(score).toBe(45);
	});

	it('sums the year gap for shared-car picks too', () => {
		const score = comboRarityScore([
			{ isHypothetical: false, isSharedCar: true, driverYear: 1965, carYear: 1995 },
			{ isHypothetical: false, isSharedCar: true, driverYear: 2001, carYear: 1995 }
		]);
		expect(score).toBe(30 + 6);
	});
});

describe('isRareCombo', () => {
	it('matches the documented threshold', () => {
		expect(isRareCombo(RARE_COMBO_THRESHOLD)).toBe(true);
		expect(isRareCombo(RARE_COMBO_THRESHOLD - 1)).toBe(false);
	});
});

describe('isExtremeMismatch', () => {
	it('matches the documented threshold on the engine/chassis year gap', () => {
		expect(isExtremeMismatch(1988, 1988 + RARE_COMBO_THRESHOLD)).toBe(true);
		expect(isExtremeMismatch(1988, 1988 + RARE_COMBO_THRESHOLD - 1)).toBe(false);
	});

	it('is symmetric regardless of which year is earlier', () => {
		expect(isExtremeMismatch(2020, 1960)).toBe(true);
		expect(isExtremeMismatch(1960, 2020)).toBe(true);
	});

	it('is not extreme for a small gap', () => {
		expect(isExtremeMismatch(2019, 2020)).toBe(false);
	});
});

describe('didWinMatch', () => {
	it('counts a win via either scoreboard', () => {
		expect(didWinMatch(1, 5)).toBe(true);
		expect(didWinMatch(5, 1)).toBe(true);
		expect(didWinMatch(2, 2)).toBe(false);
		expect(didWinMatch(null, 1)).toBe(true);
		expect(didWinMatch(null, null)).toBe(false);
	});
});
