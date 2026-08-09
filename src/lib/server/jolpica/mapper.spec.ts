import { describe, expect, it } from 'vitest';
import { mapConstructorStandings, mapDriverStandings, toSeasonBundle } from './mapper';
import type { ErgastConstructorStandingsResponse, ErgastDriverStandingsResponse } from './types';

// Fixtures trimmed from a live response captured 2026-07-25 against
// https://api.jolpi.ca/ergast/f1/2023/driverStandings.json (and constructorStandings).
const driverStandingsFixture: ErgastDriverStandingsResponse = {
	MRData: {
		total: '22',
		limit: '5',
		offset: '0',
		StandingsTable: {
			season: '2023',
			StandingsLists: [
				{
					season: '2023',
					round: '22',
					DriverStandings: [
						{
							position: '1',
							positionText: '1',
							points: '575',
							wins: '19',
							Driver: {
								driverId: 'max_verstappen',
								permanentNumber: '3',
								code: 'VER',
								url: 'http://en.wikipedia.org/wiki/Max_Verstappen',
								givenName: 'Max',
								familyName: 'Verstappen',
								dateOfBirth: '1997-09-30',
								nationality: 'Dutch'
							},
							Constructors: [
								{
									constructorId: 'red_bull',
									url: 'https://en.wikipedia.org/wiki/Red_Bull_Racing',
									name: 'Red Bull',
									nationality: 'Austrian'
								}
							]
						},
						{
							position: '2',
							positionText: '2',
							points: '285',
							wins: '2',
							Driver: {
								driverId: 'perez',
								permanentNumber: '11',
								code: 'PER',
								url: 'http://en.wikipedia.org/wiki/Sergio_P%C3%A9rez',
								givenName: 'Sergio',
								familyName: 'Pérez',
								dateOfBirth: '1990-01-26',
								nationality: 'Mexican'
							},
							Constructors: [
								{
									constructorId: 'red_bull',
									url: 'https://en.wikipedia.org/wiki/Red_Bull_Racing',
									name: 'Red Bull',
									nationality: 'Austrian'
								}
							]
						}
					]
				}
			]
		}
	}
};

const constructorStandingsFixture: ErgastConstructorStandingsResponse = {
	MRData: {
		total: '10',
		limit: '3',
		offset: '0',
		StandingsTable: {
			season: '2023',
			StandingsLists: [
				{
					season: '2023',
					round: '22',
					ConstructorStandings: [
						{
							position: '1',
							positionText: '1',
							points: '860',
							wins: '21',
							Constructor: {
								constructorId: 'red_bull',
								url: 'https://en.wikipedia.org/wiki/Red_Bull_Racing',
								name: 'Red Bull',
								nationality: 'Austrian'
							}
						}
					]
				}
			]
		}
	}
};

describe('mapDriverStandings', () => {
	it('normalizes Ergast driver standings into DriverSeasonStats', () => {
		const result = mapDriverStandings(driverStandingsFixture);

		expect(result).toEqual([
			{
				driverId: 'max_verstappen',
				code: 'VER',
				givenName: 'Max',
				familyName: 'Verstappen',
				nationality: 'Dutch',
				position: 1,
				points: 575,
				wins: 19,
				constructorId: 'red_bull',
				constructorName: 'Red Bull'
			},
			{
				driverId: 'perez',
				code: 'PER',
				givenName: 'Sergio',
				familyName: 'Pérez',
				nationality: 'Mexican',
				position: 2,
				points: 285,
				wins: 2,
				constructorId: 'red_bull',
				constructorName: 'Red Bull'
			}
		]);
	});
});

describe('mapConstructorStandings', () => {
	it('normalizes Ergast constructor standings into ConstructorSeasonStats', () => {
		const result = mapConstructorStandings(constructorStandingsFixture);

		expect(result).toEqual([
			{
				constructorId: 'red_bull',
				name: 'Red Bull',
				nationality: 'Austrian',
				position: 1,
				points: 860,
				wins: 21
			}
		]);
	});

	it('falls back unclassified (position-less) entries to last place instead of NaN', () => {
		// Real shape from https://api.jolpi.ca/ergast/f1/1988/constructorStandings.json —
		// Osella has positionText "-" and no "position" field at all.
		const withUnclassified: ErgastConstructorStandingsResponse = {
			MRData: {
				...constructorStandingsFixture.MRData,
				StandingsTable: {
					...constructorStandingsFixture.MRData.StandingsTable,
					StandingsLists: [
						{
							...constructorStandingsFixture.MRData.StandingsTable.StandingsLists[0],
							ConstructorStandings: [
								...constructorStandingsFixture.MRData.StandingsTable.StandingsLists[0]
									.ConstructorStandings,
								{
									positionText: '-',
									points: '0',
									wins: '0',
									Constructor: {
										constructorId: 'osella',
										url: 'https://en.wikipedia.org/wiki/Osella',
										name: 'Osella',
										nationality: 'Italian'
									}
								}
							]
						}
					]
				}
			}
		};

		const result = mapConstructorStandings(withUnclassified);
		const osella = result.find((c) => c.constructorId === 'osella');

		expect(osella?.position).toBe(2); // last place among the 2 entries
		expect(Number.isFinite(osella?.position)).toBe(true);
	});
});

describe('toSeasonBundle', () => {
	it('combines both standings into a single SeasonBundle keyed by year', () => {
		const bundle = toSeasonBundle(2023, driverStandingsFixture, constructorStandingsFixture);

		expect(bundle.year).toBe(2023);
		expect(bundle.drivers).toHaveLength(2);
		expect(bundle.constructors).toHaveLength(1);
	});

	it('drops drivers whose constructor is absent from constructor standings', () => {
		// Mirrors real 1950s-60s data: a 0-point privateer entrant can show up
		// in driver standings but be missing from constructor standings.
		const driverStandingsWithOrphan: ErgastDriverStandingsResponse = {
			MRData: {
				...driverStandingsFixture.MRData,
				StandingsTable: {
					...driverStandingsFixture.MRData.StandingsTable,
					StandingsLists: [
						{
							...driverStandingsFixture.MRData.StandingsTable.StandingsLists[0],
							DriverStandings: [
								...driverStandingsFixture.MRData.StandingsTable.StandingsLists[0].DriverStandings,
								{
									position: '3',
									positionText: '3',
									points: '0',
									wins: '0',
									Driver: {
										driverId: 'orphan_driver',
										url: 'http://example.com',
										givenName: 'Orphan',
										familyName: 'Driver',
										dateOfBirth: '1930-01-01',
										nationality: 'Testland'
									},
									Constructors: [
										{
											constructorId: 'unclassified_team',
											url: 'http://example.com',
											name: 'Unclassified Team',
											nationality: 'Testland'
										}
									]
								}
							]
						}
					]
				}
			}
		};

		const bundle = toSeasonBundle(2023, driverStandingsWithOrphan, constructorStandingsFixture);

		expect(bundle.drivers.some((d) => d.driverId === 'orphan_driver')).toBe(false);
		expect(bundle.drivers).toHaveLength(2);
	});
});
