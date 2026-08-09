import type { TrackProfile } from '$lib/data/tracks';
import { trackDifficultyScore } from '$lib/ratingEngine/trackRating';
import type { Rng } from './rng';

/**
 * v1 placeholder tuning (spec §12 leaves exact weights unfinalized). All
 * probabilities are per-race unless noted. Revisit after playtesting.
 *
 * Score-magnitude constants (added to/compared against the `scores` map,
 * which starts at each slot's `finalRating`) are halved vs. their original
 * values — `finalRating` moved from an unbounded ~2-213 sum to a true 0-100
 * scale (ratingEngine/finalRating.ts), so typical rating gaps between slots
 * are now roughly half as wide. Probabilities (0-1) are untouched, since
 * they don't depend on the rating scale at all.
 */
export const EVENT_TUNING = {
	turn1IncidentChance: 0.1,
	turn1Penalty: 12,
	safetyCarChance: 0.12,
	safetyCarNoise: 10,
	redFlagChance: 0.02,
	redFlagNoise: 18,
	rainMaxChance: 0.35,
	rainNoise: 8,
	baseDnfChance: 0.04,
	dnfTrackDifficultyWeight: 0.05,
	dnfRainBonus: 0.04,
	startNoise: 6,
	startBoost: 5,
	goodStartChanceBase: 0.15,
	goodStartChanceRankBonus: 0.1,
	badStartChanceBase: 0.25,
	badStartChanceRankPenalty: 0.1,
	tireDegNoiseMax: 9,
	overtakePasses: 3,
	overtakeGapThreshold: 6,
	overtakeChanceBase: 0.3,
	finalLapOvertakeChance: 0.25,
	finalLapGapThreshold: 5,
	stewardsDecisionChance: 0.05,
	photoFinishGapThreshold: 2,
	gridPenaltyScorePerPosition: 4
} as const;

/** Surprise rain (spec §5): scales with the track's historical rain likelihood. */
export function rollRain(rng: Rng, track: TrackProfile): boolean {
	return rng() < (track.rainProbability / 100) * EVENT_TUNING.rainMaxChance;
}

/** DNF chance (spec §5): demanding tracks and wet conditions stress cars more. */
export function dnfChance(track: TrackProfile, isRaining: boolean): number {
	const trackFactor = trackDifficultyScore(track) / 100;
	return (
		EVENT_TUNING.baseDnfChance +
		trackFactor * EVENT_TUNING.dnfTrackDifficultyWeight +
		(isRaining ? EVENT_TUNING.dnfRainBonus : 0)
	);
}

/** Progressive tire degradation (spec §5): more abrasive tracks shuffle the order more. */
export function tireNoiseMagnitude(track: TrackProfile): number {
	return (track.tireDegradation / 100) * EVENT_TUNING.tireDegNoiseMax;
}

/** Boost/overtake mechanic (spec §5): easier-to-pass tracks trigger the overtake window more often. */
export function overtakeChance(track: TrackProfile): number {
	return EVENT_TUNING.overtakeChanceBase * ((100 - track.overtakingDifficulty) / 100);
}
