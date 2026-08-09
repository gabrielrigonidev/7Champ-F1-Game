import type { ConstructorSeasonStats, DriverSeasonStats } from '$lib/server/jolpica/dto';

// Type-only imports from jolpica/dto — no runtime coupling, so this module
// stays pure/IO-free (safe to unit test with plain fixtures, safe to import
// from client-side sim code later).

export interface DriverRatingInput {
	driver: DriverSeasonStats;
	seasonDrivers: DriverSeasonStats[];
}

export interface CarRatingInput {
	constructor: ConstructorSeasonStats;
	seasonConstructors: ConstructorSeasonStats[];
}

export interface AdaptationFactorInput {
	driverRating: number;
	driverOwnCarRating: number;
}
