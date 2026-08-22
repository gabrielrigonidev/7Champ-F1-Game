import type { GridSlot } from '$lib/server/pool/types';
import { formatDriverName } from '$lib/format';
import {
	applyRacePoints,
	gridPenaltiesFromResult,
	pickMiniSeasonTracks,
	pointsForClassification
} from './miniSeason';
import { seedFromChallenge } from './rng';
import { simulateRace } from './simulateRace';
import type { GridPenalty, RaceResult, SimSlotInput } from './types';

export interface FullMiniSeasonResult {
	raceHistory: RaceResult[];
	standings: Record<number, number>;
}

/**
 * Headless replay of an entire 5-race mini-season for a fixed grid + seed —
 * same fold matchState.svelte.ts steps through race-by-race for the
 * animated player view, but run straight through with no UI stepping.
 * Used by the Grid Rivals lobby to show final standings the instant a
 * challenge locks, without anyone needing to click through 5 races.
 */
export function runFullMiniSeason(grid: GridSlot[], challengeSeed: number): FullMiniSeasonResult {
	const tracks = pickMiniSeasonTracks(challengeSeed);
	const slots: SimSlotInput[] = grid.map((s) => ({
		slotIndex: s.slotIndex,
		finalRating: s.finalRating,
		driverLabel: formatDriverName(s.driver)
	}));

	let standings: Record<number, number> = {};
	let pendingGridPenalties: GridPenalty[] = [];
	const raceHistory: RaceResult[] = [];

	for (let raceIndex = 0; raceIndex < tracks.length; raceIndex++) {
		const seed = seedFromChallenge(challengeSeed, raceIndex);
		const result = simulateRace(slots, tracks[raceIndex], seed, pendingGridPenalties);
		standings = applyRacePoints(standings, pointsForClassification(result.classification));
		pendingGridPenalties = gridPenaltiesFromResult(result);
		raceHistory.push(result);
	}

	return { raceHistory, standings };
}
