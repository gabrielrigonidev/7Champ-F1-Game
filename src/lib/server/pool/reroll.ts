import type { WaitUntil } from '../cache/kv';
import { getSeasonBundle } from '../jolpica/seasonBundle';
import { findConstructor } from './sampleRealPairing';
import { createSeasonBundleMemo } from './seasonPicker';
import {
	buildMode1PlayerSlot,
	buildMode2PlayerSlot,
	rerollMode2Chassis,
	rerollMode2Driver,
	rerollMode2Engine,
	type CarComponentRef,
	type DriverRef
} from './slotBuilders';
import type { GridSlot } from './types';

export interface SharedCarRef {
	constructorId: string;
	sourceYear: number;
}

export type Mode2RerollComponent = 'driver' | 'engine' | 'chassis';

export interface RerollParams {
	mode: 1 | 2;
	slotIndex: number;
	/** Required for mode 1 — the reroll re-draws only the driver, keeping the shared car. */
	sharedCar?: SharedCarRef;
	/** Required for mode 2 — which of driver/engine/chassis to redraw. */
	component?: Mode2RerollComponent;
	/** Mode 2, component !== 'driver': the driver to keep fixed. */
	fixedDriver?: DriverRef;
	/** Mode 2, component !== 'engine': the engine to keep fixed. */
	fixedEngine?: CarComponentRef;
	/** Mode 2, component !== 'chassis': the chassis to keep fixed. */
	fixedChassis?: CarComponentRef;
	/** Budget Cap only: ceiling for the redrawn item (driver, or mode 2's
	 * engine/chassis), computed client-side from the player's own remaining
	 * budget plus a refund of whatever's being replaced. */
	maxCost?: number;
}

export async function rerollSlot(
	kv: KVNamespace,
	params: RerollParams,
	ctx?: WaitUntil
): Promise<GridSlot> {
	const memo = createSeasonBundleMemo();

	if (params.mode === 1) {
		if (!params.sharedCar) {
			throw new Error('mode 1 reroll requires sharedCar');
		}
		const sharedCarBundle = await getSeasonBundle(kv, params.sharedCar.sourceYear, ctx);
		const sharedCar = findConstructor(sharedCarBundle, params.sharedCar.constructorId);
		return buildMode1PlayerSlot(
			params.slotIndex,
			kv,
			memo,
			sharedCarBundle,
			sharedCar,
			ctx,
			params.maxCost
		);
	}

	switch (params.component) {
		case 'driver': {
			if (!params.fixedEngine || !params.fixedChassis) {
				throw new Error('mode 2 driver reroll requires fixedEngine and fixedChassis');
			}
			return rerollMode2Driver(
				params.slotIndex,
				kv,
				memo,
				params.fixedEngine,
				params.fixedChassis,
				ctx,
				params.maxCost
			);
		}
		case 'engine': {
			if (!params.fixedDriver || !params.fixedChassis) {
				throw new Error('mode 2 engine reroll requires fixedDriver and fixedChassis');
			}
			return rerollMode2Engine(
				params.slotIndex,
				kv,
				memo,
				params.fixedDriver,
				params.fixedChassis,
				ctx,
				params.maxCost
			);
		}
		case 'chassis': {
			if (!params.fixedDriver || !params.fixedEngine) {
				throw new Error('mode 2 chassis reroll requires fixedDriver and fixedEngine');
			}
			return rerollMode2Chassis(
				params.slotIndex,
				kv,
				memo,
				params.fixedDriver,
				params.fixedEngine,
				ctx,
				params.maxCost
			);
		}
		default:
			// Falls back to a full fresh draw (e.g. legacy/no component specified).
			return buildMode2PlayerSlot(params.slotIndex, kv, memo, ctx);
	}
}
