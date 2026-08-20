import { BUDGET_CAP_TOTAL_BUDGET } from '$lib/ratingEngine/rerollCostCurve';
import type { WaitUntil } from '../cache/kv';
import { createSeasonBundleMemo, fetchNonEmptyBundle, type SeasonBundleMemo } from './seasonPicker';
import { sampleConstructor } from './sampleRealPairing';
import {
	assembleMode1Slot,
	buildMode1PlayerSlot,
	buildMode2PlayerSlot,
	buildUniqueFillerSlot,
	drawMode1Driver,
	sampleAffordableConstructor
} from './slotBuilders';
import { GRID_SIZE, realConstructorIdsOf, type GridSlot } from './types';

const FILLER_COUNT = { 1: GRID_SIZE - 2, 2: GRID_SIZE - 1 } as const;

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
	existingGrid: GridSlot[],
	count: number,
	ctx?: WaitUntil,
	memo: SeasonBundleMemo = createSeasonBundleMemo()
): Promise<GridSlot[]> {
	// Seeded with every real team already on the grid (the player's own
	// pick(s), and for Grid Rivals every joined player's picks) so fillers
	// never duplicate a team that's already there.
	const usedConstructorIds = new Set(existingGrid.flatMap(realConstructorIdsOf));
	const fillers: GridSlot[] = [];
	for (let i = 0; i < count; i++) {
		const slot = await buildUniqueFillerSlot(
			kv,
			memo,
			ctx,
			existingGrid.length + fillers.length,
			usedConstructorIds
		);
		fillers.push(slot);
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
			// Budget Cap: only the very first draw of the match (driver 1) is
			// unconstrained — nothing's been spent yet. Every draw after that
			// is capped by whatever's left of the $140M total: driver 2 by what
			// driver 1 cost, then the shared car by what both drivers cost.
			const driver1 = await drawMode1Driver(kv, memo, ctx);
			const driver2 = await drawMode1Driver(kv, memo, ctx, BUDGET_CAP_TOTAL_BUDGET - driver1.cost);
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

	grid.push(...(await fillRemainingSlots(kv, grid, FILLER_COUNT[mode], ctx, memo)));

	return grid;
}
