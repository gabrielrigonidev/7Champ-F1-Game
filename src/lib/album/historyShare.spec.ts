import { describe, expect, it } from 'vitest';
import { buildHistoryShareText } from './historyShare';
import type { AlbumEntry } from '$lib/state/matchHistoryState.svelte';

function entry(overrides: Partial<AlbumEntry> = {}): AlbumEntry {
	return {
		id: '1',
		completedAt: '2026-01-01T00:00:00.000Z',
		mode: 1,
		picks: [
			{
				driverLabel: 'Ayrton Senna',
				driverNationality: 'Brazilian',
				driverYear: 1990,
				carName: 'McLaren (1990)',
				carYear: 1990,
				isHypothetical: false,
				isSharedCar: false
			}
		],
		won: true,
		bestDriverPosition: 1,
		bestConstructorPosition: 1,
		rarityScore: 0,
		rare: false,
		budgetCapEnabled: false,
		isGridRivals: false,
		...overrides
	};
}

describe('buildHistoryShareText', () => {
	it('includes a medal for P1 and the mode name', () => {
		const text = buildHistoryShareText(entry());
		expect(text).toContain('7Champ 🏆');
		expect(text).toContain('Skill Duel');
	});

	it('omits the medal outside the top 3', () => {
		const text = buildHistoryShareText(entry({ bestDriverPosition: 5 }));
		expect(text.startsWith('7Champ\n')).toBe(true);
	});

	it('appends a rare-combo line when flagged', () => {
		expect(buildHistoryShareText(entry({ rare: true }))).toContain('⭐ Rare combo');
	});

	it('lists each pick as driver — car', () => {
		const text = buildHistoryShareText(entry());
		expect(text).toContain('Ayrton Senna — McLaren (1990)');
	});
});
