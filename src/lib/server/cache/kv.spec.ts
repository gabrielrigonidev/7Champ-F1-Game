import { describe, expect, it, vi } from 'vitest';
import { getOrSet, type WaitUntil } from './kv';

function createFakeKV() {
	const store = new Map<string, string>();
	const kv = {
		async get(key: string, type?: string) {
			const raw = store.get(key);
			if (raw === undefined) return null;
			return type === 'json' ? JSON.parse(raw) : raw;
		},
		async put(key: string, value: string) {
			store.set(key, value);
		}
	};
	return { kv: kv as unknown as KVNamespace, store };
}

function createFakeCtx() {
	const pending: Promise<unknown>[] = [];
	const ctx: WaitUntil = { waitUntil: (p) => pending.push(p) };
	return { ctx, flush: () => Promise.all(pending) };
}

describe('getOrSet', () => {
	it('fetches and stores on a cold miss', async () => {
		const { kv, store } = createFakeKV();
		const fetcher = vi.fn().mockResolvedValue('fresh-value');

		const result = await getOrSet(kv, 'k', 60, fetcher);

		expect(result).toBe('fresh-value');
		expect(fetcher).toHaveBeenCalledTimes(1);
		expect(store.has('k')).toBe(true);
	});

	it('returns cached value without calling fetcher while still fresh', async () => {
		const { kv, store } = createFakeKV();
		store.set('k', JSON.stringify({ value: 'cached-value', cachedAt: Date.now() }));
		const fetcher = vi.fn().mockResolvedValue('should-not-be-used');

		const result = await getOrSet(kv, 'k', 60, fetcher);

		expect(result).toBe('cached-value');
		expect(fetcher).not.toHaveBeenCalled();
	});

	it('serves a stale value immediately and refreshes in the background', async () => {
		const { kv, store } = createFakeKV();
		const oneHourAgo = Date.now() - 60 * 60 * 1000;
		store.set('k', JSON.stringify({ value: 'stale-value', cachedAt: oneHourAgo }));
		const fetcher = vi.fn().mockResolvedValue('refreshed-value');
		const { ctx, flush } = createFakeCtx();

		const result = await getOrSet(kv, 'k', 60, fetcher, ctx);
		expect(result).toBe('stale-value');
		expect(fetcher).toHaveBeenCalledTimes(1);

		await flush();

		const updated = JSON.parse(store.get('k')!);
		expect(updated.value).toBe('refreshed-value');
	});
});
