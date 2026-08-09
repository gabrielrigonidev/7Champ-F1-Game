// Raw Ergast/Jolpica-F1 JSON shapes (as returned by api.jolpi.ca).
// Confirmed live 2026-07-25 against https://api.jolpi.ca/ergast/f1/2023/driverStandings.json
// and .../constructorStandings.json — do not hand-edit without re-checking the live shape,
// Jolpica-F1 is still alpha and response shape is not guaranteed stable.

export interface ErgastDriver {
	driverId: string;
	permanentNumber?: string;
	code?: string;
	url: string;
	givenName: string;
	familyName: string;
	dateOfBirth: string;
	nationality: string;
}

export interface ErgastConstructor {
	constructorId: string;
	url: string;
	name: string;
	nationality: string;
}

export interface ErgastDriverStanding {
	// Absent (not just non-numeric) for unclassified/0-point entries — only
	// positionText (e.g. "-") is guaranteed. Confirmed live against
	// 1988 constructorStandings' Osella entry; same shape applies here.
	position?: string;
	positionText: string;
	points: string;
	wins: string;
	Driver: ErgastDriver;
	Constructors: ErgastConstructor[];
}

export interface ErgastConstructorStanding {
	position?: string;
	positionText: string;
	points: string;
	wins: string;
	Constructor: ErgastConstructor;
}

export interface ErgastDriverStandingsResponse {
	MRData: {
		total: string;
		limit: string;
		offset: string;
		StandingsTable: {
			season: string;
			StandingsLists: Array<{
				season: string;
				round: string;
				DriverStandings: ErgastDriverStanding[];
			}>;
		};
	};
}

export interface ErgastConstructorStandingsResponse {
	MRData: {
		total: string;
		limit: string;
		offset: string;
		StandingsTable: {
			season: string;
			StandingsLists: Array<{
				season: string;
				round: string;
				ConstructorStandings: ErgastConstructorStanding[];
			}>;
		};
	};
}
