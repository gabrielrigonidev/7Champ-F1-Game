import type { ConstructorSeasonStats, DriverSeasonStats, SeasonBundle } from '../jolpica/dto';

export const DRAFT_POOL_MIN_YEAR = 1950;

/**
 * Excludes the in-progress current season on purpose: Jolpica standings for
 * it are a moving target mid-year (and can be empty before round 1), while
 * every completed season has stable, non-empty final standings.
 */
export function draftPoolMaxYear(): number {
	return new Date().getUTCFullYear() - 1;
}

export function randomYear(): number {
	const min = DRAFT_POOL_MIN_YEAR;
	const max = draftPoolMaxYear();
	return min + Math.floor(Math.random() * (max - min + 1));
}

/**
 * A standings row *is* a real (driver, team, year) tuple by construction, so
 * sampling directly from it is what guarantees fillers are historically
 * accurate — there is no separate validation step because there's no code
 * path that could produce an invalid pairing.
 */
export function sampleDriver(bundle: SeasonBundle): DriverSeasonStats {
	const index = Math.floor(Math.random() * bundle.drivers.length);
	return bundle.drivers[index];
}

export function sampleConstructor(bundle: SeasonBundle): ConstructorSeasonStats {
	const index = Math.floor(Math.random() * bundle.constructors.length);
	return bundle.constructors[index];
}

export function findConstructor(
	bundle: SeasonBundle,
	constructorId: string
): ConstructorSeasonStats {
	const found = bundle.constructors.find((c) => c.constructorId === constructorId);
	if (!found) {
		throw new Error(
			`constructor "${constructorId}" not found in ${bundle.year} bundle — driver/constructor standings out of sync`
		);
	}
	return found;
}

/** Re-resolves a specific driver by id — used when a reroll needs to keep a
 * driver fixed while re-deriving their rating fresh from the season bundle. */
export function findDriver(bundle: SeasonBundle, driverId: string): DriverSeasonStats {
	const found = bundle.drivers.find((d) => d.driverId === driverId);
	if (!found) {
		throw new Error(`driver "${driverId}" not found in ${bundle.year} bundle`);
	}
	return found;
}
