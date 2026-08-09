import type { RaceClassificationEntry } from './types';

/**
 * Decoupled from lib/server/pool's GridSlot on purpose (same reasoning as
 * SimSlotInput in types.ts) — just enough to group slots into "the same car".
 */
export interface CarAssignment {
	slotIndex: number;
	constructorId: string;
	sourceYear: number;
}

export interface ConstructorStanding {
	/** `${constructorId}:${sourceYear}` — grouping by year matters: two different-year
	 * cars from the same real team (e.g. Ferrari '75 vs Ferrari '05) are NOT the same car. */
	key: string;
	constructorId: string;
	sourceYear: number;
	slotIndices: number[];
	points: number;
}

/**
 * Groups grid slots into "constructors" for the dual scoreboard (spec §5). In
 * Mode 1 both player slots share one drawn car and naturally merge into a
 * single "team" entry; in Mode 2 the player's car is almost always alone.
 * Fillers only merge if two of them coincidentally share the exact same
 * (team, year) car — a real, if rare, coincidence worth reflecting.
 */
export function constructorStandings(
	cars: CarAssignment[],
	driverPoints: Record<number, number>
): ConstructorStanding[] {
	const byKey = new Map<string, ConstructorStanding>();
	for (const car of cars) {
		const key = `${car.constructorId}:${car.sourceYear}`;
		const points = driverPoints[car.slotIndex] ?? 0;
		const existing = byKey.get(key);
		if (existing) {
			existing.points += points;
			existing.slotIndices.push(car.slotIndex);
		} else {
			byKey.set(key, {
				key,
				constructorId: car.constructorId,
				sourceYear: car.sourceYear,
				slotIndices: [car.slotIndex],
				points
			});
		}
	}
	return [...byKey.values()].sort((a, b) => b.points - a.points);
}

/** 1-indexed rank of `key` within a list already sorted by points descending. */
export function standingPosition<T>(sorted: T[], matches: (entry: T) => boolean): number | null {
	const index = sorted.findIndex(matches);
	return index === -1 ? null : index + 1;
}

export type RaceQuality = 'podium' | 'points' | 'out';

const QUALITY_EMOJI: Record<RaceQuality, string> = { podium: '🟩', points: '🟨', out: '🟥' };

export function raceQuality(position: number, dnf: boolean): RaceQuality {
	if (dnf) return 'out';
	if (position <= 3) return 'podium';
	if (position <= 10) return 'points';
	return 'out';
}

export function raceQualityEmoji(position: number, dnf: boolean): string {
	return QUALITY_EMOJI[raceQuality(position, dnf)];
}

export function resultMedal(bestDriverStandingPosition: number): string | null {
	if (bestDriverStandingPosition === 1) return '🏆';
	if (bestDriverStandingPosition === 2) return '🥈';
	if (bestDriverStandingPosition === 3) return '🥉';
	return null;
}

/** Best (lowest finishPosition) of the player's own slot(s) in one race's classification. */
export function bestPlayerEntry(
	classification: RaceClassificationEntry[],
	playerSlotIndices: number[]
): RaceClassificationEntry {
	const entries = classification.filter((c) => playerSlotIndices.includes(c.slotIndex));
	const finishers = entries.filter((e) => !e.dnf);
	const pool = finishers.length > 0 ? finishers : entries;
	return pool.reduce((best, e) => (e.finishPosition < best.finishPosition ? e : best));
}

export function buildShareGrid(raceEmojis: string[], medal: string | null): string {
	const header = medal ? `7Champ ${medal}` : '7Champ';
	return `${header}\n${raceEmojis.join('')}`;
}
