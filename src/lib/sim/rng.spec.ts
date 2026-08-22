import { describe, expect, it } from 'vitest';
import { createRng, rngChance, rngInt, rngPick, seedFromChallenge, seedFromDate } from './rng';

describe('createRng', () => {
	it('produces the same sequence for the same seed', () => {
		const a = createRng(42);
		const b = createRng(42);
		const seqA = Array.from({ length: 20 }, () => a());
		const seqB = Array.from({ length: 20 }, () => b());
		expect(seqA).toEqual(seqB);
	});

	it('produces different sequences for different seeds', () => {
		const a = createRng(1);
		const b = createRng(2);
		expect(a()).not.toBe(b());
	});

	it('always returns a value in [0, 1)', () => {
		const rng = createRng(7);
		for (let i = 0; i < 1000; i++) {
			const v = rng();
			expect(v).toBeGreaterThanOrEqual(0);
			expect(v).toBeLessThan(1);
		}
	});
});

describe('seedFromDate', () => {
	it('is deterministic for the same date and race index', () => {
		expect(seedFromDate('2026-07-25', 2)).toBe(seedFromDate('2026-07-25', 2));
	});

	it('differs across race index within the same date', () => {
		expect(seedFromDate('2026-07-25', 0)).not.toBe(seedFromDate('2026-07-25', 1));
	});

	it('differs across dates for the same race index', () => {
		expect(seedFromDate('2026-07-25', 0)).not.toBe(seedFromDate('2026-07-26', 0));
	});
});

describe('seedFromChallenge', () => {
	it('is deterministic for the same challenge seed and race index', () => {
		expect(seedFromChallenge(123456, 2)).toBe(seedFromChallenge(123456, 2));
	});

	it('differs across race index within the same challenge', () => {
		expect(seedFromChallenge(123456, 0)).not.toBe(seedFromChallenge(123456, 1));
	});

	it('differs across challenges for the same race index', () => {
		expect(seedFromChallenge(123456, 0)).not.toBe(seedFromChallenge(654321, 0));
	});
});

describe('rngInt', () => {
	it('stays within [0, maxExclusive)', () => {
		const rng = createRng(99);
		for (let i = 0; i < 500; i++) {
			const v = rngInt(rng, 7);
			expect(v).toBeGreaterThanOrEqual(0);
			expect(v).toBeLessThan(7);
		}
	});
});

describe('rngChance', () => {
	it('is always false at probability 0', () => {
		const rng = createRng(5);
		for (let i = 0; i < 100; i++) expect(rngChance(rng, 0)).toBe(false);
	});

	it('is always true at probability 1', () => {
		const rng = createRng(5);
		for (let i = 0; i < 100; i++) expect(rngChance(rng, 1)).toBe(true);
	});
});

describe('rngPick', () => {
	it('returns an element from the array', () => {
		const rng = createRng(3);
		const items = ['a', 'b', 'c'];
		for (let i = 0; i < 20; i++) {
			expect(items).toContain(rngPick(rng, items));
		}
	});
});
