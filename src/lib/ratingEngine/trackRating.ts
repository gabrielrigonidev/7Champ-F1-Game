import type { TrackProfile } from '$lib/data/tracks';
import { clamp } from './clamp';

/**
 * v1 placeholder: a single composite "how demanding is this track" scalar,
 * meant to scale race-sim event probabilities later (DNF/incident chance,
 * safety car likelihood, overtake-window frequency) — see sim/events.ts (M6).
 * Driver/car per-track affinity (e.g. "rain specialist") needs its own curated
 * tagging and is intentionally out of scope here (spec §12 open item).
 */
export function trackDifficultyScore(track: TrackProfile): number {
	const score = track.overtakingDifficulty * 0.6 + track.tireDegradation * 0.4;
	return Math.round(clamp(score, 0, 100));
}
