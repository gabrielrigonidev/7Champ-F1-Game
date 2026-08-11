import { BUDGET_CAP_TOTAL_BUDGET } from '$lib/ratingEngine/rerollCostCurve';
import type { WaitUntil } from '../cache/kv';
import { createSeasonBundleMemo, fetchNonEmptyBundle, type SeasonBundleMemo } from './seasonPicker';
import { sampleConstructor } from './sampleRealPairing';
import {
	assembleMode1Slot,
	buildFillerSlot,
	buildMode1PlayerSlot,
	buildMode2PlayerSlot,
	drawMode1Driver,
	sampleAffordableConstructor
} from './slotBuilders';
import type { GridSlot } from './types';

const FILLER_COUNT = { 1: 8, 2: 9 } as const;

/**
 * Real historical (driver, team, year) filler slots, sequential on purpose:
 * fetching all filler bundles concurrently bursts enough simultaneous
 * requests at Jolpica's free/alpha tier to trip its rate limiter, even
 * under the documented ~200/hour ceiling. Shared by solo draftPool() below
 * (which passes its own memo, so player-pick and filler draws share one
 * request-scoped cache) and Grid Rivals' shared-grid lock, which fills
 * whatever's left after the joined players' own picks with a fresh memo.
 */
export async function fillRemainingSlots(
	kv: KVNamespace,
	startIndex: number,
	count: number,
	ctx?: WaitUntil,
	memo: SeasonBundleMemo = createSeasonBundleMemo()
): Promise<GridSlot[]> {
	const fillers: GridSlot[] = [];
	for (let i = 0; i < count; i++) {
		const bundle = await fetchNonEmptyBundle(kv, memo, ctx);
		fillers.push(buildFillerSlot(startIndex + i, bundle));
	}
	return fillers;
}

export async function draftPool(
	kv: KVNamespace,
	mode: 1 | 2,
	budgetCapEnabled: boolean,
	ctx?: WaitUntil
): Promise<GridSlot[]> {
	const grid: GridSlot[] = [];
	const memo = createSeasonBundleMemo();

	if (mode === 1) {
		if (budgetCapEnabled) {
			// Budget Cap flips the usual order: both drivers are drawn (and
			// "confirmed") first, then the shared car is drawn constrained to
			// whatever's left of the $140M total — matches spec's "depois que
			// os pilotos são confirmados, o sorteio [do carro] é restrito".
			const driver1 = await drawMode1Driver(kv, memo, ctx);
			const driver2 = await drawMode1Driver(kv, memo, ctx);
			const sharedCarBundle = await fetchNonEmptyBundle(kv, memo, ctx);
			const carMaxCost = BUDGET_CAP_TOTAL_BUDGET - driver1.cost - driver2.cost;
			const { constructor: sharedCar } = sampleAffordableConstructor(sharedCarBundle, carMaxCost);
			grid.push(assembleMode1Slot(0, driver1, sharedCar, sharedCarBundle));
			grid.push(assembleMode1Slot(1, driver2, sharedCar, sharedCarBundle));
		} else {
			const sharedCarBundle = await fetchNonEmptyBundle(kv, memo, ctx);
			const sharedCar = sampleConstructor(sharedCarBundle);
			grid.push(await buildMode1PlayerSlot(0, kv, memo, sharedCarBundle, sharedCar, ctx));
			grid.push(await buildMode1PlayerSlot(1, kv, memo, sharedCarBundle, sharedCar, ctx));
		}
	} else {
		grid.push(await buildMode2PlayerSlot(0, kv, memo, ctx, budgetCapEnabled));
	}

	grid.push(...(await fillRemainingSlots(kv, grid.length, FILLER_COUNT[mode], ctx, memo)));

	return grid;
}
