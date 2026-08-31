import { describe, expect, it } from 'vitest';
import { mergeMatchHistoryEntries } from './mergeMatchHistory';
import type { AlbumEntry } from '$lib/state/matchHistoryState.svelte';

function entry(id: string, completedAt: string): AlbumEntry {
	return {
		id,
		completedAt,
		mode: 1,
		picks: [],
		won: false,
		bestDriverPosition: null,
		bestConstructorPosition: null,
		rarityScore: 0,
		rare: false,
		budgetCapEnabled: false,
		isGridRivals: false
	};
}

describe('mergeMatchHistoryEntries', () => {
	it('returns nothing to upload and nothing merged when both sides are empty', () => {
		const result = mergeMatchHistoryEntries([], []);
		expect(result.toInsertRemote).toEqual([]);
		expect(result.merged).toEqual([]);
	});

	it('uploads every local entry when the remote account has none yet', () => {
		const local = [entry('a', '2026-01-01T00:00:00Z'), entry('b', '2026-01-02T00:00:00Z')];
		const result = mergeMatchHistoryEntries(local, []);
		expect(result.toInsertRemote.map((e) => e.id).sort()).toEqual(['a', 'b']);
		expect(result.merged).toHaveLength(2);
	});

	it('pulls remote-only entries into the merged set without re-uploading them', () => {
		const remote = [entry('a', '2026-01-01T00:00:00Z')];
		const result = mergeMatchHistoryEntries([], remote);
		expect(result.toInsertRemote).toEqual([]);
		expect(result.merged.map((e) => e.id)).toEqual(['a']);
	});

	it('does not duplicate an entry present on both sides', () => {
		const shared = entry('a', '2026-01-01T00:00:00Z');
		const result = mergeMatchHistoryEntries([shared], [shared]);
		expect(result.toInsertRemote).toEqual([]);
		expect(result.merged).toHaveLength(1);
	});

	it('sorts the merged result newest-first', () => {
		const local = [entry('old', '2026-01-01T00:00:00Z')];
		const remote = [entry('new', '2026-06-01T00:00:00Z')];
		const result = mergeMatchHistoryEntries(local, remote);
		expect(result.merged.map((e) => e.id)).toEqual(['new', 'old']);
	});

	it('caps the merged result at MAX_HISTORY_ENTRIES', () => {
		const local = Array.from({ length: 250 }, (_, i) =>
			entry(`local-${i}`, new Date(2026, 0, 1 + i).toISOString())
		);
		const remote = Array.from({ length: 100 }, (_, i) =>
			entry(`remote-${i}`, new Date(2027, 0, 1 + i).toISOString())
		);
		const result = mergeMatchHistoryEntries(local, remote);
		expect(result.merged).toHaveLength(300);
		// Remote entries are all newer (2027 vs 2026) than every local entry, so
		// all 100 survive the cap; the 50 oldest local entries get dropped.
		const ids = new Set(result.merged.map((e) => e.id));
		expect(remote.every((e) => ids.has(e.id))).toBe(true);
		expect(ids.has('local-0')).toBe(false);
		expect(ids.has('local-249')).toBe(true);
	});
});
