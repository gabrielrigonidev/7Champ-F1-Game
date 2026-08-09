interface CachedEnvelope<T> {
	value: T;
	cachedAt: number; // epoch ms
}

// Duck-typed on purpose: platform.context (Cloudflare's ExecutionContext) satisfies
// this structurally, but depending on the ambient ExecutionContext type directly
// causes conflicts when two different @cloudflare/workers-types copies get bundled
// (root install vs the one nested inside @sveltejs/adapter-cloudflare).
export interface WaitUntil {
	waitUntil(promise: Promise<unknown>): void;
}

/**
 * Read-through KV cache with stale-while-revalidate: a stale-but-present entry
 * is returned immediately while a fresh value is fetched in the background
 * (via ctx.waitUntil when available), so no request pays a slow/unreliable
 * upstream round trip synchronously.
 */
export async function getOrSet<T>(
	kv: KVNamespace,
	key: string,
	ttlSeconds: number,
	fetcher: () => Promise<T>,
	ctx?: WaitUntil
): Promise<T> {
	const cached = await kv.get<CachedEnvelope<T>>(key, 'json');

	if (cached) {
		const ageSeconds = (Date.now() - cached.cachedAt) / 1000;
		if (ageSeconds < ttlSeconds) {
			return cached.value;
		}
		const refresh = refreshAndStore(kv, key, ttlSeconds, fetcher);
		if (ctx) {
			ctx.waitUntil(refresh.catch(() => {}));
		} else {
			refresh.catch(() => {});
		}
		return cached.value;
	}

	return refreshAndStore(kv, key, ttlSeconds, fetcher);
}

async function refreshAndStore<T>(
	kv: KVNamespace,
	key: string,
	ttlSeconds: number,
	fetcher: () => Promise<T>
): Promise<T> {
	const value = await fetcher();
	const envelope: CachedEnvelope<T> = { value, cachedAt: Date.now() };
	// KV expirationTtl is a hard outer bound, set beyond the logical TTL so a
	// stale entry still exists to serve while a background refresh runs.
	// Cloudflare KV requires expirationTtl >= 60.
	await kv.put(key, JSON.stringify(envelope), { expirationTtl: Math.max(ttlSeconds * 2, 60) });
	return value;
}
