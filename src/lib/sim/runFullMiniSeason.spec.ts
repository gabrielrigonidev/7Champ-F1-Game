import { describe, expect, it } from 'vitest';
import type { GridSlot } from '$lib/server/pool/types';
import { MINI_SEASON_RACE_COUNT } from './miniSeason';
import { runFullMiniSeason } from './runFullMiniSeason';

function makeGrid(size: number): GridSlot[] {
	return Array.from({ length: size }, (_, i) => ({
		slotIndex: i,
		isPlayerPick: i === 0,
		isHypothetical: false,
		isSharedCar: false,
		driver: {
			driverId: `driver-${i}`,
			code: null,
			givenName: 'Test',
			familyName: `Driver ${i}`,
			nationality: 'British',
			sourceYear: 2000 + i,
			seasonWins: 0,
			seasonPoints: 0,
			seasonPosition: i + 1
		},
		car: {
			constructorId: `team-${i}`,
			name: `Team ${i}`,
			sourceYear: 2000 + i,
			nationality: 'British',
			seasonWins: 0,
			seasonPoints: 0,
			seasonPosition: i + 1
		},
		driverRating: 70 + i,
		carRating: 70 + i,
		adaptationFactor: 0,
		finalRating: 70 + i,
		cost: 0,
		extremeMismatch: false
	}));
}

describe('runFullMiniSeason', () => {
	it('is deterministic for the same grid and seed', () => {
		const grid = makeGrid(20);
		const a = runFullMiniSeason(grid, 42);
		const b = runFullMiniSeason(grid, 42);
		expect(a).toEqual(b);
	});

	it('runs the full mini-season length and tracks standings for every slot', () => {
		const grid = makeGrid(20);
		const { raceHistory, standings } = runFullMiniSeason(grid, 7);
		expect(raceHistory).toHaveLength(MINI_SEASON_RACE_COUNT);
		// Every slot gets a standings entry even though only the top 10 ever
		// score points — this checks all 20 are tracked, not that all score.
		expect(Object.keys(standings)).toHaveLength(20);
	});

	it('varies across seeds', () => {
		const grid = makeGrid(20);
		const a = runFullMiniSeason(grid, 1);
		const b = runFullMiniSeason(grid, 2);
		expect(a.standings).not.toEqual(b.standings);
	});
});
