import type { WaitUntil } from '../cache/kv';
import { createSeasonBundleMemo, fetchNonEmptyBundle } from './seasonPicker';
import { sampleConstructor } from './sampleRealPairing';
import { buildFillerSlot, buildMode1PlayerSlot, buildMode2PlayerSlot } from './slotBuilders';
import type { GridSlot } from './types';

const FILLER_COUNT = { 1: 8, 2: 9 } as const;

export async function draftPool(
	kv: KVNamespace,
	mode: 1 | 2,
	ctx?: WaitUntil
): Promise<GridSlot[]> {
	const grid: GridSlot[] = [];
	const memo = createSeasonBundleMemo();

	if (mode === 1) {
		const sharedCarBundle = await fetchNonEmptyBundle(kv, memo, ctx);
		const sharedCar = sampleConstructor(sharedCarBundle);
		grid.push(await buildMode1PlayerSlot(0, kv, memo, sharedCarBundle, sharedCar, ctx));
		grid.push(await buildMode1PlayerSlot(1, kv, memo, sharedCarBundle, sharedCar, ctx));
	} else {
		grid.push(await buildMode2PlayerSlot(0, kv, memo, ctx));
	}

	// Sequential on purpose: fetching all filler bundles concurrently bursts
	// enough simultaneous requests at Jolpica's free/alpha tier to trip its
	// rate limiter, even under the documented ~200/hour ceiling.
	for (let i = 0; i < FILLER_COUNT[mode]; i++) {
		const bundle = await fetchNonEmptyBundle(kv, memo, ctx);
		grid.push(buildFillerSlot(grid.length, bundle));
	}

	return grid;
}
