import { getSeasonBundle } from '../jolpica/seasonBundle';
import type { WaitUntil } from '../cache/kv';
import type { SeasonBundle } from '../jolpica/dto';
import { randomYear } from './sampleRealPairing';

const MAX_YEAR_RETRIES = 5;

/**
 * Per-request memo: a single draft-pool request draws ~10-11 random years,
 * and by the birthday paradox more than half the time at least one year gets
 * drawn twice. Reusing an already-fetched bundle for a repeat year avoids a
 * redundant KV round trip within the same request.
 */
export type SeasonBundleMemo = Map<number, SeasonBundle>;

export function createSeasonBundleMemo(): SeasonBundleMemo {
	return new Map();
}

/**
 * Picks a random year and fetches its (cached) season bundle, retrying a
 * handful of times if it comes back empty. Every real F1 season 1950-present
 * has classified drivers/constructors, so an empty bundle should never
 * actually happen here — this only guards against unexpected upstream gaps.
 */
export async function fetchNonEmptyBundle(
	kv: KVNamespace,
	memo: SeasonBundleMemo,
	ctx?: WaitUntil
): Promise<SeasonBundle> {
	for (let attempt = 0; attempt < MAX_YEAR_RETRIES; attempt++) {
		const year = randomYear();
		const cached = memo.get(year);
		if (cached) {
			if (cached.drivers.length > 0 && cached.constructors.length > 0) return cached;
			continue; // a previous draw already proved this year is empty
		}

		const bundle = await getSeasonBundle(kv, year, ctx);
		memo.set(year, bundle);
		if (bundle.drivers.length > 0 && bundle.constructors.length > 0) {
			return bundle;
		}
	}
	throw new Error(`No season with standings data found after ${MAX_YEAR_RETRIES} attempts`);
}
