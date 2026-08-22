import type { ConstructorSeasonStats, DriverSeasonStats, SeasonBundle } from '../jolpica/dto';
import type { WaitUntil } from '../cache/kv';
import { getSeasonBundle } from '../jolpica/seasonBundle';
import { adaptationFactor } from '$lib/ratingEngine/adaptationFactor';
import { carRating } from '$lib/ratingEngine/carRating';
import { costFromRating } from '$lib/ratingEngine/costFromRating';
import { driverRating } from '$lib/ratingEngine/driverRating';
import { finalRating } from '$lib/ratingEngine/finalRating';
import { BUDGET_CAP_TOTAL_BUDGET } from '$lib/ratingEngine/rerollCostCurve';
import { isExtremeMismatch } from '$lib/album/rarity';
import { fetchNonEmptyBundle, type SeasonBundleMemo } from './seasonPicker';
import { findConstructor, findDriver, sampleConstructor, sampleDriver } from './sampleRealPairing';
import type { GridSlot, GridSlotCar, GridSlotCarComponent, GridSlotDriver } from './types';

// Budget Cap: resamples from an already-fetched bundle (cheap, no extra
// KV/API calls — a season has 10-13 constructors) instead of a single draw,
// tracking the cheapest candidate seen so the draft never dead-ends even if
// nothing in this particular bundle fits the remaining budget.
const MAX_AFFORDABLE_ATTEMPTS = 20;

interface AffordableConstructorPick {
	constructor: ConstructorSeasonStats;
	rating: number;
	cost: number;
}

export function sampleAffordableConstructor(
	bundle: SeasonBundle,
	maxCost: number
): AffordableConstructorPick {
	let cheapest: AffordableConstructorPick | null = null;
	for (let attempt = 0; attempt < MAX_AFFORDABLE_ATTEMPTS; attempt++) {
		const constructor = sampleConstructor(bundle);
		const rating = carRating({ constructor, seasonConstructors: bundle.constructors });
		const cost = costFromRating(rating);
		if (cost <= maxCost) return { constructor, rating, cost };
		if (!cheapest || cost < cheapest.cost) cheapest = { constructor, rating, cost };
	}
	// Every bundle has at least one constructor, so cheapest is always set here.
	return cheapest as AffordableConstructorPick;
}

interface AffordableDriverPick {
	driver: DriverSeasonStats;
	rating: number;
	cost: number;
}

/** Same shape as sampleAffordableConstructor above, for driver draws. */
export function sampleAffordableDriver(
	bundle: SeasonBundle,
	maxCost: number
): AffordableDriverPick {
	let cheapest: AffordableDriverPick | null = null;
	for (let attempt = 0; attempt < MAX_AFFORDABLE_ATTEMPTS; attempt++) {
		const driver = sampleDriver(bundle);
		const rating = driverRating({ driver, seasonDrivers: bundle.drivers });
		const cost = costFromRating(rating);
		if (cost <= maxCost) return { driver, rating, cost };
		if (!cheapest || cost < cheapest.cost) cheapest = { driver, rating, cost };
	}
	// Every bundle has at least one driver, so cheapest is always set here.
	return cheapest as AffordableDriverPick;
}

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
		sourceYear,
		seasonWins: driver.wins,
		seasonPoints: driver.points,
		seasonPosition: driver.position
	};
}

function toSlotCar(constructor: ConstructorSeasonStats, sourceYear: number): GridSlotCar {
	return {
		constructorId: constructor.constructorId,
		name: constructor.name,
		sourceYear,
		nationality: constructor.nationality,
		seasonWins: constructor.wins,
		seasonPoints: constructor.points,
		seasonPosition: constructor.position
	};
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

// Never generate the same real team twice on one grid: mirrors
// sampleAffordableConstructor's retry-with-graceful-fallback shape above —
// try fresh (year, driver) draws until one lands on an unused constructor,
// accept the last draw if every attempt collides rather than dead-ending
// the draft (only ~25 teams need to be unique among 200+ real constructor
// identities across F1 history, so exhausting every attempt is exceedingly
// unlikely in practice).
const MAX_UNIQUE_FILLER_ATTEMPTS = 20;

export async function buildUniqueFillerSlot(
	kv: KVNamespace,
	memo: SeasonBundleMemo,
	ctx: WaitUntil | undefined,
	slotIndex: number,
	usedConstructorIds: Set<string>
): Promise<GridSlot> {
	let slot: GridSlot | undefined;
	for (let attempt = 0; attempt < MAX_UNIQUE_FILLER_ATTEMPTS; attempt++) {
		const bundle = await fetchNonEmptyBundle(kv, memo, ctx);
		slot = buildFillerSlot(slotIndex, bundle);
		if (!usedConstructorIds.has(slot.car.constructorId)) break;
	}
	// The loop always runs at least once, so slot is always set here.
	usedConstructorIds.add(slot!.car.constructorId);
	return slot!;
}

export interface Mode1DriverDraw {
	driver: DriverSeasonStats;
	driverBundle: SeasonBundle;
	dRating: number;
	ownCarRating: number;
	/** Budget Cap: the driver's own hiring cost — the shared car is priced
	 * and charged separately (once, split between both player slots). */
	cost: number;
}

/** Mode 1, first half: draws just the driver + their own rating/cost, with
 * no car involved yet. Split out from assembly so Budget Cap can draw both
 * drivers before deciding the (budget-constrained) shared car. `maxCost`
 * (Budget Cap only): every draw after the very first one in a match must fit
 * whatever's left of the $140M total — the first driver is always
 * unconstrained (nothing spent yet), but the second driver, and any driver
 * redrawn by a reroll, pass this through. */
export async function drawMode1Driver(
	kv: KVNamespace,
	memo: SeasonBundleMemo,
	ctx?: WaitUntil,
	maxCost?: number
): Promise<Mode1DriverDraw> {
	const driverBundle = await fetchNonEmptyBundle(kv, memo, ctx);
	let driver: DriverSeasonStats;
	let dRating: number;
	if (maxCost !== undefined) {
		const picked = sampleAffordableDriver(driverBundle, maxCost);
		driver = picked.driver;
		dRating = picked.rating;
	} else {
		driver = sampleDriver(driverBundle);
		dRating = driverRating({ driver, seasonDrivers: driverBundle.drivers });
	}
	const driverOwnConstructor = findConstructor(driverBundle, driver.constructorId);
	const ownCarRating = carRating({
		constructor: driverOwnConstructor,
		seasonConstructors: driverBundle.constructors
	});
	return { driver, driverBundle, dRating, ownCarRating, cost: costFromRating(dRating) };
}

/** Mode 1, second half: pairs an already-drawn driver with the shared car —
 * Adaptation Factor bridges the gap between their real car's rating and
 * the shared one. */
export function assembleMode1Slot(
	slotIndex: number,
	drawn: Mode1DriverDraw,
	sharedCar: ConstructorSeasonStats,
	sharedCarBundle: SeasonBundle
): GridSlot {
	const sharedCarRating = carRating({
		constructor: sharedCar,
		seasonConstructors: sharedCarBundle.constructors
	});
	const adaptation = adaptationFactor({
		driverRating: drawn.dRating,
		driverOwnCarRating: drawn.ownCarRating
	});

	return {
		slotIndex,
		isPlayerPick: true,
		isHypothetical: false,
		isSharedCar: true,
		driver: toSlotDriver(drawn.driver, drawn.driverBundle.year),
		car: toSlotCar(sharedCar, sharedCarBundle.year),
		driverRating: drawn.dRating,
		carRating: sharedCarRating,
		adaptationFactor: adaptation,
		finalRating: finalRating(drawn.dRating, sharedCarRating, adaptation),
		cost: drawn.cost,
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
	ctx?: WaitUntil,
	maxCost?: number
): Promise<GridSlot> {
	const drawn = await drawMode1Driver(kv, memo, ctx, maxCost);
	return assembleMode1Slot(slotIndex, drawn, sharedCar, sharedCarBundle);
}

// ---------------------------------------------------------------------------
// Mode 2: "Garage Build" — driver + an engine (Power) and a chassis
// (Handling) drawn independently, blended 50/50 into FinalCarRating. No
// penalty for an anachronistic engine/chassis pairing (that's the point of
// the mode) — `extremeMismatch` just drives a cosmetic badge.
// ---------------------------------------------------------------------------

/** Budget Cap: when maxCost is given, the draw is constrained to fit it
 * (see sampleAffordableConstructor above); undefined draws exactly as
 * before (normal mode, and Budget Cap's own driver draws, stay unconstrained). */
async function drawCarComponent(
	kv: KVNamespace,
	memo: SeasonBundleMemo,
	ctx?: WaitUntil,
	maxCost?: number
): Promise<GridSlotCarComponent> {
	const bundle = await fetchNonEmptyBundle(kv, memo, ctx);
	if (maxCost !== undefined) {
		const { constructor, rating } = sampleAffordableConstructor(bundle, maxCost);
		return {
			constructorId: constructor.constructorId,
			name: constructor.name,
			sourceYear: bundle.year,
			score: rating
		};
	}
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
		constructorId: 'garage-build:player',
		name: 'Your Team',
		sourceYear: chassis.sourceYear,
		// Not a real team — no nationality or season standings to report (no
		// team sticker is ever built for a Garage Build pick, see
		// StickerPick.hasRealTeam).
		nationality: '',
		seasonWins: 0,
		seasonPoints: 0,
		seasonPosition: 0,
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
		// Priced separately (not from the averaged finalCarRating) per Budget
		// Cap's design — engine and chassis are two independent hires.
		cost: costFromRating(dRating) + costFromRating(engine.score) + costFromRating(chassis.score),
		extremeMismatch: isExtremeMismatch(engine.sourceYear, chassis.sourceYear)
	};
}

/** Mode 2 initial draw: driver + independently-drawn engine + chassis.
 * Under Budget Cap, the driver draws freely (confirmed first), then engine
 * and chassis are each constrained to whatever's left of the $140M total. */
export async function buildMode2PlayerSlot(
	slotIndex: number,
	kv: KVNamespace,
	memo: SeasonBundleMemo,
	ctx?: WaitUntil,
	budgetCapEnabled = false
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

	const driverCost = costFromRating(dRating);
	const engineMaxCost = budgetCapEnabled ? BUDGET_CAP_TOTAL_BUDGET - driverCost : undefined;
	const engine = await drawCarComponent(kv, memo, ctx, engineMaxCost);
	const chassisMaxCost = budgetCapEnabled
		? BUDGET_CAP_TOTAL_BUDGET - driverCost - costFromRating(engine.score)
		: undefined;
	const chassis = await drawCarComponent(kv, memo, ctx, chassisMaxCost);

	return assembleMode2Slot(
		slotIndex,
		toSlotDriver(driverStats, driverBundle.year),
		dRating,
		adaptation,
		engine,
		chassis
	);
}

/** Mode 2 reroll: redraws only the driver, keeping the existing engine/chassis.
 * `maxCost` (Budget Cap only): computed client-side, same reasoning as the
 * engine/chassis rerolls below — the driver isn't the first pick anymore
 * once a reroll happens, so it's just as budget-constrained as they are. */
export async function rerollMode2Driver(
	slotIndex: number,
	kv: KVNamespace,
	memo: SeasonBundleMemo,
	fixedEngine: CarComponentRef,
	fixedChassis: CarComponentRef,
	ctx?: WaitUntil,
	maxCost?: number
): Promise<GridSlot> {
	const driverBundle = await fetchNonEmptyBundle(kv, memo, ctx);
	let driverStats: DriverSeasonStats;
	let dRating: number;
	if (maxCost !== undefined) {
		const picked = sampleAffordableDriver(driverBundle, maxCost);
		driverStats = picked.driver;
		dRating = picked.rating;
	} else {
		driverStats = sampleDriver(driverBundle);
		dRating = driverRating({ driver: driverStats, seasonDrivers: driverBundle.drivers });
	}
	const driverOwnConstructor = findConstructor(driverBundle, driverStats.constructorId);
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

/** Mode 2 reroll: redraws only the engine, keeping the existing driver/chassis.
 * `maxCost` (Budget Cap only): computed client-side from the player's own
 * remaining budget, since the server has no session state to derive it from. */
export async function rerollMode2Engine(
	slotIndex: number,
	kv: KVNamespace,
	memo: SeasonBundleMemo,
	fixedDriver: DriverRef,
	fixedChassis: CarComponentRef,
	ctx?: WaitUntil,
	maxCost?: number
): Promise<GridSlot> {
	const driverContext = await resolveDriverContext(kv, fixedDriver, ctx);
	const chassis = await resolveCarComponent(kv, fixedChassis, ctx);
	const engine = await drawCarComponent(kv, memo, ctx, maxCost);

	return assembleMode2Slot(
		slotIndex,
		driverContext.driver,
		driverContext.driverRating,
		driverContext.adaptationFactor,
		engine,
		chassis
	);
}

/** Mode 2 reroll: redraws only the chassis, keeping the existing driver/engine.
 * `maxCost` (Budget Cap only): computed client-side, same reasoning as above. */
export async function rerollMode2Chassis(
	slotIndex: number,
	kv: KVNamespace,
	memo: SeasonBundleMemo,
	fixedDriver: DriverRef,
	fixedEngine: CarComponentRef,
	ctx?: WaitUntil,
	maxCost?: number
): Promise<GridSlot> {
	const driverContext = await resolveDriverContext(kv, fixedDriver, ctx);
	const engine = await resolveCarComponent(kv, fixedEngine, ctx);
	const chassis = await drawCarComponent(kv, memo, ctx, maxCost);

	return assembleMode2Slot(
		slotIndex,
		driverContext.driver,
		driverContext.driverRating,
		driverContext.adaptationFactor,
		engine,
		chassis
	);
}
