import { describe, expect, it } from 'vitest';
import {
	bestPlayerEntry,
	buildShareGrid,
	constructorStandings,
	raceQuality,
	raceQualityEmoji,
	resultMedal,
	standingPosition
} from './scoreboard';

describe('constructorStandings', () => {
	it('merges slots sharing the same constructor+year into one team', () => {
		const cars = [
			{ slotIndex: 0, constructorId: 'red_bull', sourceYear: 2022 },
			{ slotIndex: 1, constructorId: 'red_bull', sourceYear: 2022 },
			{ slotIndex: 2, constructorId: 'ferrari', sourceYear: 1975 }
		];
		const points = { 0: 25, 1: 18, 2: 10 };

		const standings = constructorStandings(cars, points);

		expect(standings).toHaveLength(2);
		expect(standings[0]).toMatchObject({ key: 'red_bull:2022', points: 43, slotIndices: [0, 1] });
		expect(standings[1]).toMatchObject({ key: 'ferrari:1975', points: 10 });
	});

	it('keeps two different-year cars from the same real team separate', () => {
		const cars = [
			{ slotIndex: 0, constructorId: 'ferrari', sourceYear: 1975 },
			{ slotIndex: 1, constructorId: 'ferrari', sourceYear: 2005 }
		];
		const standings = constructorStandings(cars, { 0: 10, 1: 20 });

		expect(standings).toHaveLength(2);
		expect(standings.map((s) => s.key).sort()).toEqual(['ferrari:1975', 'ferrari:2005']);
	});

	it('sorts by points descending', () => {
		const cars = [
			{ slotIndex: 0, constructorId: 'a', sourceYear: 2000 },
			{ slotIndex: 1, constructorId: 'b', sourceYear: 2000 }
		];
		const standings = constructorStandings(cars, { 0: 5, 1: 50 });
		expect(standings[0].constructorId).toBe('b');
	});
});

describe('standingPosition', () => {
	it('returns the 1-indexed rank of the first match', () => {
		const sorted = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
		expect(standingPosition(sorted, (e) => e.id === 'b')).toBe(2);
	});

	it('returns null when nothing matches', () => {
		expect(standingPosition([{ id: 'a' }], (e) => e.id === 'z')).toBeNull();
	});
});

describe('raceQuality / raceQualityEmoji', () => {
	it('classifies podium, points, and out correctly', () => {
		expect(raceQuality(1, false)).toBe('podium');
		expect(raceQuality(3, false)).toBe('podium');
		expect(raceQuality(4, false)).toBe('points');
		expect(raceQuality(10, false)).toBe('points');
		expect(raceQuality(11, false)).toBe('out');
		expect(raceQuality(2, true)).toBe('out'); // DNF always "out" regardless of position
	});

	it('maps quality to the expected emoji', () => {
		expect(raceQualityEmoji(1, false)).toBe('🟩');
		expect(raceQualityEmoji(5, false)).toBe('🟨');
		expect(raceQualityEmoji(1, true)).toBe('🟥');
	});
});

describe('resultMedal', () => {
	it('awards a medal for P1-P3 and nothing otherwise', () => {
		expect(resultMedal(1)).toBe('🏆');
		expect(resultMedal(2)).toBe('🥈');
		expect(resultMedal(3)).toBe('🥉');
		expect(resultMedal(4)).toBeNull();
	});
});

describe('bestPlayerEntry', () => {
	it('picks the better-placed player slot when both finish', () => {
		const classification = [
			{ slotIndex: 0, finishPosition: 4, dnf: false },
			{ slotIndex: 1, finishPosition: 2, dnf: false },
			{ slotIndex: 2, finishPosition: 1, dnf: false }
		];
		expect(bestPlayerEntry(classification, [0, 1]).slotIndex).toBe(1);
	});

	it('prefers a finisher over a DNF among the player slots', () => {
		const classification = [
			{ slotIndex: 0, finishPosition: 9, dnf: false },
			{ slotIndex: 1, finishPosition: 11, dnf: true }
		];
		expect(bestPlayerEntry(classification, [0, 1]).slotIndex).toBe(0);
	});

	it('falls back to the least-bad DNF when both player slots retired', () => {
		const classification = [
			{ slotIndex: 0, finishPosition: 12, dnf: true },
			{ slotIndex: 1, finishPosition: 11, dnf: true }
		];
		expect(bestPlayerEntry(classification, [0, 1]).slotIndex).toBe(1);
	});
});

describe('buildShareGrid', () => {
	it('joins race emojis with a medal header', () => {
		expect(buildShareGrid(['🟩', '🟨', '🟥', '🟩', '🟨'], '🏆')).toBe('7Champ 🏆\n🟩🟨🟥🟩🟨');
	});

	it('omits the medal when there is none', () => {
		expect(buildShareGrid(['🟥'], null)).toBe('7Champ\n🟥');
	});
});
