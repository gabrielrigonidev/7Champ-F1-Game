import type { ConstructorSeasonStats, DriverSeasonStats, SeasonBundle } from '../jolpica/dto';
import type { WaitUntil } from '../cache/kv';
import { getSeasonBundle } from '../jolpica/seasonBundle';
import { adaptationFactor } from '$lib/ratingEngine/adaptationFactor';
import { carRating } from '$lib/ratingEngine/carRating';
import { costFromRating } from '$lib/ratingEngine/costFromRating';
import { driverRating } from '$lib/ratingEngine/driverRating';
import { finalRating } from '$lib/ratingEngine/finalRating';
import { isExtremeMismatch } from '$lib/album/rarity';
import { fetchNonEmptyBundle, type SeasonBundleMemo } from './seasonPicker';
import { findConstructor, findDriver, sampleConstructor, sampleDriver } from './sampleRealPairing';
import type { GridSlot, GridSlotCar, GridSlotCarComponent, GridSlotDriver } from './types';

export interface DriverRef {
	driverId: string;
	sourceYear: number;
}

export interface CarComponentRef {
	constructorId: string;
	sourceYear: number;
}

function toSlotDriver(driver: DriverSeasonStats, sourceYear: number): GridSlotDriver {
	return {
		driverId: driver.driverId,
		code: driver.code,
		givenName: driver.givenName,
		familyName: driver.familyName,
		nationality: driver.nationality,
		sourceYear
	};
}

function toSlotCar(constructor: ConstructorSeasonStats, sourceYear: number): GridSlotCar {
	return { constructorId: constructor.constructorId, name: constructor.name, sourceYear };
}

/** Filler: always the driver's real historical team+year pairing (spec §4). */
export function buildFillerSlot(slotIndex: number, bundle: SeasonBundle): GridSlot {
	const driver = sampleDriver(bundle);
	const constructor = findConstructor(bundle, driver.constructorId);

	const dRating = driverRating({ driver, seasonDrivers: bundle.drivers });
	const cRating = carRating({ constructor, seasonConstructors: bundle.constructors });

	return {
		slotIndex,
		isPlayerPick: false,
		isHypothetical: false,
		isSharedCar: false,
		driver: toSlotDriver(driver, bundle.year),
		car: toSlotCar(constructor, bundle.year),
		driverRating: dRating,
		carRating: cRating,
		adaptationFactor: 0,
		finalRating: finalRating(dRating, cRating, 0),
		cost: 0,
		extremeMismatch: false
	};
}

/**
 * Mode 1: driver keeps their own real season stats for Driver Rating, but is
 * paired with the one shared car drawn for both player slots — Adaptation
 * Factor bridges the gap between their real car's rating and the shared one.
 */
export async function buildMode1PlayerSlot(
	slotIndex: number,
	kv: KVNamespace,
	memo: SeasonBundleMemo,
	sharedCarBundle: SeasonBundle,
	sharedCar: ConstructorSeasonStats,
	ctx?: WaitUntil
): Promise<GridSlot> {
	const driverBundle = await fetchNonEmptyBundle(kv, memo, ctx);
	const driver = sampleDriver(driverBundle);
	const driverOwnConstructor = findConstructor(driverBundle, driver.constructorId);

	const dRating = driverRating({ driver, seasonDrivers: driverBundle.drivers });
	const ownCarRating = carRating({
		constructor: driverOwnConstructor,
		seasonConstructors: driverBundle.constructors
	});
	const sharedCarRating = carRating({
		constructor: sharedCar,
		seasonConstructors: sharedCarBundle.constructors
	});
	const adaptation = adaptationFactor({ driverRating: dRating, driverOwnCarRating: ownCarRating });

	return {
		slotIndex,
		isPlayerPick: true,
		isHypothetical: false,
		isSharedCar: true,
		driver: toSlotDriver(driver, driverBundle.year),
		car: toSlotCar(sharedCar, sharedCarBundle.year),
		driverRating: dRating,
		carRating: sharedCarRating,
		adaptationFactor: adaptation,
		finalRating: finalRating(dRating, sharedCarRating, adaptation),
		cost: costFromRating(dRating),
		extremeMismatch: false
	};
}

// ---------------------------------------------------------------------------
// Mode 2: "Frankenstein Car" — driver + an engine (Power) and a chassis
// (Handling) drawn independently, blended 50/50 into FinalCarRating. No
// penalty for an anachronistic engine/chassis pairing (that's the point of
// the mode) — `extremeMismatch` just drives a cosmetic badge.
// ---------------------------------------------------------------------------

async function drawCarComponent(
	kv: KVNamespace,
	memo: SeasonBundleMemo,
	ctx?: WaitUntil
): Promise<GridSlotCarComponent> {
	const bundle = await fetchNonEmptyBundle(kv, memo, ctx);
	const constructor = sampleConstructor(bundle);
	const score = carRating({ constructor, seasonConstructors: bundle.constructors });
	return {
		constructorId: constructor.constructorId,
		name: constructor.name,
		sourceYear: bundle.year,
		score
	};
}

/** Re-derives a fixed (non-rerolled) engine/chassis fresh from its identity — never trusts a client-sent score. */
async function resolveCarComponent(
	kv: KVNamespace,
	ref: CarComponentRef,
	ctx?: WaitUntil
): Promise<GridSlotCarComponent> {
	const bundle = await getSeasonBundle(kv, ref.sourceYear, ctx);
	const constructor = findConstructor(bundle, ref.constructorId);
	const score = carRating({ constructor, seasonConstructors: bundle.constructors });
	return {
		constructorId: constructor.constructorId,
		name: constructor.name,
		sourceYear: bundle.year,
		score
	};
}

interface DriverContext {
	driver: GridSlotDriver;
	driverRating: number;
	adaptationFactor: number;
}

/** Re-derives a fixed (non-rerolled) driver fresh from its identity, including Adaptation Factor. */
async function resolveDriverContext(
	kv: KVNamespace,
	ref: DriverRef,
	ctx?: WaitUntil
): Promise<DriverContext> {
	const bundle = await getSeasonBundle(kv, ref.sourceYear, ctx);
	const driverStats = findDriver(bundle, ref.driverId);
	const ownConstructor = findConstructor(bundle, driverStats.constructorId);
	const dRating = driverRating({ driver: driverStats, seasonDrivers: bundle.drivers });
	const ownCarRating = carRating({
		constructor: ownConstructor,
		seasonConstructors: bundle.constructors
	});
	const adaptation = adaptationFactor({ driverRating: dRating, driverOwnCarRating: ownCarRating });
	return {
		driver: toSlotDriver(driverStats, bundle.year),
		driverRating: dRating,
		adaptationFactor: adaptation
	};
}

function assembleMode2Slot(
	slotIndex: number,
	driver: GridSlotDriver,
	dRating: number,
	adaptation: number,
	engine: GridSlotCarComponent,
	chassis: GridSlotCarComponent
): GridSlot {
	// Both scores are already 1-99, so their average never needs re-clamping.
	const finalCarRating = Math.round((engine.score + chassis.score) / 2);

	const car: GridSlotCar = {
		// No single real team built this car — a synthetic, stable-per-slot
		// identity keeps Constructors' standings/display working without
		// pretending it's a real, collectible constructor.
		constructorId: 'frankenstein:player',
		name: 'Your Team',
		sourceYear: chassis.sourceYear,
		engine,
		chassis
	};

	return {
		slotIndex,
		isPlayerPick: true,
		isHypothetical: true,
		isSharedCar: false,
		driver,
		car,
		driverRating: dRating,
		carRating: finalCarRating,
		adaptationFactor: adaptation,
		finalRating: finalRating(dRating, finalCarRating, adaptation),
		cost: costFromRating(dRating) + costFromRating(finalCarRating),
		extremeMismatch: isExtremeMismatch(engine.sourceYear, chassis.sourceYear)
	};
}

/** Mode 2 initial draw: driver + independently-drawn engine + chassis. */
export async function buildMode2PlayerSlot(
	slotIndex: number,
	kv: KVNamespace,
	memo: SeasonBundleMemo,
	ctx?: WaitUntil
): Promise<GridSlot> {
	const driverBundle = await fetchNonEmptyBundle(kv, memo, ctx);
	const driverStats = sampleDriver(driverBundle);
	const driverOwnConstructor = findConstructor(driverBundle, driverStats.constructorId);
	const dRating = driverRating({ driver: driverStats, seasonDrivers: driverBundle.drivers });
	const ownCarRating = carRating({
		constructor: driverOwnConstructor,
		seasonConstructors: driverBundle.constructors
	});
	const adaptation = adaptationFactor({ driverRating: dRating, driverOwnCarRating: ownCarRating });

	const engine = await drawCarComponent(kv, memo, ctx);
	const chassis = await drawCarComponent(kv, memo, ctx);

	return assembleMode2Slot(
		slotIndex,
		toSlotDriver(driverStats, driverBundle.year),
		dRating,
		adaptation,
		engine,
		chassis
	);
}

/** Mode 2 reroll: redraws only the driver, keeping the existing engine/chassis. */
export async function rerollMode2Driver(
	slotIndex: number,
	kv: KVNamespace,
	memo: SeasonBundleMemo,
	fixedEngine: CarComponentRef,
	fixedChassis: CarComponentRef,
	ctx?: WaitUntil
): Promise<GridSlot> {
	const driverBundle = await fetchNonEmptyBundle(kv, memo, ctx);
	const driverStats = sampleDriver(driverBundle);
	const driverOwnConstructor = findConstructor(driverBundle, driverStats.constructorId);
	const dRating = driverRating({ driver: driverStats, seasonDrivers: driverBundle.drivers });
	const ownCarRating = carRating({
		constructor: driverOwnConstructor,
		seasonConstructors: driverBundle.constructors
	});
	const adaptation = adaptationFactor({ driverRating: dRating, driverOwnCarRating: ownCarRating });

	const engine = await resolveCarComponent(kv, fixedEngine, ctx);
	const chassis = await resolveCarComponent(kv, fixedChassis, ctx);

	return assembleMode2Slot(
		slotIndex,
		toSlotDriver(driverStats, driverBundle.year),
		dRating,
		adaptation,
		engine,
		chassis
	);
}

/** Mode 2 reroll: redraws only the engine, keeping the existing driver/chassis. */
export async function rerollMode2Engine(
	slotIndex: number,
	kv: KVNamespace,
	memo: SeasonBundleMemo,
	fixedDriver: DriverRef,
	fixedChassis: CarComponentRef,
	ctx?: WaitUntil
): Promise<GridSlot> {
	const driverContext = await resolveDriverContext(kv, fixedDriver, ctx);
	const chassis = await resolveCarComponent(kv, fixedChassis, ctx);
	const engine = await drawCarComponent(kv, memo, ctx);

	return assembleMode2Slot(
		slotIndex,
		driverContext.driver,
		driverContext.driverRating,
		driverContext.adaptationFactor,
		engine,
		chassis
	);
}

/** Mode 2 reroll: redraws only the chassis, keeping the existing driver/engine. */
export async function rerollMode2Chassis(
	slotIndex: number,
	kv: KVNamespace,
	memo: SeasonBundleMemo,
	fixedDriver: DriverRef,
	fixedEngine: CarComponentRef,
	ctx?: WaitUntil
): Promise<GridSlot> {
	const driverContext = await resolveDriverContext(kv, fixedDriver, ctx);
	const engine = await resolveCarComponent(kv, fixedEngine, ctx);
	const chassis = await drawCarComponent(kv, memo, ctx);

	return assembleMode2Slot(
		slotIndex,
		driverContext.driver,
		driverContext.driverRating,
		driverContext.adaptationFactor,
		engine,
		chassis
	);
}
