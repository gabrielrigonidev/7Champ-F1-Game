import { describe, expect, it } from 'vitest';
import { mergeAchievements } from './mergeAchievements';

describe('mergeAchievements', () => {
	it('takes the larger matchesWon count', () => {
		const result = mergeAchievements(
			{ matchesWon: 3, unlocked: {} },
			{ matchesWon: 5, unlocked: {} }
		);
		expect(result.matchesWon).toBe(5);
	});

	it('unions unlocked ids from both sides', () => {
		const result = mergeAchievements(
			{ matchesWon: 1, unlocked: { 'first-win': '2026-01-01T00:00:00Z' } },
			{ matchesWon: 1, unlocked: { 'first-sticker': '2026-01-02T00:00:00Z' } }
		);
		expect(result.unlocked).toEqual({
			'first-win': '2026-01-01T00:00:00Z',
			'first-sticker': '2026-01-02T00:00:00Z'
		});
	});

	it('keeps the earlier unlock timestamp when both sides have the same id', () => {
		const result = mergeAchievements(
			{ matchesWon: 1, unlocked: { 'first-win': '2026-03-01T00:00:00Z' } },
			{ matchesWon: 1, unlocked: { 'first-win': '2026-01-01T00:00:00Z' } }
		);
		expect(result.unlocked['first-win']).toBe('2026-01-01T00:00:00Z');
	});

	it('handles both sides empty', () => {
		const result = mergeAchievements(
			{ matchesWon: 0, unlocked: {} },
			{ matchesWon: 0, unlocked: {} }
		);
		expect(result).toEqual({ matchesWon: 0, unlocked: {} });
	});
});
