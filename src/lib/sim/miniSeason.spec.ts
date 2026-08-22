import { describe, expect, it } from 'vitest';
import {
	MINI_SEASON_RACE_COUNT,
	POINTS_TABLE,
	applyRacePoints,
	gridPenaltiesFromResult,
	pickMiniSeasonTracks,
	pointsForClassification
} from './miniSeason';
import type { RaceResult } from './types';

describe('pickMiniSeasonTracks', () => {
	it('is deterministic for the same seed', () => {
		expect(pickMiniSeasonTracks(42)).toEqual(pickMiniSeasonTracks(42));
	});

	it('returns MINI_SEASON_RACE_COUNT distinct tracks', () => {
		const picked = pickMiniSeasonTracks(7);
		expect(picked).toHaveLength(MINI_SEASON_RACE_COUNT);
		expect(new Set(picked.map((t) => t.id)).size).toBe(MINI_SEASON_RACE_COUNT);
	});

	it('varies across seeds', () => {
		const a = pickMiniSeasonTracks(1).map((t) => t.id);
		const b = pickMiniSeasonTracks(2).map((t) => t.id);
		expect(a).not.toEqual(b);
	});
});

describe('pointsForClassification', () => {
	it('awards the F1 points table to finishers by position', () => {
		const result = pointsForClassification([
			{ slotIndex: 0, finishPosition: 1, dnf: false },
			{ slotIndex: 1, finishPosition: 2, dnf: false },
			{ slotIndex: 2, finishPosition: 10, dnf: false }
		]);
		expect(result[0]).toBe(POINTS_TABLE[0]);
		expect(result[1]).toBe(POINTS_TABLE[1]);
		expect(result[2]).toBe(POINTS_TABLE[9]);
	});

	it('awards zero points to DNFs regardless of finishPosition', () => {
		const result = pointsForClassification([{ slotIndex: 5, finishPosition: 8, dnf: true }]);
		expect(result[5]).toBe(0);
	});

	it('awards zero points outside the top 10 — real F1 rule, matters once the grid is 20', () => {
		const result = pointsForClassification([
			{ slotIndex: 0, finishPosition: 11, dnf: false },
			{ slotIndex: 1, finishPosition: 20, dnf: false }
		]);
		expect(result[0]).toBe(0);
		expect(result[1]).toBe(0);
	});
});

describe('applyRacePoints', () => {
	it('adds awarded points on top of existing standings', () => {
		const result = applyRacePoints({ 0: 25, 1: 10 }, { 0: 18, 2: 6 });
		expect(result).toEqual({ 0: 43, 1: 10, 2: 6 });
	});

	it('does not mutate the original standings record', () => {
		const original = { 0: 25 };
		applyRacePoints(original, { 0: 18 });
		expect(original).toEqual({ 0: 25 });
	});

	it('starts a new slot at zero before adding', () => {
		expect(applyRacePoints({}, { 3: 15 })).toEqual({ 3: 15 });
	});
});

describe('gridPenaltiesFromResult', () => {
	it('emits a penalty only for DNF slots', () => {
		const result: RaceResult = {
			events: [],
			classification: [
				{ slotIndex: 0, finishPosition: 1, dnf: false },
				{ slotIndex: 1, finishPosition: 11, dnf: true }
			]
		};

		const penalties = gridPenaltiesFromResult(result);
		expect(penalties).toEqual([{ slotIndex: 1, positions: 3 }]);
	});

	it('supports a custom penalty magnitude', () => {
		const result: RaceResult = {
			events: [],
			classification: [{ slotIndex: 2, finishPosition: 10, dnf: true }]
		};
		expect(gridPenaltiesFromResult(result, 5)).toEqual([{ slotIndex: 2, positions: 5 }]);
	});
});
