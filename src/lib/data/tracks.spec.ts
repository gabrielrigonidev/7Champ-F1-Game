import { describe, expect, it } from 'vitest';
import { getTrackById, tracks } from './tracks';

const PERCENT_FIELDS = ['overtakingDifficulty', 'tireDegradation', 'rainProbability'] as const;

describe('tracks dataset', () => {
	it('has at least 15 curated tracks', () => {
		expect(tracks.length).toBeGreaterThanOrEqual(15);
	});

	it('has unique ids', () => {
		const ids = tracks.map((t) => t.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('includes at least one defunct (non-active) track', () => {
		expect(tracks.some((t) => !t.active)).toBe(true);
	});

	it('keeps percent-like fields within [0, 100]', () => {
		for (const track of tracks) {
			for (const field of PERCENT_FIELDS) {
				expect(track[field], `${track.id}.${field}`).toBeGreaterThanOrEqual(0);
				expect(track[field], `${track.id}.${field}`).toBeLessThanOrEqual(100);
			}
		}
	});

	it('resolves a known track by id', () => {
		expect(getTrackById('monaco')?.name).toBe('Circuit de Monaco');
	});

	it('returns undefined for an unknown id', () => {
		expect(getTrackById('nonexistent')).toBeUndefined();
	});
});
