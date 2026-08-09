import { tracks as allTracks, type TrackProfile } from '$lib/data/tracks';
import { createRng, rngInt, type Rng } from './rng';
import type { GridPenalty, RaceClassificationEntry, RaceResult } from './types';

export const MINI_SEASON_RACE_COUNT = 5;

// F1's current points system — placeholder like everything else in the rating/sim
// tuning (spec §12), reused here since it's a well-known, sensible default.
export const POINTS_TABLE = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

// spec §5: a DNF carries a grid penalty into the *next* race of the mini-season.
export const DNF_GRID_PENALTY_POSITIONS = 3;

function shuffle<T>(items: T[], rng: Rng): T[] {
	const result = [...items];
	for (let i = result.length - 1; i > 0; i--) {
		const j = rngInt(rng, i + 1);
		[result[i], result[j]] = [result[j], result[i]];
	}
	return result;
}

/** Deterministic given the seed: 5 distinct tracks drawn from the full curated dataset. */
export function pickMiniSeasonTracks(seed: number): TrackProfile[] {
	const rng = createRng(seed);
	return shuffle(allTracks, rng).slice(0, MINI_SEASON_RACE_COUNT);
}

export function pointsForClassification(
	classification: RaceClassificationEntry[]
): Record<number, number> {
	const points: Record<number, number> = {};
	for (const entry of classification) {
		points[entry.slotIndex] = entry.dnf ? 0 : (POINTS_TABLE[entry.finishPosition - 1] ?? 0);
	}
	return points;
}

/** Folds one race's awarded points into a running cumulative standings record. */
export function applyRacePoints(
	standings: Record<number, number>,
	awarded: Record<number, number>
): Record<number, number> {
	const next = { ...standings };
	for (const [slotIndexStr, points] of Object.entries(awarded)) {
		const slotIndex = Number(slotIndexStr);
		next[slotIndex] = (next[slotIndex] ?? 0) + points;
	}
	return next;
}

/** Penalties to carry into the *next* race, based on who just DNF'd. */
export function gridPenaltiesFromResult(
	result: RaceResult,
	positions: number = DNF_GRID_PENALTY_POSITIONS
): GridPenalty[] {
	return result.classification
		.filter((entry) => entry.dnf)
		.map((entry) => ({ slotIndex: entry.slotIndex, positions }));
}
