// Normalized shapes used everywhere downstream of the Jolpica fetch —
// this is the anti-corruption boundary: nothing outside jolpica/ should
// ever import the raw Ergast* types from ./types.

export interface DriverSeasonStats {
	driverId: string;
	code: string | null;
	givenName: string;
	familyName: string;
	nationality: string;
	position: number;
	points: number;
	wins: number;
	constructorId: string;
	constructorName: string;
}

export interface ConstructorSeasonStats {
	constructorId: string;
	name: string;
	nationality: string;
	position: number;
	points: number;
	wins: number;
}

export interface SeasonBundle {
	year: number;
	drivers: DriverSeasonStats[];
	constructors: ConstructorSeasonStats[];
}
