import { describe, expect, it } from 'vitest';
import { mergeStickers } from './mergeStickers';
import type { Sticker } from './stickers';

function sticker(entityId: string, firstCollectedAt: string): Sticker {
	return {
		kind: 'driver',
		entityId,
		label: entityId,
		decade: 1990,
		tier: 'mid',
		rareVariant: false,
		firstCollectedAt,
		sourceYear: 1990,
		nationality: 'British',
		rating: 65,
		seasonWins: 0,
		seasonPoints: 20,
		seasonPosition: 8
	};
}

describe('mergeStickers', () => {
	it('merges disjoint collections cleanly', () => {
		const local = { 'driver:a': sticker('a', '2026-01-01T00:00:00Z') };
		const remote = { 'driver:b': sticker('b', '2026-01-01T00:00:00Z') };
		const result = mergeStickers(local, remote);
		expect(Object.keys(result.merged).sort()).toEqual(['driver:a', 'driver:b']);
		expect(result.toUpsertRemote.map((s) => s.entityId)).toEqual(['a']);
	});

	it('keeps the local copy when it was collected earlier', () => {
		const local = { 'driver:a': sticker('a', '2025-01-01T00:00:00Z') };
		const remote = { 'driver:a': sticker('a', '2026-06-01T00:00:00Z') };
		const result = mergeStickers(local, remote);
		expect(result.merged['driver:a'].firstCollectedAt).toBe('2025-01-01T00:00:00Z');
		expect(result.toUpsertRemote).toHaveLength(1);
	});

	it('keeps the remote copy when it was collected earlier, and does not re-upload', () => {
		const local = { 'driver:a': sticker('a', '2026-06-01T00:00:00Z') };
		const remote = { 'driver:a': sticker('a', '2025-01-01T00:00:00Z') };
		const result = mergeStickers(local, remote);
		expect(result.merged['driver:a'].firstCollectedAt).toBe('2025-01-01T00:00:00Z');
		expect(result.toUpsertRemote).toHaveLength(0);
	});

	it('handles both sides empty', () => {
		const result = mergeStickers({}, {});
		expect(result.merged).toEqual({});
		expect(result.toUpsertRemote).toEqual([]);
	});
});
