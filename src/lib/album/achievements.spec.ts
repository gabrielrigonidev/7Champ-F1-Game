import { describe, expect, it } from 'vitest';
import { evaluateAchievements, SEVEN_CHAMP_TARGET, WIN_STREAK_TARGET } from './achievements';
import type { AlbumEntry } from '$lib/state/matchHistoryState.svelte';
import type { Sticker } from './stickers';

function entry(overrides: Partial<AlbumEntry> = {}): AlbumEntry {
	return {
		id: crypto.randomUUID(),
		completedAt: '2026-01-01T00:00:00.000Z',
		mode: 1,
		picks: [],
		won: false,
		bestDriverPosition: null,
		bestConstructorPosition: null,
		rarityScore: 0,
		rare: false,
		budgetCapEnabled: false,
		isGridRivals: false,
		...overrides
	};
}

function sticker(overrides: Partial<Sticker> = {}): Sticker {
	return {
		kind: 'driver',
		entityId: 'senna',
		label: 'Ayrton Senna',
		decade: 1990,
		tier: 'mid',
		rareVariant: false,
		firstCollectedAt: '2026-01-01T00:00:00.000Z',
		sourceYear: 1990,
		nationality: 'Brazilian',
		rating: 65,
		seasonWins: 0,
		seasonPoints: 20,
		seasonPosition: 8,
		...overrides
	};
}

const EMPTY = { matchesWon: 0, entries: [], stickers: {} };

describe('evaluateAchievements', () => {
	it('unlocks nothing from a blank slate', () => {
		expect(evaluateAchievements(EMPTY)).toEqual(new Set());
	});

	it('unlocks first-win only after a won entry', () => {
		expect(
			evaluateAchievements({ ...EMPTY, entries: [entry({ won: true })] }).has('first-win')
		).toBe(true);
		expect(
			evaluateAchievements({ ...EMPTY, entries: [entry({ won: false })] }).has('first-win')
		).toBe(false);
	});

	it('unlocks both-modes only once a win exists in each mode', () => {
		const oneMode = evaluateAchievements({
			...EMPTY,
			entries: [entry({ won: true, mode: 1 })]
		});
		expect(oneMode.has('both-modes')).toBe(false);

		const bothModes = evaluateAchievements({
			...EMPTY,
			entries: [entry({ won: true, mode: 1 }), entry({ won: true, mode: 2 })]
		});
		expect(bothModes.has('both-modes')).toBe(true);
	});

	it('unlocks grand-slam only when both titles are won in the same entry', () => {
		const partial = evaluateAchievements({
			...EMPTY,
			entries: [entry({ won: true, bestDriverPosition: 1, bestConstructorPosition: 2 })]
		});
		expect(partial.has('grand-slam')).toBe(false);

		const slam = evaluateAchievements({
			...EMPTY,
			entries: [entry({ won: true, bestDriverPosition: 1, bestConstructorPosition: 1 })]
		});
		expect(slam.has('grand-slam')).toBe(true);
	});

	it('unlocks budget-boss only for a won entry with budgetCapEnabled', () => {
		const withoutCap = evaluateAchievements({
			...EMPTY,
			entries: [entry({ won: true, budgetCapEnabled: false })]
		});
		expect(withoutCap.has('budget-boss')).toBe(false);

		const withCap = evaluateAchievements({
			...EMPTY,
			entries: [entry({ won: true, budgetCapEnabled: true })]
		});
		expect(withCap.has('budget-boss')).toBe(true);
	});

	it('unlocks win-streak-5 only for a run of consecutive wins from the most recent entry', () => {
		// entries are newest-first; a loss anywhere after the start breaks the streak.
		const streak = Array.from({ length: WIN_STREAK_TARGET }, () => entry({ won: true }));
		expect(evaluateAchievements({ ...EMPTY, entries: streak }).has('win-streak-5')).toBe(true);

		const brokenStreak = [...streak.slice(0, WIN_STREAK_TARGET - 1), entry({ won: false })];
		expect(evaluateAchievements({ ...EMPTY, entries: brokenStreak }).has('win-streak-5')).toBe(
			false
		);
	});

	it('unlocks seven-champ at the win-count threshold, independent of entries', () => {
		expect(
			evaluateAchievements({ ...EMPTY, matchesWon: SEVEN_CHAMP_TARGET - 1 }).has('seven-champ')
		).toBe(false);
		expect(
			evaluateAchievements({ ...EMPTY, matchesWon: SEVEN_CHAMP_TARGET }).has('seven-champ')
		).toBe(true);
	});

	it('unlocks collector tiers and legend-puller/time-traveler from the sticker collection', () => {
		const tenCommon = Object.fromEntries(
			Array.from({ length: 10 }, (_, i) => [`driver:${i}`, sticker({ entityId: `${i}` })])
		);
		const result = evaluateAchievements({ ...EMPTY, stickers: tenCommon });
		expect(result.has('first-sticker')).toBe(true);
		expect(result.has('collector-10')).toBe(true);
		expect(result.has('collector-50')).toBe(false);
		expect(result.has('legend-puller')).toBe(false);

		const withElite = evaluateAchievements({
			...EMPTY,
			stickers: { 'driver:elite': sticker({ tier: 'elite' }) }
		});
		expect(withElite.has('legend-puller')).toBe(true);

		const withRareVariant = evaluateAchievements({
			...EMPTY,
			stickers: { 'driver:rare': sticker({ rareVariant: true }) }
		});
		expect(withRareVariant.has('time-traveler')).toBe(true);
	});

	it('unlocks all-decades only once every decade 1950-2020 has a sticker', () => {
		const decades = [1950, 1960, 1970, 1980, 1990, 2000, 2010];
		const missingOne = Object.fromEntries(
			decades.map((d) => [`driver:${d}`, sticker({ entityId: `${d}`, decade: d })])
		);
		expect(evaluateAchievements({ ...EMPTY, stickers: missingOne }).has('all-decades')).toBe(false);

		const allEight = { ...missingOne, 'driver:2020': sticker({ entityId: '2020', decade: 2020 }) };
		expect(evaluateAchievements({ ...EMPTY, stickers: allEight }).has('all-decades')).toBe(true);
	});
});
